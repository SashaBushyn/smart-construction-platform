package com.smartconstruction.project.invitation;

import java.time.Instant;

public record InvitationResponse(
        Long id,
        String email,
        Long companyId,
        String companyName,
        Long projectId,
        String projectName,
        InvitationStatus status,
        Instant expiresAt
) {
}
