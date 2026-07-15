package com.smartconstruction.task.timelog;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record UpdateTimeLogRequest(
        @NotNull @Positive @Max(1440) Integer minutes
) {
}
