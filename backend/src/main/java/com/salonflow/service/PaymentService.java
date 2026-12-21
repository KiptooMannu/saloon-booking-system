package com.salonflow.service;

import com.salonflow.dto.ApiDtos.PaymentRecordDto;
import com.salonflow.dto.ApiDtos.RecordPaymentRequest;
import com.salonflow.entity.*;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.*;
import com.salonflow.security.CurrentUserPrincipal;
import com.salonflow.security.SecurityContextHelper;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final AppointmentRepository appointmentRepository;
    private final NotificationRepository notificationRepository;
    private final AuditLogRepository auditLogRepository;
    private final EmailDispatchService emailDispatchService;
    private final SecurityContextHelper securityContextHelper;

    public PaymentService(
        PaymentRepository paymentRepository,
        AppointmentRepository appointmentRepository,
        NotificationRepository notificationRepository,
        AuditLogRepository auditLogRepository,
        EmailDispatchService emailDispatchService,
        SecurityContextHelper securityContextHelper
    ) {
        this.paymentRepository = paymentRepository;
        this.appointmentRepository = appointmentRepository;
        this.notificationRepository = notificationRepository;
        this.auditLogRepository = auditLogRepository;
        this.emailDispatchService = emailDispatchService;
        this.securityContextHelper = securityContextHelper;
    }

    @Transactional(readOnly = true)
    public List<PaymentRecordDto> getAllPayments() {
        return paymentRepository.findAllByOrderByPaidAtDesc().stream()
            .map(DtoMapper::toPaymentDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentRecordDto> getPaymentsForAppointment(String appointmentId) {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        AppointmentEntity apt = appointmentRepository.findById(appointmentId)
            .orElseThrow(() -> ApiException.notFound("Appointment not found."));
        if (actor.role() == UserRole.CUSTOMER
            && (apt.getCustomer().getUser() == null || !apt.getCustomer().getUser().getId().equals(actor.userId()))) {
            throw ApiException.forbidden("You may only view payments for your own appointments.");
        }
        return paymentRepository.findByAppointmentId(appointmentId).stream()
            .map(DtoMapper::toPaymentDto)
            .toList();
    }

    @Transactional
    public PaymentRecordDto recordPayment(RecordPaymentRequest req) {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        AppointmentEntity apt = appointmentRepository.findById(req.appointmentId())
            .orElseThrow(() -> ApiException.notFound("Appointment not found."));

        if (apt.getStatus() == AppointmentStatus.CANCELLED || apt.getStatus() == AppointmentStatus.REJECTED) {
            throw ApiException.badRequest("Payments cannot be recorded against cancelled or rejected appointments.");
        }
        if (req.amountKes() == null || req.amountKes().compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("Payment amount must be greater than KES 0.");
        }
        String ref = req.reference() != null ? req.reference().trim() : "";
        if (req.method() == PaymentMethod.MPESA && ref.isBlank()) {
            throw ApiException.badRequest("Enter the M-Pesa confirmation reference code.");
        }

        BigDecimal alreadyPaid = paymentRepository.findByAppointmentId(apt.getId()).stream()
            .filter(p -> !p.isRefunded())
            .map(PaymentEntity::getAmountKes)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal balance = apt.getPriceSnapshotKes().subtract(alreadyPaid);
        if (balance.compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("This appointment is already fully paid.");
        }
        if (req.amountKes().compareTo(balance) > 0) {
            throw ApiException.badRequest("Payment exceeds remaining balance of KES " + balance.stripTrailingZeros().toPlainString() + ".");
        }

        Instant now = Instant.now();
        String finalRef = ref.isBlank()
            ? req.method().name() + "-" + apt.getBookingReference().substring(Math.max(0, apt.getBookingReference().length() - 4))
            : ref;

        PaymentEntity payment = new PaymentEntity();
        payment.setId("pay-" + UUID.randomUUID());
        payment.setAppointment(apt);
        payment.setAmountKes(req.amountKes());
        payment.setMethod(req.method());
        payment.setReference(finalRef);
        payment.setPaidAt(now);
        payment.setRecordedByUserId(actor.userId());
        payment.setNotes(req.notes() != null ? req.notes().trim() : "");
        payment.setRefunded(false);
        paymentRepository.save(payment);

        CustomerEntity customer = apt.getCustomer();
        if (customer.getEmail() != null && !customer.getEmail().isBlank()) {
            String subject = "Payment Receipt (" + apt.getBookingReference() + ")";
            String body = "Recorded KES " + req.amountKes().toPlainString() + " via " + req.method()
                + " (Ref: " + finalRef + ").";
            String status = emailDispatchService.sendEmailIfConfigured(customer.getEmail(), subject, body);

            NotificationEntity n = new NotificationEntity();
            n.setId("not-" + UUID.randomUUID());
            n.setAppointmentId(apt.getId());
            n.setRecipientUserId(customer.getUser() != null ? customer.getUser().getId() : null);
            n.setRecipientEmail(customer.getEmail());
            n.setRecipientName(customer.getFullName());
            n.setType("PAYMENT_RECEIPT");
            n.setChannel("EMAIL");
            n.setSubject(subject);
            n.setMessage(body);
            n.setStatus(status);
            n.setRead(false);
            n.setSentAt(now);
            notificationRepository.save(n);
        }

        AuditLogEntity audit = new AuditLogEntity();
        audit.setId("aud-" + UUID.randomUUID());
        audit.setActorUserId(actor.userId());
        audit.setActorName(actor.fullName());
        audit.setActorRole(actor.role());
        audit.setAction("RECORD_PAYMENT");
        audit.setEntityType("PAYMENT");
        audit.setEntityId(payment.getId());
        audit.setSummary("Recorded " + req.method() + " KES " + req.amountKes().toPlainString() + " (" + finalRef + ") for " + apt.getBookingReference());
        audit.setCreatedAt(now);
        auditLogRepository.save(audit);

        return DtoMapper.toPaymentDto(payment);
    }
}
