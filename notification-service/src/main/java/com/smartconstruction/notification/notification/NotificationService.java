package com.smartconstruction.notification.notification;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final EmailNotificationSender emailSender;

    public NotificationService(NotificationRepository notificationRepository, EmailNotificationSender emailSender) {
        this.notificationRepository = notificationRepository;
        this.emailSender = emailSender;
    }

    @Transactional
    public Notification createTaskStatusNotification(Long userId, String type, String payload) {
        Notification notification = new Notification(userId, type, payload, NotificationChannel.EMAIL);
        notificationRepository.save(notification);

        // notification-service не знає email користувача (він в auth-service),
        // тож для демо формуємо адресу з userId. У проді тут був би виклик до
        // auth-service за реальним email. Якщо виконавця не призначено - лишаємо PENDING.
        if (userId != null) {
            String to = "user-" + userId + "@smartconstruction.dev";
            boolean sent = emailSender.send(
                    to,
                    "Оновлення статусу задачі",
                    "Змінився статус задачі, що вас стосується.\n\nДеталі події:\n" + payload
            );
            if (sent) {
                notification.markSent();
            } else {
                notification.markFailed();
            }
        }

        return notificationRepository.saveAndFlush(notification);
    }
}
