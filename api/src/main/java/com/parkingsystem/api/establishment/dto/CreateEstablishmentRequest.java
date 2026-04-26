package com.parkingsystem.api.establishment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateEstablishmentRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Size(min = 11, max = 20) String document,
        @Size(max = 255) String address,
        @Size(max = 64) String timezone
) {}
