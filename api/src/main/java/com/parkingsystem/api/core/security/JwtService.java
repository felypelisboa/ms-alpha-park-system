package com.parkingsystem.api.core.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Map;
import java.util.UUID;

@Service
public class JwtService {

    private final SecretKey key;
    private final Duration expiration;

    public JwtService(SecurityProperties props) {
        byte[] decoded = java.util.Base64.getDecoder().decode(props.security().jwtSecret());
        this.key = Keys.hmacShaKeyFor(decoded);
        this.expiration = Duration.ofMinutes(props.security().jwtExpirationMinutes());
    }

    public String generate(UUID userId, String email, String role, UUID establishmentId) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(userId.toString())
                .claim("email", email)
                .claim("role", role)
                .claim("establishmentId", establishmentId == null ? null : establishmentId.toString())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(expiration)))
                .signWith(key)
                .compact();
    }

    public Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public long expirationSeconds() {
        return expiration.toSeconds();
    }
}
