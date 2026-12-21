package com.salonflow.service;

import com.salonflow.dto.ApiDtos.AuditLogEntryDto;
import com.salonflow.dto.ApiDtos.NotificationLogDto;
import com.salonflow.entity.AppointmentEntity;
import com.salonflow.entity.CustomerEntity;
import com.salonflow.entity.NotificationEntity;
import com.salonflow.entity.UserRole;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.AppointmentRepository;
import com.salonflow.repository.AuditLogRepository;
import com.salonflow.repository.NotificationRepository;
import com.salonflow.security.CurrentUserPrincipal;
import com.salonflow.security.SecurityContextHelper;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final AuditLogRepository auditLogRepository;
    private final AppointmentRepository appointmentRepository;
    private final EmailDispatchService emailDispatchService;
    private final SecurityContextHelper securityContextHelper;

    public NotificationService(
        NotificationRepository notificationRepository,
        AuditLogRepository auditLogRepository,
        AppointmentRepository appointmentRepository,
        EmailDispatchService emailDispatchService,
        SecurityContextHelper securityContextHelper
    ) {
        this.notificationRepository = notificationRepository;
        this.auditLogRepository = auditLogRepository;
        this.appointmentRepository = appointmentRepository;
        this.emailDispatchService = emailDispatchService;
        this.securityContextHelper = securityContextHelper;
    }

    @Transactional(readOnly = true)
    public List<NotificationLogDto> getNotifications() {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        List<NotificationEntity> list = actor.role() == UserRole.CUSTOMER
            ? notificationRepository.findByRecipientUserIdOrRecipientEmailIgnoreCaseOrderBySentAtDesc(
                actor.userId(),
                actor.email()
            )
            : notificationRepository.findAllByOrderBySentAtDesc();
        return list.stream().map(DtoMapper::toNotificationDto).toList();
    }

    @Transactional
    public void markVisibleRead() {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        List<NotificationEntity> list = actor.role() == UserRole.CUSTOMER
            ? notificationRepository.findByRecipientUserIdOrRecipientEmailIgnoreCaseOrderBySentAtDesc(
                actor.userId(),
                actor.email()
            )
            : notificationRepository.findAllByOrderBySentAtDesc();
        list.stream().filter(n -> !n.isRead()).forEach(n -> {
            n.setRead(true);
            notificationRepository.save(n);
        });
    }

    @Transactional
    public NotificationLogDto sendAppointmentReminder(String appointmentId) {
        AppointmentEntity apt = appointmentRepository.findById(appointmentId)
            .orElseThrow(() -> ApiException.notFound("Appointment not found."));
        CustomerEntity customer = apt.getCustomer();
        if (customer.getEmail() == null || customer.getEmail().isBlank()) {
            throw ApiException.badRequest("Customer has no email address on file.");
        }

        String subject = "Reminder: " + apt.getService().getName() + " (" + apt.getBookingReference() + ")";
        String body = "Upcoming appointment with " + apt.getEmployee().getFullName()
            + " on " + apt.getAppointmentDate() + " at " + DtoMapper.fmtTime(apt.getStartTime()) + ".";
        String status = emailDispatchService.sendEmailIfConfigured(customer.getEmail(), subject, body);

        NotificationEntity n = new NotificationEntity();
        n.setId("not-" + UUID.randomUUID());
        n.setAppointmentId(apt.getId());
        n.setRecipientUserId(customer.getUser() != null ? customer.getUser().getId() : null);
        n.setRecipientEmail(customer.getEmail());
        n.setRecipientName(customer.getFullName());
        n.setType("APPOINTMENT_REMINDER");
        n.setChannel("EMAIL");
        n.setSubject(subject);
        n.setMessage(body);
        n.setStatus(status);
        n.setRead(false);
        n.setSentAt(Instant.now());
        notificationRepository.save(n);

        return DtoMapper.toNotificationDto(n);
    }

    @Transactional(readOnly = true)
    public List<AuditLogEntryDto> getAuditLogs() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDesc().stream()
            .map(DtoMapper::toAuditDto)
            .toList();
    }
}
