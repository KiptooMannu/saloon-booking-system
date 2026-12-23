package com.salonflow.service;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.entity.BusinessSettingsEntity;
import com.salonflow.entity.PromoCodeEntity;
import com.salonflow.entity.ServiceEntity;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.BusinessSettingsRepository;
import com.salonflow.repository.PromoCodeRepository;
import com.salonflow.repository.ServiceRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PromoCodeService {

    private final PromoCodeRepository promoCodeRepository;
    private final ServiceRepository serviceRepository;
    private final BusinessSettingsRepository settingsRepository;

    public PromoCodeService(
        PromoCodeRepository promoCodeRepository,
        ServiceRepository serviceRepository,
        BusinessSettingsRepository settingsRepository
    ) {
        this.promoCodeRepository = promoCodeRepository;
        this.serviceRepository = serviceRepository;
        this.settingsRepository = settingsRepository;
    }

    @Transactional(readOnly = true)
    public List<PromoCodeDto> getAll() {
        return promoCodeRepository.findAllByOrderByCreatedAtDesc().stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional
    public PromoCodeDto save(String id, SavePromoCodeRequest req) {
        String normalizedCode = req.code().trim().toUpperCase().replaceAll("\\s+", "");
        String type = req.discountType().trim().toUpperCase();
        if (!type.equals("PERCENT") && !type.equals("FIXED")) {
            throw ApiException.badRequest("Discount type must be PERCENT or FIXED.");
        }
        if (type.equals("PERCENT") && req.discountValue().compareTo(BigDecimal.valueOf(100)) > 0) {
            throw ApiException.badRequest("Percentage discount cannot exceed 100%.");
        }

        PromoCodeEntity entity;
        if (id != null && !id.isBlank()) {
            entity = promoCodeRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Promo code not found."));
        } else {
            if (promoCodeRepository.findByCodeIgnoreCase(normalizedCode).isPresent()) {
                throw ApiException.conflict("Promo code already exists: " + normalizedCode);
            }
            entity = new PromoCodeEntity();
            entity.setId("promo-" + UUID.randomUUID());
            entity.setCreatedAt(Instant.now());
        }

        entity.setCode(normalizedCode);
        entity.setDescription(req.description() != null ? req.description().trim() : "");
        entity.setDiscountType(type);
        entity.setDiscountValue(req.discountValue());
        entity.setMaxUses(req.maxUses() != null && req.maxUses() > 0 ? req.maxUses() : null);
        entity.setExpiresAt(
            req.expiresAt() != null && !req.expiresAt().isBlank()
                ? LocalDate.parse(req.expiresAt().trim())
                : null
        );
        entity.setActive(req.active());
        promoCodeRepository.save(entity);
        return toDto(entity);
    }

    @Transactional
    public void delete(String id) {
        if (!promoCodeRepository.existsById(id)) {
            throw ApiException.notFound("Promo code not found.");
        }
        promoCodeRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public ValidatePromoResponse validateForService(ValidatePromoRequest req) {
        ServiceEntity service = serviceRepository.findById(req.serviceId())
            .orElseThrow(() -> ApiException.notFound("Service not found."));
        BusinessSettingsEntity settings = settingsRepository.findById("default").orElse(null);
        int depositPct = settings != null ? settings.getDepositPercent() : 50;
        BigDecimal price = service.getPriceKes();

        PromoCodeEntity promo = promoCodeRepository.findByCodeIgnoreCase(req.code().trim()).orElse(null);
        String error = validateEligibility(promo);
        if (error != null) {
            BigDecimal dep = calcDeposit(price, depositPct);
            return new ValidatePromoResponse(false, req.code().trim().toUpperCase(), null, null, price, BigDecimal.ZERO, price, dep, error);
        }

        BigDecimal discount = computeDiscount(promo, price);
        BigDecimal finalPrice = price.subtract(discount).max(BigDecimal.ZERO);
        BigDecimal deposit = calcDeposit(finalPrice, depositPct);
        return new ValidatePromoResponse(
            true,
            promo.getCode(),
            promo.getDiscountType(),
            promo.getDiscountValue(),
            price,
            discount,
            finalPrice,
            deposit,
            "Promo code applied!"
        );
    }

    @Transactional
    public AppliedPromo applyAndConsume(String rawCode, BigDecimal originalPrice) {
        if (rawCode == null || rawCode.isBlank()) {
            return new AppliedPromo(null, BigDecimal.ZERO);
        }
        PromoCodeEntity promo = promoCodeRepository.findByCodeIgnoreCase(rawCode.trim()).orElse(null);
        String error = validateEligibility(promo);
        if (error != null) {
            throw ApiException.badRequest(error);
        }
        BigDecimal discount = computeDiscount(promo, originalPrice);
        promo.setUsedCount(promo.getUsedCount() + 1);
        promoCodeRepository.save(promo);
        return new AppliedPromo(promo.getCode(), discount);
    }

    private String validateEligibility(PromoCodeEntity promo) {
        if (promo == null) return "Promo code not found.";
        if (!promo.isActive()) return "This promo code is no longer active.";
        if (promo.getExpiresAt() != null && promo.getExpiresAt().isBefore(LocalDate.now())) {
            return "This promo code has expired.";
        }
        if (promo.getMaxUses() != null && promo.getUsedCount() >= promo.getMaxUses()) {
            return "This promo code has reached its usage limit.";
        }
        return null;
    }

    private BigDecimal computeDiscount(PromoCodeEntity promo, BigDecimal price) {
        BigDecimal discount;
        if ("PERCENT".equalsIgnoreCase(promo.getDiscountType())) {
            discount = price.multiply(promo.getDiscountValue())
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        } else {
            discount = promo.getDiscountValue();
        }
        return discount.min(price).max(BigDecimal.ZERO);
    }

    private BigDecimal calcDeposit(BigDecimal amount, int depositPct) {
        return amount.multiply(BigDecimal.valueOf(depositPct))
            .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    private PromoCodeDto toDto(PromoCodeEntity p) {
        return new PromoCodeDto(
            p.getId(),
            p.getCode(),
            p.getDescription(),
            p.getDiscountType(),
            p.getDiscountValue(),
            p.getMaxUses(),
            p.getUsedCount(),
            p.getExpiresAt() != null ? p.getExpiresAt().toString() : null,
            p.isActive(),
            p.getCreatedAt().toString()
        );
    }

    public record AppliedPromo(String code, BigDecimal discountAmount) {}
}
