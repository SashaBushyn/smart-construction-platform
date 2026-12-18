package com.smartconstruction.ai.ratelimit;

import com.smartconstruction.ai.config.AiProperties;
import com.smartconstruction.security.AuthenticatedUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Простий in-memory ліміт генерацій на користувача (fixed window / хвилина). Виклики
 * Claude/OpenAI дорогі, тож без обмеження один менеджер міг би їх безконтрольно ганяти.
 * Спрацьовує до контролера, тож перевищення ліміту не витрачає виклик до ШІ.
 */
@Component
public class RateLimitInterceptor implements HandlerInterceptor {

    private final int limit;
    private final ConcurrentHashMap<Long, Window> windows = new ConcurrentHashMap<>();

    public RateLimitInterceptor(AiProperties properties) {
        this.limit = properties.getRateLimitPerMinute();
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws Exception {
        Long userId = currentUserId();
        if (userId == null) {
            // Автентифікацію робить security; без принципала запит і так впаде 401.
            return true;
        }
        long minute = Instant.now().getEpochSecond() / 60;
        Window window = windows.compute(userId, (key, existing) ->
                (existing == null || existing.minute != minute) ? new Window(minute) : existing);

        if (window.count.incrementAndGet() > limit) {
            response.setStatus(429);
            response.setContentType("application/json");
            response.getWriter().write(
                    "{\"status\":429,\"error\":\"Too Many Requests\","
                            + "\"message\":\"AI rate limit exceeded, please try again in a minute\"}");
            return false;
        }
        return true;
    }

    private Long currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof AuthenticatedUser user) {
            return user.userId();
        }
        return null;
    }

    private static final class Window {
        final long minute;
        final AtomicInteger count = new AtomicInteger(0);

        Window(long minute) {
            this.minute = minute;
        }
    }
}
