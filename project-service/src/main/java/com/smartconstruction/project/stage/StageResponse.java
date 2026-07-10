package com.smartconstruction.project.stage;

import com.smartconstruction.project.project.ProjectStatus;

import java.time.Instant;
import java.time.LocalDate;

public record StageResponse(
        Long id,
        Long projectId,
        String name,
        Integer stageOrder,
        ProjectStatus status,
        LocalDate plannedStartDate,
        LocalDate plannedEndDate,
        LocalDate actualStartDate,
        LocalDate actualEndDate,
        Instant createdAt,
        Instant updatedAt
) {
    public static StageResponse from(Stage stage) {
        return new StageResponse(
                stage.getId(),
                stage.getProjectId(),
                stage.getName(),
                stage.getStageOrder(),
                stage.getStatus(),
                stage.getPlannedStartDate(),
                stage.getPlannedEndDate(),
                stage.getActualStartDate(),
                stage.getActualEndDate(),
                stage.getCreatedAt(),
                stage.getUpdatedAt()
        );
    }
}
