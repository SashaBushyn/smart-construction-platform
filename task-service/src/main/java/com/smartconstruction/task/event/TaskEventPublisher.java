package com.smartconstruction.task.event;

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
        // Публікація події - не критичний шлях: якщо Kafka недоступна чи серіалізація
        // впала, лог, але НЕ завалюємо саму зміну статусу (інакше збій брокера ламає
        // бізнес-операцію). Ловимо всі винятки, включно з async-збоєм send().
        try {
            String json = objectMapper.writeValueAsString(event);
            // ключ = taskId, щоб події однієї задачі впорядковано лягали в одну партицію
            kafkaTemplate.send(topic, String.valueOf(event.taskId()), json)
                    .whenComplete((result, ex) -> {
                        if (ex != null) {
                            log.error("Failed to publish TaskStatusChangedEvent for task {}", event.taskId(), ex);
                        } else {
                            log.info("Published TaskStatusChangedEvent for task {} ({} -> {})",
                                    event.taskId(), event.oldStatus(), event.newStatus());
                        }
                    });
        } catch (Exception ex) {
            log.error("Failed to publish TaskStatusChangedEvent for task {}", event.taskId(), ex);
        }
    }
}
