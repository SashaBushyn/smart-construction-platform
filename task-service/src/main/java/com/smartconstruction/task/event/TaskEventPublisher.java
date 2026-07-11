package com.smartconstruction.task.event;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
public class TaskEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(TaskEventPublisher.class);

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;
    private final String topic;

    public TaskEventPublisher(
            KafkaTemplate<String, String> kafkaTemplate,
            ObjectMapper objectMapper,
            @Value("${app.kafka.task-events-topic}") String topic
    ) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
        this.topic = topic;
    }

    public void publishStatusChanged(TaskStatusChangedEvent event) {
        try {
            String json = objectMapper.writeValueAsString(event);
            // ключ = taskId, щоб події однієї задачі впорядковано лягали в одну партицію
            kafkaTemplate.send(topic, String.valueOf(event.taskId()), json);
            log.info("Published TaskStatusChangedEvent for task {} ({} -> {})",
                    event.taskId(), event.oldStatus(), event.newStatus());
        } catch (JsonProcessingException ex) {
            // подія - не критичний шлях; лог, але не завалюємо саму зміну статусу
            log.error("Failed to serialize TaskStatusChangedEvent for task {}", event.taskId(), ex);
        }
    }
}
