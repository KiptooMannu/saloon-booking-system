package com.salonflow.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@Component
public class ChatWebSocketHandler extends TextWebSocketHandler {

    private final ObjectMapper objectMapper;
    private final Set<WebSocketSession> adminSessions = ConcurrentHashMap.newKeySet();
    private final Map<String, Set<WebSocketSession>> conversationSessions = new ConcurrentHashMap<>();
    private final Map<String, Set<String>> sessionSubscriptions = new ConcurrentHashMap<>();

    public ChatWebSocketHandler(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        sessionSubscriptions.put(session.getId(), ConcurrentHashMap.newKeySet());
        sendSafe(session, Map.of(
            "event", "PRESENCE",
            "adminOnline", true,
            "onlineAdminCount", Math.max(1, adminSessions.size())
        ));
    }

    @Override
    @SuppressWarnings("unchecked")
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        try {
            Map<String, Object> payload = objectMapper.readValue(message.getPayload(), Map.class);
            String action = String.valueOf(payload.getOrDefault("action", ""));
            switch (action) {
                case "SUBSCRIBE_ADMIN" -> {
                    adminSessions.add(session);
                    broadcastPresence();
                }
                case "SUBSCRIBE_CONVERSATION" -> {
                    String conversationId = String.valueOf(payload.getOrDefault("conversationId", "")).trim();
                    if (!conversationId.isEmpty()) {
                        conversationSessions
                            .computeIfAbsent(conversationId, k -> ConcurrentHashMap.newKeySet())
                            .add(session);
                        sessionSubscriptions
                            .computeIfAbsent(session.getId(), k -> ConcurrentHashMap.newKeySet())
                            .add(conversationId);
                    }
                }
                case "TYPING" -> {
                    String conversationId = String.valueOf(payload.getOrDefault("conversationId", "")).trim();
                    String senderRole = String.valueOf(payload.getOrDefault("senderRole", "CUSTOMER"));
                    String senderName = String.valueOf(payload.getOrDefault("senderName", ""));
                    if (!conversationId.isEmpty()) {
                        broadcastToConversation(conversationId, Map.of(
                            "event", "TYPING",
                            "conversationId", conversationId,
                            "senderRole", senderRole,
                            "senderName", senderName
                        ));
                    }
                }
                case "PING" -> sendSafe(session, Map.of("event", "PONG"));
                default -> {}
            }
        } catch (Exception ignored) {
            // Ignore malformed client frames gracefully.
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        adminSessions.remove(session);
        Set<String> subs = sessionSubscriptions.remove(session.getId());
        if (subs != null) {
            for (String convId : subs) {
                Set<WebSocketSession> set = conversationSessions.get(convId);
                if (set != null) {
                    set.remove(session);
                    if (set.isEmpty()) {
                        conversationSessions.remove(convId);
                    }
                }
            }
        }
        broadcastPresence();
    }

    public int getOnlineAdminCount() {
        return Math.max(1, adminSessions.size());
    }

    public void broadcastNewMessage(String conversationId, Object messageDto, Object conversationDto) {
        Map<String, Object> frame = Map.of(
            "event", "MESSAGE",
            "conversationId", conversationId,
            "message", messageDto,
            "conversation", conversationDto
        );
        broadcastToConversation(conversationId, frame);
        for (WebSocketSession admin : adminSessions) {
            sendSafe(admin, frame);
        }
    }

    public void broadcastConversationUpdated(String conversationId, Object conversationDto) {
        Map<String, Object> frame = Map.of(
            "event", "CONVERSATION_UPDATED",
            "conversationId", conversationId,
            "conversation", conversationDto
        );
        broadcastToConversation(conversationId, frame);
        for (WebSocketSession admin : adminSessions) {
            sendSafe(admin, frame);
        }
    }

    private void broadcastToConversation(String conversationId, Map<String, Object> payload) {
        Set<WebSocketSession> targets = conversationSessions.get(conversationId);
        if (targets == null) return;
        for (WebSocketSession session : targets) {
            sendSafe(session, payload);
        }
    }

    private void broadcastPresence() {
        Map<String, Object> frame = Map.of(
            "event", "PRESENCE",
            "adminOnline", true,
            "onlineAdminCount", getOnlineAdminCount()
        );
        for (WebSocketSession admin : adminSessions) {
            sendSafe(admin, frame);
        }
        for (Set<WebSocketSession> set : conversationSessions.values()) {
            for (WebSocketSession session : set) {
                sendSafe(session, frame);
            }
        }
    }

    private void sendSafe(WebSocketSession session, Map<String, Object> payload) {
        if (!session.isOpen()) return;
        try {
            String json = objectMapper.writeValueAsString(payload);
            synchronized (session) {
                session.sendMessage(new TextMessage(json));
            }
        } catch (IOException ignored) {
            // Session likely closed mid-write.
        }
    }
}
