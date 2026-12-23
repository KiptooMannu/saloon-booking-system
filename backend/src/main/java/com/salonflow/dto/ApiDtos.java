package com.salonflow.dto;

import com.salonflow.entity.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public final class ApiDtos {

    private ApiDtos() {}

    public record UserDto(
        String id,
        String fullName,
        String email,
        String phone,
        UserRole role,
        String avatarUrl,
        boolean active,
        String createdAt
    ) {}

    public record AuthSessionResponse(
        String token,
        UserDto user,
        String expiresAt
    ) {}

    public record BootstrapStatusResponse(boolean adminConfigured) {}

    public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password
    ) {}

    public record RegisterRequest(
        @NotBlank @Size(min = 2, max = 160) String fullName,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 7, max = 40) String phone,
        @NotBlank @Size(min = 8, max = 120) String password
    ) {}

    public record ProfileUpdateRequest(
        @NotBlank @Size(min = 2, max = 160) String fullName,
        @NotBlank @Size(min = 7, max = 40) String phone,
        String preferredEmployeeId,
        String preferences
    ) {}

    public record CategoryDto(
        String id,
        String name,
        String description,
        int sortOrder
    ) {}

    public record CreateCategoryRequest(
        @NotBlank @Size(max = 120) String name,
        String description
    ) {}

    public record ServiceDto(
        String id,
        String name,
        String description,
        String categoryId,
        BigDecimal priceKes,
        int durationMinutes,
        String imageUrl,
        boolean active,
        List<String> assignedEmployeeIds
    ) {}

    public record SaveServiceRequest(
        @NotBlank @Size(max = 160) String name,
        String description,
        @NotBlank String categoryId,
        @NotNull @DecimalMin("0") BigDecimal priceKes,
        @Min(10) int durationMinutes,
        String imageUrl,
        boolean active,
        List<String> assignedEmployeeIds
    ) {}

    public record WorkingHourSlotDto(
        int dayOfWeek,
        boolean isWorking,
        String startTime,
        String endTime,
        String breakStart,
        String breakEnd
    ) {}

    public record TimeOffPeriodDto(
        String id,
        String employeeId,
        String startDate,
        String endDate,
        String startTime,
        String endTime,
        String reason,
        TimeOffType type
    ) {}

    public record CreateTimeOffRequest(
        @NotBlank String startDate,
        @NotBlank String endDate,
        String startTime,
        String endTime,
        @NotBlank String reason,
        @NotNull TimeOffType type
    ) {}

    public record EmployeeDto(
        String id,
        String userId,
        String fullName,
        String email,
        String phone,
        String specialization,
        String bio,
        String avatarUrl,
        boolean active,
        List<String> serviceIds,
        List<WorkingHourSlotDto> workingHours,
        List<TimeOffPeriodDto> timeOff
    ) {}

    public record SaveEmployeeRequest(
        @NotBlank @Size(max = 160) String fullName,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 7, max = 40) String phone,
        @NotBlank @Size(max = 160) String specialization,
        String bio,
        String avatarUrl,
        boolean active,
        List<String> serviceIds,
        String initialPassword
    ) {}

    public record CustomerDto(
        String id,
        String userId,
        String fullName,
        String phone,
        String email,
        String avatarUrl,
        String registrationDate,
        String preferredEmployeeId,
        String preferences,
        String internalNotes,
        boolean isWalkInOnly
    ) {}

    public record UpdateCustomerNotesRequest(
        String preferredEmployeeId,
        String preferences,
        String internalNotes
    ) {}

    public record CreateWalkInCustomerRequest(
        @NotBlank @Size(max = 160) String fullName,
        @NotBlank @Size(max = 40) String phone,
        @Size(max = 190) String email,
        @Size(max = 500) String avatarUrl,
        String internalNotes
    ) {}

    public record AppointmentDto(
        String id,
        String bookingReference,
        String customerId,
        String employeeId,
        String serviceId,
        String date,
        String startTime,
        String endTime,
        AppointmentStatus status,
        boolean isWalkIn,
        String notes,
        String cancellationReason,
        BigDecimal priceSnapshotKes,
        BigDecimal depositAmountKes,
        boolean depositPaid,
        String depositPaidAt,
        String promoCode,
        BigDecimal discountAmountKes,
        String createdAt,
        String updatedAt
    ) {}

    public record CreateAppointmentRequest(
        String customerId,
        String newCustomerName,
        String newCustomerPhone,
        String newCustomerEmail,
        @NotBlank String serviceId,
        @NotBlank String employeeId,
        @NotBlank String date,
        @NotBlank String startTime,
        String notes,
        boolean isWalkIn,
        String promoCode
    ) {}

    public record StatusUpdateRequest(
        @NotNull AppointmentStatus status,
        String reason
    ) {}

    public record RescheduleRequest(
        @NotBlank String date,
        @NotBlank String startTime,
        String employeeId
    ) {}

    public record TimeSlotOptionDto(
        String startTime,
        String endTime,
        List<String> availableEmployeeIds
    ) {}

    public record AvailabilityResponse(
        String date,
        List<TimeSlotOptionDto> slots,
        String unavailableReason
    ) {}

    public record PaymentRecordDto(
        String id,
        String appointmentId,
        BigDecimal amountKes,
        PaymentMethod method,
        String reference,
        String paidAt,
        String recordedByUserId,
        String notes,
        boolean isRefunded
    ) {}

    public record RecordPaymentRequest(
        @NotBlank String appointmentId,
        @NotNull @DecimalMin("1") BigDecimal amountKes,
        @NotNull PaymentMethod method,
        String reference,
        String notes
    ) {}

    public record ReviewDto(
        String id,
        String appointmentId,
        String customerId,
        String employeeId,
        String serviceId,
        int rating,
        String comment,
        String adminResponse,
        String createdAt,
        String respondedAt
    ) {}

    public record CreateReviewRequest(
        @NotBlank String appointmentId,
        @Min(1) @Max(5) int rating,
        @NotBlank String comment
    ) {}

    public record ReviewResponseRequest(
        @NotBlank String adminResponse
    ) {}

    public record NotificationLogDto(
        String id,
        String appointmentId,
        String recipientUserId,
        String recipientEmail,
        String recipientName,
        String type,
        String channel,
        String subject,
        String message,
        String status,
        boolean isRead,
        String sentAt
    ) {}

    public record AuditLogEntryDto(
        String id,
        String actorUserId,
        String actorName,
        UserRole actorRole,
        String action,
        String entityType,
        String entityId,
        String summary,
        String timestamp
    ) {}

    public record BusinessSettingsDto(
        @NotBlank String businessName,
        String description,
        String logoUrl,
        @NotBlank String location,
        @NotBlank String phone,
        @NotBlank @Email String email,
        String currency,
        @NotBlank String openingTime,
        @NotBlank String closingTime,
        List<Integer> workingDays,
        List<String> publicHolidays,
        @Min(0) int bufferMinutes,
        @Min(0) int cancellationCutoffHours,
        @Min(1) int advanceBookingDaysLimit,
        @NotNull BookingMode bookingMode,
        boolean acceptCash,
        boolean acceptManualMpesa,
        boolean acceptCard,
        String mpesaPaybillOrTill,
        @Min(0) @Max(100) Integer depositPercent,
        String paymentInstructions
    ) {}

    public record ChatMessageDto(
        String id,
        String conversationId,
        String senderRole,
        String senderName,
        String body,
        String createdAt
    ) {}

    public record ChatConversationDto(
        String id,
        String type,
        String appointmentId,
        String bookingReference,
        String visitorName,
        String visitorEmail,
        String visitorPhone,
        String status,
        int unreadAdminCount,
        String lastMessagePreview,
        String lastMessageAt,
        String createdAt,
        BigDecimal totalPrice,
        BigDecimal depositAmount,
        boolean depositPaid,
        String appointmentStatus,
        String serviceName,
        String appointmentDate,
        String appointmentTime
    ) {}

    public record CreateEnquiryChatRequest(
        @NotBlank @Size(min = 2, max = 160) String visitorName,
        String visitorEmail,
        String visitorPhone,
        @NotBlank String visitorToken,
        @NotBlank @Size(max = 2000) String message
    ) {}

    public record SendChatMessageRequest(
        String visitorToken,
        String senderName,
        @NotBlank @Size(max = 2000) String body
    ) {}

    public record OpenBookingChatRequest(
        @NotBlank String bookingReference,
        @NotBlank String visitorToken,
        String visitorName,
        String visitorEmail,
        String visitorPhone
    ) {}

    public record ChatPresenceDto(boolean adminOnline, int onlineAdminCount) {}

    public record OpenEmployeeChatRequest(
        @NotBlank String employeeId,
        String initialMessage
    ) {}

    public record PromoCodeDto(
        String id,
        String code,
        String description,
        String discountType,
        BigDecimal discountValue,
        Integer maxUses,
        int usedCount,
        String expiresAt,
        boolean active,
        String createdAt
    ) {}

    public record SavePromoCodeRequest(
        @NotBlank @Size(min = 2, max = 40) String code,
        String description,
        @NotBlank String discountType,
        @NotNull @DecimalMin("0.01") BigDecimal discountValue,
        Integer maxUses,
        String expiresAt,
        boolean active
    ) {}

    public record ValidatePromoRequest(
        @NotBlank String code,
        @NotBlank String serviceId
    ) {}

    public record ValidatePromoResponse(
        boolean valid,
        String code,
        String discountType,
        BigDecimal discountValue,
        BigDecimal originalPrice,
        BigDecimal discountAmount,
        BigDecimal finalPrice,
        BigDecimal depositAmount,
        String message
    ) {}

    public record BookingLookupDto(
        String id,
        String bookingReference,
        String status,
        String serviceName,
        String employeeName,
        String date,
        String startTime,
        String endTime,
        BigDecimal totalPrice,
        BigDecimal discountAmount,
        String promoCode,
        BigDecimal depositAmount,
        boolean depositPaid,
        String currency
    ) {}

    public record PopularServiceStatDto(
        String serviceId,
        String serviceName,
        long bookingsCount,
        int percentage,
        BigDecimal revenueKes
    ) {}

    public record MonthlyRevenuePointDto(
        String label,
        BigDecimal revenueKes,
        long bookingsCount
    ) {}

    public record DashboardSummaryDto(
        long totalAppointments,
        long todaysAppointments,
        long pendingBookings,
        long completedAppointments,
        BigDecimal recordedRevenueKes,
        BigDecimal unpaidBalancesKes,
        long activeEmployees,
        List<PopularServiceStatDto> popularServices,
        List<MonthlyRevenuePointDto> monthlyRevenue
    ) {}

    public record ReportSummaryDto(
        BigDecimal totalRevenueKes,
        BigDecimal pendingRevenueKes,
        BigDecimal refundedRevenueKes,
        long totalBookings,
        long completedBookings,
        long cancelledOrRejectedBookings,
        long noShowBookings,
        int conversionRatePercent,
        List<PopularServiceStatDto> popularServices,
        List<MonthlyRevenuePointDto> monthlyTrend
    ) {}

    public record PublicPortalDto(
        BusinessSettingsDto settings,
        List<CategoryDto> categories,
        List<ServiceDto> services,
        List<EmployeeDto> employees,
        List<ReviewDto> reviews,
        List<CustomerDto> reviewCustomers
    ) {}
}
