package com.parkingsystem.api.establishment;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface EstablishmentRepository extends JpaRepository<EstablishmentEntity, UUID> {

    boolean existsByDocument(String document);

    Page<EstablishmentEntity> findByActive(boolean active, Pageable pageable);
}
