package com.smartconstruction.notification.notification;

public class NotificationNotFoundException extends RuntimeException {

    public NotificationNotFoundException(Long notificationId) {
        super("Notification with id " + notificationId + " was not found");
    }
}
