package com.salonflow.service;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.entity.*;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.*;
import com.salonflow.security.CurrentUserPrincipal;
import com.salonflow.security.SecurityContextHelper;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AppointmentService {

    private static final Map<AppointmentStatus, Set<AppointmentStatus>> VALID_TRANSITIONS = Map.of(
        AppointmentStatus.PENDING, Set.of(AppointmentStatus.CONFIRMED, AppointmentStatus.REJECTED, AppointmentStatus.CANCELLED),
        AppointmentStatus.CONFIRMED, Set.of(AppointmentStatus.IN_PROGRESS, AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW),
        AppointmentStatus.IN_PROGRESS, Set.of(AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED),
        AppointmentStatus.COMPLETED, Set.of(),
        AppointmentStatus.CANCELLED, Set.of(),
        AppointmentStatus.REJECTED, Set.of(),
        AppointmentStatus.NO_SHOW, Set.of()
    );

    private final AppointmentRepository appointmentRepository;
    private final CustomerRepository customerRepository;
    private final EmployeeRepository employeeRepository;
    private final ServiceRepository serviceRepository;
    private final BusinessSettingsRepository settingsRepository;
    private final NotificationRepository notificationRepository;
    private final AuditLogRepository auditLogRepository;
    private final AvailabilityDomainService availabilityService;
    private final EmailDispatchService emailDispatchService;
    private final SecurityContextHelper securityContextHelper;
    private final ChatService chatService;
    private final PromoCodeService promoCodeService;

    public AppointmentService(
        AppointmentRepository appointmentRepository,
        CustomerRepository customerRepository,
        EmployeeRepository employeeRepository,
        ServiceRepository serviceRepository,
        BusinessSettingsRepository settingsRepository,
        NotificationRepository notificationRepository,
        AuditLogRepository auditLogRepository,
        AvailabilityDomainService availabilityService,
        EmailDispatchService emailDispatchService,
        SecurityContextHelper securityContextHelper,
        ChatService chatService,
        PromoCodeService promoCodeService
    ) {
        this.appointmentRepository = appointmentRepository;
        this.customerRepository = customerRepository;
        this.employeeRepository = employeeRepository;
        this.serviceRepository = serviceRepository;
        this.settingsRepository = settingsRepository;
        this.notificationRepository = notificationRepository;
        this.auditLogRepository = auditLogRepository;
        this.availabilityService = availabilityService;
        this.emailDispatchService = emailDispatchService;
        this.securityContextHelper = securityContextHelper;
        this.chatService = chatService;
        this.promoCodeService = promoCodeService;
    }

    @Transactional(readOnly = true)
    public List<AppointmentDto> getMyAppointments() {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        List<AppointmentEntity> list;
        if (actor.role() == UserRole.CUSTOMER) {
            CustomerEntity cust = customerRepository.findByUserId(actor.userId())
                .orElseThrow(() -> ApiException.notFound("Customer profile not found."));
            list = appointmentRepository.findByCustomerIdOrderByAppointmentDateDescStartTimeDesc(cust.getId());
        } else if (actor.role() == UserRole.EMPLOYEE) {
            EmployeeEntity emp = employeeRepository.findByUserId(actor.userId())
                .orElseThrow(() -> ApiException.notFound("Employee profile not found."));
            list = appointmentRepository.findByEmployeeIdOrderByAppointmentDateDescStartTimeDesc(emp.getId());
        } else {
            list = appointmentRepository.findAll();
        }
        return list.stream().map(DtoMapper::toAppointmentDto).toList();
    }

    @Transactional(readOnly = true)
    public List<AppointmentDto> getAllAppointments() {
        return appointmentRepository.findAll().stream()
            .sorted(Comparator.comparing(AppointmentEntity::getAppointmentDate).reversed()
                .thenComparing(AppointmentEntity::getStartTime, Comparator.reverseOrder()))
            .map(DtoMapper::toAppointmentDto)
            .toList();
    }

    @Transactional
    public AppointmentDto createAppointment(CreateAppointmentRequest req) {
        CurrentUserPrincipal actor = securityContextHelper.getOptionalCurrentUser();
        ServiceEntity service = serviceRepository.findById(req.serviceId())
            .orElseThrow(() -> ApiException.notFound("Service not found."));
        BusinessSettingsEntity settings = settingsRepository.findById("default")
            .orElseThrow(() -> ApiException.notFound("Business settings missing."));

        CustomerEntity customer = resolveCustomer(req, actor);
        LocalDate date = LocalDate.parse(req.date());
        LocalTime startTime = DtoMapper.parseTime(req.startTime());
        if (startTime == null) {
            throw ApiException.badRequest("Invalid startTime format (expected HH:mm).");
        }

        boolean walkIn = req.isWalkIn() && actor != null && actor.role() == UserRole.ADMIN;

        AvailabilityDomainService.ValidatedAssignment assignment =
            availabilityService.validateAndLockSlot(
                service,
                date,
                startTime,
                req.employeeId(),
                customer.getPreferredEmployeeId(),
                null
            );

        AppointmentStatus initialStatus =
            (walkIn || settings.getBookingMode() == BookingMode.AUTO_CONFIRM)
                ? AppointmentStatus.CONFIRMED
                : AppointmentStatus.PENDING;

        Instant now = Instant.now();
        AppointmentEntity apt = new AppointmentEntity();
        apt.setId("apt-" + UUID.randomUUID());
        apt.setBookingReference(generateUniqueReference(date));
        apt.setCustomer(customer);
        apt.setEmployee(assignment.employee());
        apt.setService(service);
        apt.setAppointmentDate(date);
        apt.setStartTime(startTime);
        apt.setEndTime(assignment.endTime());
        apt.setStatus(initialStatus);
        apt.setWalkIn(walkIn);
        apt.setNotes(req.notes() != null ? req.notes().trim() : "");
        PromoCodeService.AppliedPromo appliedPromo =
            promoCodeService.applyAndConsume(req.promoCode(), service.getPriceKes());
        BigDecimal finalPrice = service.getPriceKes()
            .subtract(appliedPromo.discountAmount())
            .max(BigDecimal.ZERO);
        BigDecimal depositAmount = finalPrice
            .multiply(BigDecimal.valueOf(settings.getDepositPercent()))
            .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        apt.setPriceSnapshotKes(finalPrice);
        apt.setPromoCode(appliedPromo.code());
        apt.setDiscountAmountKes(appliedPromo.discountAmount());
        apt.setDepositAmountKes(depositAmount);
        apt.setDepositPaid(false);
        apt.setCreatedAt(now);
        apt.setUpdatedAt(now);
        appointmentRepository.save(apt);

        chatService.ensureBookingConversation(apt, null);

        String notifType = initialStatus == AppointmentStatus.CONFIRMED
            ? "BOOKING_CONFIRMED"
            : "BOOKING_SUBMITTED";
        String subject = initialStatus == AppointmentStatus.CONFIRMED
            ? "Appointment Confirmed (" + apt.getBookingReference() + ")"
            : "Booking Request Received (" + apt.getBookingReference() + ")";
        String body = service.getName() + " with " + assignment.employee().getFullName()
            + " on " + date + " at " + DtoMapper.fmtTime(startTime) + ".";

        recordNotification(apt.getId(), customer, notifType, subject, body, now);

        recordAudit(
            actor != null ? actor.userId() : customer.getId(),
            actor != null ? actor.fullName() : customer.getFullName(),
            actor != null ? actor.role() : UserRole.CUSTOMER,
            walkIn ? "CREATE_WALK_IN" : "SUBMIT_BOOKING",
            "APPOINTMENT",
            apt.getId(),
            (walkIn ? "Walk-in " : "Booking ") + apt.getBookingReference() + " created (" + initialStatus + ").",
            now
        );

        return DtoMapper.toAppointmentDto(apt);
    }

    @Transactional
    public AppointmentDto updateStatus(String appointmentId, StatusUpdateRequest req) {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        AppointmentEntity apt = appointmentRepository.findById(appointmentId)
            .orElseThrow(() -> ApiException.notFound("Appointment not found."));
        BusinessSettingsEntity settings = settingsRepository.findById("default")
            .orElseThrow(() -> ApiException.notFound("Business settings missing."));

        enforceActorOwnershipAndCutoff(actor, apt, settings);

        AppointmentStatus next = req.status();
        if (apt.getStatus() == next) {
            throw ApiException.badRequest("Appointment is already in status " + next);
        }
        Set<AppointmentStatus> allowed = VALID_TRANSITIONS.getOrDefault(apt.getStatus(), Set.of());
        if (!allowed.contains(next)) {
            throw ApiException.badRequest("Cannot transition appointment from " + apt.getStatus() + " to " + next);
        }

        if (actor.role() == UserRole.EMPLOYEE && next != AppointmentStatus.IN_PROGRESS && next != AppointmentStatus.COMPLETED) {
            throw ApiException.forbidden("Employees may only move appointments to IN_PROGRESS or COMPLETED.");
        }
        if (actor.role() == UserRole.CUSTOMER && next != AppointmentStatus.CANCELLED) {
            throw ApiException.forbidden("Customers may only cancel their own appointments.");
        }

        Instant now = Instant.now();
        apt.setStatus(next);
        if ((next == AppointmentStatus.CANCELLED || next == AppointmentStatus.REJECTED)
            && req.reason() != null && !req.reason().isBlank()) {
            apt.setCancellationReason(req.reason().trim());
        }
        apt.setUpdatedAt(now);
        appointmentRepository.save(apt);

        String notifType = switch (next) {
            case CONFIRMED -> "BOOKING_CONFIRMED";
            case REJECTED -> "BOOKING_REJECTED";
            case CANCELLED -> "BOOKING_CANCELLED";
            default -> null;
        };
        if (notifType != null) {
            recordNotification(
                apt.getId(),
                apt.getCustomer(),
                notifType,
                "Appointment " + next + " (" + apt.getBookingReference() + ")",
                apt.getService().getName() + " on " + apt.getAppointmentDate() + " at " + DtoMapper.fmtTime(apt.getStartTime()) + " is now " + next + ".",
                now
            );
        }

        recordAudit(
            actor.userId(),
            actor.fullName(),
            actor.role(),
            "STATUS_" + next,
            "APPOINTMENT",
            apt.getId(),
            "Changed " + apt.getBookingReference() + " to " + next,
            now
        );

        return DtoMapper.toAppointmentDto(apt);
    }

    @Transactional
    public AppointmentDto reschedule(String appointmentId, RescheduleRequest req) {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        AppointmentEntity apt = appointmentRepository.findById(appointmentId)
            .orElseThrow(() -> ApiException.notFound("Appointment not found."));
        BusinessSettingsEntity settings = settingsRepository.findById("default")
            .orElseThrow(() -> ApiException.notFound("Business settings missing."));

        if (actor.role() == UserRole.EMPLOYEE) {
            throw ApiException.forbidden("Employees cannot reschedule appointments.");
        }
        enforceActorOwnershipAndCutoff(actor, apt, settings);

        if (apt.getStatus() != AppointmentStatus.PENDING && apt.getStatus() != AppointmentStatus.CONFIRMED) {
            throw ApiException.badRequest("Only pending or confirmed appointments can be rescheduled.");
        }

        LocalDate newDate = LocalDate.parse(req.date());
        LocalTime newStart = DtoMapper.parseTime(req.startTime());
        if (newStart == null) {
            throw ApiException.badRequest("Invalid startTime format (expected HH:mm).");
        }

        String requestedEmpId = req.employeeId() != null && !req.employeeId().isBlank()
            ? req.employeeId()
            : apt.getEmployee().getId();

        AvailabilityDomainService.ValidatedAssignment assignment =
            availabilityService.validateAndLockSlot(
                apt.getService(),
                newDate,
                newStart,
                requestedEmpId,
                apt.getCustomer().getPreferredEmployeeId(),
                apt.getId()
            );

        Instant now = Instant.now();
        apt.setEmployee(assignment.employee());
        apt.setAppointmentDate(newDate);
        apt.setStartTime(newStart);
        apt.setEndTime(assignment.endTime());
        apt.setUpdatedAt(now);
        appointmentRepository.save(apt);

        recordNotification(
            apt.getId(),
            apt.getCustomer(),
            "BOOKING_RESCHEDULED",
            "Appointment Rescheduled (" + apt.getBookingReference() + ")",
            "Moved to " + newDate + " at " + DtoMapper.fmtTime(newStart) + " with " + assignment.employee().getFullName() + ".",
            now
        );

        recordAudit(
            actor.userId(),
            actor.fullName(),
            actor.role(),
            "RESCHEDULE_APPOINTMENT",
            "APPOINTMENT",
            apt.getId(),
            "Rescheduled " + apt.getBookingReference() + " to " + newDate + " " + DtoMapper.fmtTime(newStart),
            now
        );

        return DtoMapper.toAppointmentDto(apt);
    }

    private void enforceActorOwnershipAndCutoff(
        CurrentUserPrincipal actor,
        AppointmentEntity apt,
        BusinessSettingsEntity settings
    ) {
        if (actor.role() == UserRole.EMPLOYEE) {
            EmployeeEntity emp = employeeRepository.findByUserId(actor.userId())
                .orElseThrow(() -> ApiException.forbidden("Employee profile missing."));
            if (!apt.getEmployee().getId().equals(emp.getId())) {
                throw ApiException.forbidden("Employees can only update their assigned appointments.");
            }
        } else if (actor.role() == UserRole.CUSTOMER) {
            CustomerEntity cust = customerRepository.findByUserId(actor.userId())
                .orElseThrow(() -> ApiException.forbidden("Customer profile missing."));
            if (!apt.getCustomer().getId().equals(cust.getId())) {
                throw ApiException.forbidden("You may only modify your own appointments.");
            }
            if (apt.getStatus() != AppointmentStatus.PENDING && apt.getStatus() != AppointmentStatus.CONFIRMED) {
                throw ApiException.badRequest("Only pending or confirmed appointments can be modified.");
            }
            LocalDateTime scheduled = LocalDateTime.of(apt.getAppointmentDate(), apt.getStartTime());
            long hoursUntil = Duration.between(LocalDateTime.now(), scheduled).toHours();
            if (hoursUntil < settings.getCancellationCutoffHours()) {
                throw ApiException.badRequest(
                    "Changes must be requested at least " + settings.getCancellationCutoffHours() + " hours before the appointment."
                );
            }
        }
    }

    private CustomerEntity resolveCustomer(CreateAppointmentRequest req, CurrentUserPrincipal actor) {
        if (req.customerId() != null && !req.customerId().isBlank()) {
            CustomerEntity found = customerRepository.findById(req.customerId())
                .orElseThrow(() -> ApiException.notFound("Customer not found."));
            if (actor != null && actor.role() == UserRole.CUSTOMER
                && (found.getUser() == null || !found.getUser().getId().equals(actor.userId()))) {
                throw ApiException.forbidden("Customers cannot create bookings for other accounts.");
            }
            return found;
        }

        if (actor != null && actor.role() == UserRole.CUSTOMER) {
            return customerRepository.findByUserId(actor.userId())
                .orElseThrow(() -> ApiException.notFound("Customer profile not found."));
        }

        if (req.newCustomerName() == null || req.newCustomerName().isBlank()
            || req.newCustomerPhone() == null || req.newCustomerPhone().isBlank()) {
            throw ApiException.badRequest("Customer name and phone number are required.");
        }

        String normalizedEmail = req.newCustomerEmail() != null && !req.newCustomerEmail().isBlank()
            ? req.newCustomerEmail().trim().toLowerCase()
            : null;
        if (normalizedEmail != null) {
            Optional<CustomerEntity> existing = customerRepository.findByEmailIgnoreCase(normalizedEmail);
            if (existing.isPresent()) {
                return existing.get();
            }
        }

        CustomerEntity created = new CustomerEntity();
        created.setId("cust-" + UUID.randomUUID());
        created.setFullName(req.newCustomerName().trim());
        created.setPhone(req.newCustomerPhone().trim());
        created.setEmail(normalizedEmail);
        created.setAvatarUrl("/images/user/user-11.jpg");
        created.setRegistrationDate(LocalDate.now());
        created.setPreferences("");
        created.setInternalNotes(req.isWalkIn() ? "Registered at walk-in desk." : "Registered via online booking.");
        created.setWalkInOnly(req.isWalkIn());
        return customerRepository.save(created);
    }

    private String generateUniqueReference(LocalDate date) {
        String prefix = "SF-" + date.getYear() + "-";
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        return prefix + suffix;
    }

    private void recordNotification(
        String appointmentId,
        CustomerEntity customer,
        String type,
        String subject,
        String body,
        Instant now
    ) {
        if (customer.getEmail() == null || customer.getEmail().isBlank()) {
            return;
        }
        String deliveryStatus = emailDispatchService.sendEmailIfConfigured(customer.getEmail(), subject, body);
        NotificationEntity n = new NotificationEntity();
        n.setId("not-" + UUID.randomUUID());
        n.setAppointmentId(appointmentId);
        n.setRecipientUserId(customer.getUser() != null ? customer.getUser().getId() : null);
        n.setRecipientEmail(customer.getEmail());
        n.setRecipientName(customer.getFullName());
        n.setType(type);
        n.setChannel("EMAIL");
        n.setSubject(subject);
        n.setMessage(body);
        n.setStatus(deliveryStatus);
        n.setRead(false);
        n.setSentAt(now);
        notificationRepository.save(n);
    }

    private void recordAudit(
        String actorUserId,
        String actorName,
        UserRole role,
        String action,
        String entityType,
        String entityId,
        String summary,
        Instant now
    ) {
        AuditLogEntity audit = new AuditLogEntity();
        audit.setId("aud-" + UUID.randomUUID());
        audit.setActorUserId(actorUserId);
        audit.setActorName(actorName);
        audit.setActorRole(role);
        audit.setAction(action);
        audit.setEntityType(entityType);
        audit.setEntityId(entityId);
        audit.setSummary(summary);
        audit.setCreatedAt(now);
        auditLogRepository.save(audit);
    }
}
