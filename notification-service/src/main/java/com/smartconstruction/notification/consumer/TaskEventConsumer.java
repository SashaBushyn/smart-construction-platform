package com.smartconstruction.notification.consumer;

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

    // P5.2: поки лише логуємо вхідні події; парсинг + збереження в notifications - P5.3
    @KafkaListener(
            topics = "${app.kafka.task-events-topic}",
            groupId = "${spring.kafka.consumer.group-id}"
    )
    public void onTaskEvent(
            @Payload String message,
            @Header(name = KafkaHeaders.RECEIVED_KEY, required = false) String key
    ) {
        log.info("Received task-event [key={}]: {}", key, message);
    }
}
