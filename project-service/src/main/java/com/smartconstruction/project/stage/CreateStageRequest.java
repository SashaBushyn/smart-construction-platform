package com.smartconstruction.project.stage;

import com.smartconstruction.project.project.ProjectStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record CreateStageRequest(
        @NotBlank String name,
        @NotNull Integer stageOrder,
        @NotNull ProjectStatus status,
        LocalDate plannedStartDate,
        LocalDate plannedEndDate,
        LocalDate actualStartDate,
        LocalDate actualEndDate
) {
}
