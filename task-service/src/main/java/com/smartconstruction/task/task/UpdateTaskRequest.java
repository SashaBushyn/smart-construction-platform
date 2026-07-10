package com.smartconstruction.task.task;

import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;

// Без status/assigneeUserId навмисно - їх зміна проходить через окремі
// PATCH /status та /assign ендпоінти (P3.4), а не через генеричний PUT
public record UpdateTaskRequest(
        @NotBlank String title,
        String description,
        Long stageId,
        TaskPriority priority,
        LocalDate dueDate
) {
}
