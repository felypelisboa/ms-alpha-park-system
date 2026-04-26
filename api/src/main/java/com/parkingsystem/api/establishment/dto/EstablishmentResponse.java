package com.parkingsystem.api.establishment.dto;

import com.parkingsystem.api.establishment.EstablishmentEntity;

import java.time.Instant;
import java.util.UUID;

public record EstablishmentResponse(
        UUID id,
        String name,
        String document,
        String address,
        String timezone,
        boolean active,
        Instant createdAt,
        Instant updatedAt
) {
    public static EstablishmentResponse from(EstablishmentEntity e) {
        return new EstablishmentResponse(
                e.getId(),
                e.getName(),
                e.getDocument(),
                e.getAddress(),
                e.getTimezone(),
                e.isActive(),
                e.getCreatedAt(),
                e.getUpdatedAt()
        );
    }
}
