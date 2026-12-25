package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.BusinessSettingsDto;
import com.salonflow.service.SettingsService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {

    private final SettingsService settingsService;

    public SettingsController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public BusinessSettingsDto getSettings() {
        return settingsService.getSettings();
    }

    @PutMapping
    @PreAuthorize("hasRole('ADMIN')")
    public BusinessSettingsDto saveSettings(@Valid @RequestBody BusinessSettingsDto request) {
        return settingsService.saveSettings(request);
    }
}
