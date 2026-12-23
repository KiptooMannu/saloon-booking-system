package com.salonflow.controller;

import com.salonflow.service.OpenWaService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/whatsapp")
public class WhatsAppController {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppController.class);
    private final OpenWaService openWaService;

    public WhatsAppController(OpenWaService openWaService) {
        this.openWaService = openWaService;
    }

    @GetMapping("/status")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> status() {
        return openWaService.getStatus();
    }

    @PostMapping("/send")
    @PreAuthorize("hasRole('ADMIN')")
    public OpenWaService.SendResult send(@Valid @RequestBody SendWhatsAppRequest req) {
        String target = (req.phone() != null && !req.phone().isBlank())
            ? req.phone().trim()
            : openWaService.getAdminPhone();
        return openWaService.sendText(target, req.text().trim());
    }

    @PostMapping("/test")
    @PreAuthorize("hasRole('ADMIN')")
    public OpenWaService.SendResult sendTest(@RequestBody(required = false) Map<String, String> body) {
        String target = body != null && body.get("phone") != null && !body.get("phone").isBlank()
            ? body.get("phone").trim()
            : openWaService.getAdminPhone();
        return openWaService.sendText(
            target,
            "SalonFlow test message: OpenWA WhatsApp gateway is connected and working!"
        );
    }

    @PostMapping("/webhook")
    public Map<String, Object> receiveWebhook(@RequestBody(required = false) Map<String, Object> payload) {
        if (payload != null) {
            log.info("Received OpenWA webhook event: {}", payload.getOrDefault("event", "unknown"));
        }
        return Map.of("ok", true);
    }

    public record SendWhatsAppRequest(
        String phone,
        @NotBlank String text
    ) {}
}
