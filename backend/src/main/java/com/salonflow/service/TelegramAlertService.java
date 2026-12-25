package com.salonflow.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Sends silent, private admin-only notifications via Telegram Bot API.
 * Never sends messages to customers.
 */
@Service
public class TelegramAlertService {

    private static final Logger log = LoggerFactory.getLogger(TelegramAlertService.class);

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    @Value("${app.telegram.bot-token:}")
    private String botToken;

    @Value("${app.telegram.chat-id:}")
    private String chatId;

    public TelegramAlertService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    }

    public boolean isConfigured() {
        return notBlank(botToken) && notBlank(chatId);
    }

    public Map<String, Object> getStatus() {
        return Map.of(
            "configured", isConfigured(),
            "botTokenConfigured", notBlank(botToken),
            "chatIdConfigured", notBlank(chatId)
        );
    }

    public SendResult sendAdminAlert(String text) {
        if (!isConfigured()) {
            return new SendResult(false, "Telegram alerts not configured. Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID.");
        }
        try {
            String endpoint = "https://api.telegram.org/bot" + botToken.trim() + "/sendMessage";
            String payload = objectMapper.writeValueAsString(Map.of(
                "chat_id", chatId.trim(),
                "text", text,
                "disable_web_page_preview", true
            ));

            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(12))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("Telegram admin alert sent.");
                return new SendResult(true, "Private Telegram alert sent to your phone!");
            }
            String err = "Telegram HTTP " + response.statusCode() + ": " + truncate(response.body(), 200);
            log.warn(err);
            return new SendResult(false, err);
        } catch (Exception ex) {
            log.warn("Telegram alert failed: {}", ex.getMessage());
            return new SendResult(false, "Telegram request failed: " + ex.getMessage());
        }
    }

    public void notifyAdminAsync(String text) {
        if (!isConfigured()) {
            return;
        }
        Thread.ofVirtual().start(() -> sendAdminAlert(text));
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
