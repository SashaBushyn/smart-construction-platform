package com.smartconstruction.notification.notification;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public Notification createTaskStatusNotification(Long userId, String type, String payload) {
        // P5.3: поки лише персистимо (channel IN_APP, статус PENDING);
        // реальна доставка (email/websocket) - P5.4
        Notification notification = new Notification(userId, type, payload, NotificationChannel.IN_APP);
        return notificationRepository.save(notification);
    }
}
