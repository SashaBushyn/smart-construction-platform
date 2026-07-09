package com.smartconstruction.security;

public record AuthenticatedUser(
        Long userId,
        String email,
        String fullName,
        Role role
) {
}
