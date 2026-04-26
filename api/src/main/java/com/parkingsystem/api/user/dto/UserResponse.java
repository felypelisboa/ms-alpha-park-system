package com.parkingsystem.api.user.dto;

import com.parkingsystem.api.user.UserEntity;
import com.parkingsystem.api.user.UserRole;

import java.time.Instant;
import java.util.UUID;

public record UserResponse(
        UUID id,
        String email,
        String fullName,
        UserRole role,
        UUID establishmentId,
        boolean active,
        Instant lastLoginAt,
        Instant createdAt
) {
    public static UserResponse from(UserEntity e) {
        return new UserResponse(
                e.getId(),
                e.getEmail(),
                e.getFullName(),
                e.getRole(),
                e.getEstablishmentId(),
                e.isActive(),
                e.getLastLoginAt(),
                e.getCreatedAt()
        );
    }
}
