package com.smartconstruction.task.task;

import jakarta.validation.constraints.NotNull;

public record AssignTaskRequest(
        @NotNull Long assigneeUserId
) {
}
