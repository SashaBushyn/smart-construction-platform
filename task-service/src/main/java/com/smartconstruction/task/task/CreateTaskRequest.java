package com.smartconstruction.task.task;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record CreateTaskRequest(
        @NotNull Long projectId,
        Long stageId,
        @NotBlank String title,
        String description,
        Long assigneeUserId,
        // необов'язково; якщо не вказано - MEDIUM. Статус на створенні не приймається,
        // нова задача завжди стартує з TODO (зміна статусу - окремий PATCH-ендпоінт, P3.4)
        TaskPriority priority,
        LocalDate dueDate
) {
}
