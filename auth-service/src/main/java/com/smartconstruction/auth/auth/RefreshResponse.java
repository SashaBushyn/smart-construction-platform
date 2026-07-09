package com.smartconstruction.auth.auth;

public record RefreshResponse(
        String accessToken,
        String tokenType,
        long expiresIn
) {
}
