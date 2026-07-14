package com.smartconstruction.task.timelog;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;

// Запис витраченого часу. workDate необов'язковий (за замовчуванням - сьогодні).
public record LogTimeRequest(
        @NotNull Long projectId,
        Long taskId,
        @NotNull @Positive Integer minutes,
        LocalDate workDate,
        String note
) {
}
