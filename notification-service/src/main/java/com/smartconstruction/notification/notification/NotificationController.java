package com.smartconstruction.notification.notification;

import com.smartconstruction.security.AuthenticatedUser;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    // Повертає сповіщення поточного користувача (за userId з JWT), найновіші першими.
    @GetMapping
    public ResponseEntity<List<NotificationResponse>> myNotifications(
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(notificationService.listForUser(currentUser.userId()));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Void> markAllRead(
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        notificationService.markAllRead(currentUser.userId());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{notificationId}")
    public ResponseEntity<Void> dismiss(
            @PathVariable Long notificationId,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        notificationService.dismiss(notificationId, currentUser.userId());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    public ResponseEntity<Void> clear(
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        notificationService.clear(currentUser.userId());
        return ResponseEntity.noContent().build();
    }
}
