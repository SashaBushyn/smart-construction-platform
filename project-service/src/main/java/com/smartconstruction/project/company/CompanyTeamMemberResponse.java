package com.smartconstruction.project.company;

import com.smartconstruction.security.Role;

import java.time.Instant;

public record CompanyTeamMemberResponse(
        Long userId,
        String fullName,
        String email,
        Role platformRole,
        CompanyRole companyRole,
        CompanyMemberStatus status,
        Instant joinedAt
) {
}
