package com.smartconstruction.project.project;

import java.time.Instant;

public record ProjectResponse(
        Long id,
        String name,
        String address,
        String customerName,
        ProjectStatus status,
        Long createdBy,
        Long managerUserId,
        Instant createdAt,
        Instant updatedAt
) {
    public static ProjectResponse from(Project project) {
        return new ProjectResponse(
                project.getId(),
                project.getName(),
                project.getAddress(),
                project.getCustomerName(),
                project.getStatus(),
                project.getCreatedBy(),
                project.getManagerUserId(),
                project.getCreatedAt(),
                project.getUpdatedAt()
        );
    }
}
