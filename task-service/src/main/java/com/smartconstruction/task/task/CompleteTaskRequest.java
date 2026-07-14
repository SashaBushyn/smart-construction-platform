package com.smartconstruction.task.task;

import jakarta.validation.constraints.NotNull;

// Бінарне завершення задачі воркером (чек-лист): true → DONE, false → повернути в TODO.
public record CompleteTaskRequest(
        @NotNull Boolean completed
) {
}
