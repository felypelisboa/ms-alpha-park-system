package com.parkingsystem.api.establishment;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "establishment")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EstablishmentEntity {

    @Id
    @GeneratedValue
    @JdbcTypeCode(SqlTypes.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @Column(name = "name", nullable = false, length = 120)
    private String name;

    @Column(name = "document", nullable = false, unique = true, length = 20)
    private String document;

    @Column(name = "address", length = 255)
    private String address;

    @Column(name = "timezone", nullable = false, length = 64)
    private String timezone = "America/Sao_Paulo";

    @Column(name = "active", nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public static EstablishmentEntity create(String name, String document, String address, String timezone) {
        EstablishmentEntity e = new EstablishmentEntity();
        e.name = name;
        e.document = document;
        e.address = address;
        if (timezone != null && !timezone.isBlank()) {
            e.timezone = timezone;
        }
        e.active = true;
        return e;
    }
}
