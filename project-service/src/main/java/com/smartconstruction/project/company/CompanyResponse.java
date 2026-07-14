package com.smartconstruction.project.company;

import java.time.Instant;

public record CompanyResponse(
        Long id,
        String name,
        CompanyType type,
        Long createdBy,
        Instant createdAt,
        Instant updatedAt
) {
    public static CompanyResponse from(Company company) {
        return new CompanyResponse(
                company.getId(),
                company.getName(),
                company.getType(),
                company.getCreatedBy(),
                company.getCreatedAt(),
                company.getUpdatedAt()
        );
    }
}
