package com.smartconstruction.project.contact;

import java.time.Instant;

public record ProjectContactResponse(
        Long id,
        Long projectId,
        String name,
        String companyName,
        String email,
        String phone,
        ProjectContactType type,
        boolean primary,
        Instant createdAt,
        Instant updatedAt
) {
    public static ProjectContactResponse from(ProjectContact contact) {
        return new ProjectContactResponse(
                contact.getId(),
                contact.getProjectId(),
                contact.getName(),
                contact.getCompanyName(),
                contact.getEmail(),
                contact.getPhone(),
                contact.getType(),
                contact.isPrimaryContact(),
                contact.getCreatedAt(),
                contact.getUpdatedAt()
        );
    }
}
