package com.smartconstruction.notification.consumer;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartconstruction.notification.notification.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.stereotype.Component;

@Component
public class TaskEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(TaskEventConsumer.class);

    private final ObjectMapper objectMapper;
    private final NotificationService notificationService;

    public TaskEventConsumer(ObjectMapper objectMapper, NotificationService notificationService) {
        this.objectMapper = objectMapper;
        this.notificationService = notificationService;
    }

    @KafkaListener(
            topics = "${app.kafka.task-events-topic}",
            groupId = "${spring.kafka.consumer.group-id}"
    )
    public void onTaskEvent(
            @Payload String message,
            @Header(name = KafkaHeaders.RECEIVED_KEY, required = false) String key
    ) {
        log.info("Received task-event [key={}]: {}", key, message);
        try {
            TaskStatusChangedEvent event = objectMapper.readValue(message, TaskStatusChangedEvent.class);
            // адресат сповіщення - виконавець задачі (може бути null, якщо не призначений)
            notificationService.createTaskStatusNotification(
                    event.assigneeUserId(),
                    "TASK_STATUS_CHANGED",
                    message
            );
            log.info("Persisted notification for task {} ({} -> {})",
                    event.taskId(), event.oldStatus(), event.newStatus());
        } catch (Exception ex) {
            // не кидаємо далі: інакше Kafka ретраїтиме "отруйне" повідомлення нескінченно.
            // повноцінний dead-letter-topic - Phase 7
            log.error("Failed to process task-event: {}", message, ex);
        }
    }
}
