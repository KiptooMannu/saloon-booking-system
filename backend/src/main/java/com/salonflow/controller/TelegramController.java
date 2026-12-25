package com.salonflow.controller;

import com.salonflow.service.TelegramAlertService;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/telegram")
public class TelegramController {

    private final TelegramAlertService telegramAlertService;

    public TelegramController(TelegramAlertService telegramAlertService) {
        this.telegramAlertService = telegramAlertService;
    }

    @GetMapping("/status")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> status() {
        return telegramAlertService.getStatus();
    }

    @PostMapping("/test")
    @PreAuthorize("hasRole('ADMIN')")
    public TelegramAlertService.SendResult sendTest() {
        return telegramAlertService.sendAdminAlert(
            "SalonFlow test alert: Private Telegram notifications are active!"
        );
    }
}
