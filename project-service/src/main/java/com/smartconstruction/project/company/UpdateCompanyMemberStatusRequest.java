package com.smartconstruction.project.company;

import jakarta.validation.constraints.NotNull;

public record UpdateCompanyMemberStatusRequest(
        @NotNull CompanyMemberStatus status
) {
}
