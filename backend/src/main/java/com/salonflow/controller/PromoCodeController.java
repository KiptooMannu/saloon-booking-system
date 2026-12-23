package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.service.PromoCodeService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/promos")
public class PromoCodeController {

    private final PromoCodeService promoCodeService;

    public PromoCodeController(PromoCodeService promoCodeService) {
        this.promoCodeService = promoCodeService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<PromoCodeDto> getAll() {
        return promoCodeService.getAll();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public PromoCodeDto create(@Valid @RequestBody SavePromoCodeRequest req) {
        return promoCodeService.save(null, req);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public PromoCodeDto update(@PathVariable String id, @Valid @RequestBody SavePromoCodeRequest req) {
        return promoCodeService.save(id, req);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable String id) {
        promoCodeService.delete(id);
    }

    @PostMapping("/validate")
    public ValidatePromoResponse validate(@Valid @RequestBody ValidatePromoRequest req) {
        return promoCodeService.validateForService(req);
    }
}
