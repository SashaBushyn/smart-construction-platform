package com.smartconstruction.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import javax.crypto.SecretKey;

public class JwtTokenValidator {

    private final SecretKey signingKey;

    public JwtTokenValidator(JwtProperties properties) {
        if (properties.getSecret() == null || properties.getSecret().isBlank()) {
            throw new IllegalStateException("Set JWT_SECRET before starting the service");
        }
        this.signingKey = Keys.hmacShaKeyFor(Decoders.BASE64.decode(properties.getSecret()));
    }

    public AuthenticatedUser validateAccessToken(String token) {
        return validateTokenOfType(token, TokenType.ACCESS);
    }

    public AuthenticatedUser validateRefreshToken(String token) {
        return validateTokenOfType(token, TokenType.REFRESH);
    }

    private AuthenticatedUser validateTokenOfType(String token, TokenType expectedType) {
        Claims claims = parseClaims(token);

        String type = claims.get("type", String.class);
        if (!expectedType.name().equals(type)) {
            throw new InvalidTokenException("Token is not a " + expectedType.name().toLowerCase() + " token");
        }

        return toAuthenticatedUser(claims);
    }

    private Claims parseClaims(String token) {
        try {
            return Jwts.parser()
                    .verifyWith(signingKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
        } catch (JwtException | IllegalArgumentException ex) {
            throw new InvalidTokenException("Invalid or expired token", ex);
        }
    }

    private AuthenticatedUser toAuthenticatedUser(Claims claims) {
        Long userId = Long.valueOf(claims.getSubject());
        String email = claims.get("email", String.class);
        String fullName = claims.get("fullName", String.class);
        Role role = Role.valueOf(claims.get("role", String.class));

        return new AuthenticatedUser(userId, email, fullName, role);
    }
}
