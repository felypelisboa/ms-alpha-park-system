package com.parkingsystem.api.core.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "parking")
public record SecurityProperties(Security security, Cors cors) {

    public record Security(String jwtSecret, long jwtExpirationMinutes) {}

    public record Cors(List<String> allowedOrigins) {}
}
