package com.smartconstruction.task.event;

import java.time.Instant;

/**
 * Подія зміни статусу задачі, що публікується в Kafka-топік task-events.
 * Контракт узгоджений з notification-service (він має дзеркальний record для десеріалізації) -
 * сервіси не ділять код, лише формат повідомлення.
 */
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
