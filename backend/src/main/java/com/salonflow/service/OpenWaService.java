package com.salonflow.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Integrates with self-hosted OpenWA (https://github.com/rmyndharis/OpenWA)
 * REST API: POST {baseUrl}/api/sessions/{sessionId}/messages/send-text
 */
@Service
public class OpenWaService {

    private static final Logger log = LoggerFactory.getLogger(OpenWaService.class);

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    @Value("${app.openwa.base-url:}")
    private String baseUrl;

    @Value("${app.openwa.api-key:}")
    private String apiKey;

    @Value("${app.openwa.session-id:}")
    private String sessionId;

    @Value("${app.openwa.admin-phone:+254113897004}")
    private String adminPhone;

    public OpenWaService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    }

    public boolean isConfigured() {
        return notBlank(baseUrl) && notBlank(apiKey) && notBlank(sessionId);
    }

    public String getAdminPhone() {
        return notBlank(adminPhone) ? adminPhone.trim() : "+254113897004";
    }

    public Map<String, Object> getStatus() {
        return Map.of(
            "configured", isConfigured(),
            "baseUrlConfigured", notBlank(baseUrl),
            "apiKeyConfigured", notBlank(apiKey),
            "sessionIdConfigured", notBlank(sessionId),
            "adminPhone", getAdminPhone(),
            "gateway", "OpenWA (https://github.com/rmyndharis/OpenWA)"
        );
    }

    public SendResult sendText(String phoneNumber, String text) {
        if (!isConfigured()) {
            log.debug("OpenWA not configured; skipping WhatsApp send to {}", phoneNumber);
            return new SendResult(false, "OpenWA is not configured yet. Set OPENWA_BASE_URL, OPENWA_API_KEY, and OPENWA_SESSION_ID.");
        }
        String chatId = toWhatsAppJid(phoneNumber);
        if (chatId == null) {
            return new SendResult(false, "Invalid recipient phone number: " + phoneNumber);
        }

        try {
            String normalizedBase = baseUrl.trim().replaceAll("/+$", "");
            String endpoint = normalizedBase + "/api/sessions/" + sessionId.trim() + "/messages/send-text";
            String payload = objectMapper.writeValueAsString(Map.of(
                "chatId", chatId,
                "text", text
            ));

            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/json")
                .header("X-API-Key", apiKey.trim())
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("OpenWA WhatsApp message sent to {}", chatId);
                return new SendResult(true, "WhatsApp message sent to " + chatId);
            }
            String err = "OpenWA HTTP " + response.statusCode() + ": " + truncate(response.body(), 200);
            log.warn(err);
            return new SendResult(false, err);
        } catch (Exception ex) {
            log.warn("OpenWA send failed for {}: {}", chatId, ex.getMessage());
            return new SendResult(false, "OpenWA request failed: " + ex.getMessage());
        }
    }

    public void notifyAdminAsync(String text) {
        notifyPhoneAsync(getAdminPhone(), text);
    }

    public void notifyPhoneAsync(String phone, String text) {
        if (!isConfigured() || !notBlank(phone)) {
            return;
        }
        Thread.ofVirtual().start(() -> sendText(phone, text));
    }

    public static String toWhatsAppJid(String rawPhone) {
        if (rawPhone == null) return null;
        String trimmed = rawPhone.trim();
        if (trimmed.endsWith("@c.us") || trimmed.endsWith("@g.us")) {
            return trimmed;
        }
        String digits = trimmed.replaceAll("[^0-9]", "");
        if (digits.isEmpty()) return null;
        // Convert Kenyan local 07xxxxxxxx / 01xxxxxxxx to 254xxxxxxxxx
        if (digits.startsWith("0") && digits.length() == 10) {
            digits = "254" + digits.substring(1);
        }
        if (digits.length() < 9) return null;
        return digits + "@c.us";
    }

    private boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() > max ? s.substring(0, max) + "..." : s;
    }

    public record SendResult(boolean sent, String message) {}
}
