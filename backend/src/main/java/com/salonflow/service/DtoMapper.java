package com.salonflow.service;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.entity.*;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;

public final class DtoMapper {

    public static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");

    private DtoMapper() {}

    public static String fmtTime(LocalTime t) {
        return t == null ? null : t.format(TIME_FMT);
    }

    public static LocalTime parseTime(String s) {
        if (s == null || s.isBlank()) return null;
        String trimmed = s.trim();
        if (trimmed.length() == 5) {
            return LocalTime.parse(trimmed, TIME_FMT);
        }
        return LocalTime.parse(trimmed);
    }

    public static UserDto toUserDto(UserEntity u) {
        return new UserDto(
            u.getId(),
            u.getFullName(),
            u.getEmail(),
            u.getPhone(),
            u.getRole(),
            u.getAvatarUrl(),
            u.isActive(),
            u.getCreatedAt().toString()
        );
    }

    public static CategoryDto toCategoryDto(CategoryEntity c) {
        return new CategoryDto(c.getId(), c.getName(), c.getDescription(), c.getSortOrder());
    }

    public static ServiceDto toServiceDto(ServiceEntity s) {
        return new ServiceDto(
            s.getId(),
            s.getName(),
            s.getDescription(),
            s.getCategory().getId(),
            s.getPriceKes(),
            s.getDurationMinutes(),
            s.getImageUrl(),
            s.isActive(),
            s.getAssignedEmployees().stream().map(EmployeeEntity::getId).sorted().toList()
        );
    }

    public static WorkingHourSlotDto toWorkingHourDto(WorkingHourEntity w) {
        return new WorkingHourSlotDto(
            w.getDayOfWeek(),
            w.isWorking(),
            fmtTime(w.getStartTime()),
            fmtTime(w.getEndTime()),
            fmtTime(w.getBreakStart()),
            fmtTime(w.getBreakEnd())
        );
    }

    public static TimeOffPeriodDto toTimeOffDto(TimeOffEntity t) {
        return new TimeOffPeriodDto(
            t.getId(),
            t.getEmployee().getId(),
            t.getStartDate().toString(),
            t.getEndDate().toString(),
            fmtTime(t.getStartTime()),
            fmtTime(t.getEndTime()),
            t.getReason(),
            t.getType()
        );
    }

    public static EmployeeDto toEmployeeDto(EmployeeEntity e) {
        return new EmployeeDto(
            e.getId(),
            e.getUser().getId(),
            e.getFullName(),
            e.getEmail(),
            e.getPhone(),
            e.getSpecialization(),
            e.getBio(),
            e.getAvatarUrl(),
            e.isActive(),
            e.getServices().stream().map(ServiceEntity::getId).sorted().toList(),
            e.getWorkingHours().stream()
                .sorted(Comparator.comparingInt(WorkingHourEntity::getDayOfWeek))
                .map(DtoMapper::toWorkingHourDto)
                .toList(),
            e.getTimeOff().stream().map(DtoMapper::toTimeOffDto).toList()
        );
    }

    public static CustomerDto toCustomerDto(CustomerEntity c) {
        return new CustomerDto(
            c.getId(),
            c.getUser() != null ? c.getUser().getId() : null,
            c.getFullName(),
            c.getPhone(),
            c.getEmail(),
            c.getAvatarUrl(),
            c.getRegistrationDate().toString(),
            c.getPreferredEmployeeId(),
            c.getPreferences(),
            c.getInternalNotes(),
            c.isWalkInOnly()
        );
    }

    public static AppointmentDto toAppointmentDto(AppointmentEntity a) {
        return new AppointmentDto(
            a.getId(),
            a.getBookingReference(),
            a.getCustomer().getId(),
            a.getEmployee().getId(),
            a.getService().getId(),
            a.getAppointmentDate().toString(),
            fmtTime(a.getStartTime()),
            fmtTime(a.getEndTime()),
            a.getStatus(),
            a.isWalkIn(),
            a.getNotes(),
            a.getCancellationReason(),
            a.getPriceSnapshotKes(),
            a.getDepositAmountKes(),
            a.isDepositPaid(),
            a.getDepositPaidAt() != null ? a.getDepositPaidAt().toString() : null,
            a.getPromoCode(),
            a.getDiscountAmountKes(),
            a.getCreatedAt().toString(),
            a.getUpdatedAt().toString()
        );
    }

    public static PaymentRecordDto toPaymentDto(PaymentEntity p) {
        return new PaymentRecordDto(
            p.getId(),
            p.getAppointment().getId(),
            p.getAmountKes(),
            p.getMethod(),
            p.getReference(),
            p.getPaidAt().toString(),
            p.getRecordedByUserId(),
            p.getNotes(),
            p.isRefunded()
        );
    }

    public static ReviewDto toReviewDto(ReviewEntity r) {
        return new ReviewDto(
            r.getId(),
            r.getAppointment().getId(),
            r.getCustomer().getId(),
            r.getEmployee().getId(),
            r.getService().getId(),
            r.getRating(),
            r.getComment(),
            r.getAdminResponse(),
            r.getCreatedAt().toString(),
            r.getRespondedAt() != null ? r.getRespondedAt().toString() : null
        );
    }

    public static NotificationLogDto toNotificationDto(NotificationEntity n) {
        return new NotificationLogDto(
            n.getId(),
            n.getAppointmentId(),
            n.getRecipientUserId(),
            n.getRecipientEmail(),
            n.getRecipientName(),
            n.getType(),
            n.getChannel(),
            n.getSubject(),
            n.getMessage(),
            n.getStatus(),
            n.isRead(),
            n.getSentAt().toString()
        );
    }

    public static AuditLogEntryDto toAuditDto(AuditLogEntity a) {
        return new AuditLogEntryDto(
            a.getId(),
            a.getActorUserId(),
            a.getActorName(),
            a.getActorRole(),
            a.getAction(),
            a.getEntityType(),
            a.getEntityId(),
            a.getSummary(),
            a.getCreatedAt().toString()
        );
    }

    public static BusinessSettingsDto toSettingsDto(BusinessSettingsEntity s) {
        return new BusinessSettingsDto(
            s.getBusinessName(),
            s.getDescription(),
            s.getLogoUrl(),
            s.getLocation(),
            s.getPhone(),
            s.getEmail(),
            s.getCurrency(),
            fmtTime(s.getOpeningTime()),
            fmtTime(s.getClosingTime()),
            s.getWorkingDays().stream().sorted().toList(),
            s.getPublicHolidays().stream().sorted().map(Object::toString).toList(),
            s.getBufferMinutes(),
            s.getCancellationCutoffHours(),
            s.getAdvanceBookingDaysLimit(),
            s.getBookingMode(),
            s.isAcceptCash(),
            s.isAcceptManualMpesa(),
            s.isAcceptCard(),
            s.getMpesaPaybillOrTill(),
            s.getDepositPercent(),
            s.getPaymentInstructions()
        );
    }
}
