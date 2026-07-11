package com.smartconstruction.notification.consumer;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.Instant;

/**
 * Дзеркало події з task-service. @JsonIgnoreProperties(ignoreUnknown) - щоб додавання
 * нових полів у продюсері не ламало десеріалізацію тут (толерантність до змін контракту).
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record TaskStatusChangedEvent(
        Long taskId,
        Long projectId,
        Long stageId,
        String oldStatus,
        String newStatus,
        Long assigneeUserId,
        Instant occurredAt
) {
}
