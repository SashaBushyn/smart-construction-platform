package com.smartconstruction.notification.notification;

import java.time.Instant;

public record NotificationResponse(
        Long id,
        Long userId,
        String type,
        String payload,
        NotificationChannel channel,
        NotificationStatus status,
        Instant createdAt,
        Instant sentAt,
        Instant readAt
) {
    public static NotificationResponse from(Notification n) {
        return new NotificationResponse(
                n.getId(),
                n.getUserId(),
                n.getType(),
                n.getPayload(),
                n.getChannel(),
                n.getStatus(),
                n.getCreatedAt(),
                n.getSentAt(),
                n.getReadAt()
        );
    }
}
