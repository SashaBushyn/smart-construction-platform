package com.smartconstruction.auth.auth;

import com.smartconstruction.security.Role;

import java.time.Instant;

public record RegisterResponse(
        Long id,
        String email,
        String fullName,
        Role role,
        Instant createdAt
) {
}
