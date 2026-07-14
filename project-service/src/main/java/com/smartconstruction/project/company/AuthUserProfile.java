package com.smartconstruction.project.company;

import com.smartconstruction.security.Role;

import java.time.Instant;

public record AuthUserProfile(
        Long id,
        String email,
        String fullName,
        Role role,
        boolean enabled,
        Instant createdAt
) {
}
