package com.salonflow.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MS = 60_000L;
    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {
        int limit = resolveLimit(request.getMethod(), request.getRequestURI());
        if (limit <= 0) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientIp = extractClientIp(request);
        String key = clientIp + ":" + request.getRequestURI();
        long now = System.currentTimeMillis();

        Bucket bucket = buckets.compute(key, (k, existing) -> {
            if (existing == null || now - existing.windowStartMs > WINDOW_MS) {
                return new Bucket(now, new AtomicInteger(1));
            }
            existing.count.incrementAndGet();
            return existing;
        });

        if (bucket.count.get() > limit) {
            response.setStatus(429);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write(
                "{\"status\":429,\"message\":\"Too many requests. Please wait a minute and try again.\",\"timestamp\":\""
                    + Instant.now() + "\"}"
            );
            return;
        }

        filterChain.doFilter(request, response);
    }

    private int resolveLimit(String method, String uri) {
        if ("POST".equalsIgnoreCase(method) && "/api/auth/login".equals(uri)) {
            return 15;
        }
        if ("GET".equalsIgnoreCase(method) && "/api/public/bookings/lookup".equals(uri)) {
            return 20;
        }
        if ("POST".equalsIgnoreCase(method) && "/api/promos/validate".equals(uri)) {
            return 20;
        }
        if ("POST".equalsIgnoreCase(method) && "/api/chat/enquiries".equals(uri)) {
            return 10;
        }
        return 0;
    }

    private String extractClientIp(HttpServletRequest request) {
        String fwd = request.getHeader("X-Forwarded-For");
        if (fwd != null && !fwd.isBlank()) {
            return fwd.split(",")[0].trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }

    private record Bucket(long windowStartMs, AtomicInteger count) {}
}
