package com.smartconstruction.auth.security;

import com.smartconstruction.auth.user.User;
import com.smartconstruction.security.JwtProperties;
import com.smartconstruction.security.TokenType;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.util.Date;

@Component
public class JwtService {

    private final SecretKey signingKey;
    private final JwtProperties properties;

    public JwtService(JwtProperties properties) {
        this.signingKey = Keys.hmacShaKeyFor(Decoders.BASE64.decode(properties.getSecret()));
        this.properties = properties;
    }

    public String generateAccessToken(User user) {
        return buildToken(user, TokenType.ACCESS, properties.getAccessTokenTtlSeconds());
    }

    public String generateRefreshToken(User user) {
        return buildToken(user, TokenType.REFRESH, properties.getRefreshTokenTtlSeconds());
    }

    public long getAccessTokenTtlSeconds() {
        return properties.getAccessTokenTtlSeconds();
    }

    private String buildToken(User user, TokenType type, long ttlSeconds) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(user.getId()))
                .claim("email", user.getEmail())
                .claim("fullName", user.getFullName())
                .claim("role", user.getRole().name())
                .claim("type", type.name())
                .issuer(properties.getIssuer())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(ttlSeconds)))
                .signWith(signingKey)
                .compact();
    }
}
