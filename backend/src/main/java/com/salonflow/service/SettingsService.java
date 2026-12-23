package com.salonflow.service;

import com.salonflow.dto.ApiDtos.BusinessSettingsDto;
import com.salonflow.entity.AuditLogEntity;
import com.salonflow.entity.BusinessSettingsEntity;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.AuditLogRepository;
import com.salonflow.repository.BusinessSettingsRepository;
import com.salonflow.security.CurrentUserPrincipal;
import com.salonflow.security.SecurityContextHelper;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SettingsService {

    private final BusinessSettingsRepository settingsRepository;
    private final AuditLogRepository auditLogRepository;
    private final SecurityContextHelper securityContextHelper;

    public SettingsService(
        BusinessSettingsRepository settingsRepository,
        AuditLogRepository auditLogRepository,
        SecurityContextHelper securityContextHelper
    ) {
        this.settingsRepository = settingsRepository;
        this.auditLogRepository = auditLogRepository;
        this.securityContextHelper = securityContextHelper;
    }

    @Transactional(readOnly = true)
    public BusinessSettingsDto getSettings() {
        BusinessSettingsEntity entity = settingsRepository.findById("default")
            .orElseThrow(() -> ApiException.notFound("Business settings not initialized."));
        return DtoMapper.toSettingsDto(entity);
    }

    private static final Set<String> SUPPORTED_CURRENCIES = Set.of(
        "KES", "USD", "EUR", "GBP", "CAD", "TZS", "UGX", "NGN", "ZAR"
    );

    @Transactional
    public BusinessSettingsDto saveSettings(BusinessSettingsDto req) {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        BusinessSettingsEntity entity = settingsRepository.findById("default")
            .orElseThrow(() -> ApiException.notFound("Business settings not initialized."));

        LocalTime open = DtoMapper.parseTime(req.openingTime());
        LocalTime close = DtoMapper.parseTime(req.closingTime());
        if (open == null || close == null || !close.isAfter(open)) {
            throw ApiException.badRequest("Closing time must be after opening time.");
        }

        entity.setBusinessName(req.businessName().trim());
        entity.setDescription(req.description() != null ? req.description().trim() : "");
        if (req.logoUrl() != null && !req.logoUrl().isBlank()) {
            entity.setLogoUrl(req.logoUrl().trim());
        }
        entity.setLocation(req.location().trim());
        entity.setPhone(req.phone().trim());
        entity.setEmail(req.email().trim().toLowerCase());
        String nextCurrency = req.currency() != null ? req.currency().trim().toUpperCase() : "KES";
        if (!SUPPORTED_CURRENCIES.contains(nextCurrency)) {
            throw ApiException.badRequest("Unsupported currency code: " + nextCurrency);
        }
        entity.setCurrency(nextCurrency);
        entity.setOpeningTime(open);
        entity.setClosingTime(close);
        entity.setBufferMinutes(req.bufferMinutes());
        entity.setCancellationCutoffHours(req.cancellationCutoffHours());
        entity.setAdvanceBookingDaysLimit(req.advanceBookingDaysLimit());
        entity.setBookingMode(req.bookingMode());
        entity.setAcceptCash(req.acceptCash());
        entity.setAcceptManualMpesa(req.acceptManualMpesa());
        entity.setAcceptCard(req.acceptCard());
        entity.setMpesaPaybillOrTill(req.mpesaPaybillOrTill() != null ? req.mpesaPaybillOrTill().trim() : "");
        if (req.depositPercent() != null) {
            entity.setDepositPercent(Math.max(0, Math.min(100, req.depositPercent())));
        }
        if (req.paymentInstructions() != null) {
            entity.setPaymentInstructions(req.paymentInstructions().trim());
        }

        Set<Integer> workingDays = req.workingDays() != null
            ? new HashSet<>(req.workingDays())
            : new HashSet<>();
        entity.setWorkingDays(workingDays);

        Set<LocalDate> holidays = req.publicHolidays() != null
            ? req.publicHolidays().stream()
                .filter(s -> s != null && !s.isBlank())
                .map(LocalDate::parse)
                .collect(Collectors.toSet())
            : new HashSet<>();
        entity.setPublicHolidays(holidays);

        settingsRepository.save(entity);

        AuditLogEntity audit = new AuditLogEntity();
        audit.setId("aud-" + UUID.randomUUID());
        audit.setActorUserId(actor.userId());
        audit.setActorName(actor.fullName());
        audit.setActorRole(actor.role());
        audit.setAction("UPDATE_SETTINGS");
        audit.setEntityType("SETTINGS");
        audit.setEntityId("default");
        audit.setSummary("Updated business settings (mode: " + req.bookingMode() + ", buffer: " + req.bufferMinutes() + "m)");
        audit.setCreatedAt(Instant.now());
        auditLogRepository.save(audit);

        return DtoMapper.toSettingsDto(entity);
    }
}
