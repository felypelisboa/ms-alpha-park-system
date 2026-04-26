package com.parkingsystem.api.establishment;

import com.parkingsystem.api.core.exception.ApiException;
import com.parkingsystem.api.establishment.dto.CreateEstablishmentRequest;
import com.parkingsystem.api.establishment.dto.UpdateEstablishmentRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Transactional
public class EstablishmentService {

    private final EstablishmentRepository repo;

    public EstablishmentService(EstablishmentRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public Page<EstablishmentEntity> list(Pageable pageable) {
        return repo.findAll(pageable);
    }

    @Transactional(readOnly = true)
    public EstablishmentEntity getById(UUID id) {
        return repo.findById(id).orElseThrow(() ->
                ApiException.notFound("ESTABLISHMENT_NOT_FOUND", "Estabelecimento não encontrado"));
    }

    public EstablishmentEntity create(CreateEstablishmentRequest req) {
        String document = onlyDigits(req.document());
        if (repo.existsByDocument(document)) {
            throw ApiException.conflict("ESTABLISHMENT_DOCUMENT_TAKEN",
                    "Já existe estabelecimento com esse CNPJ");
        }
        return repo.save(EstablishmentEntity.create(
                req.name().trim(),
                document,
                req.address(),
                req.timezone()
        ));
    }

    public EstablishmentEntity update(UUID id, UpdateEstablishmentRequest req) {
        EstablishmentEntity entity = getById(id);
        entity.setName(req.name().trim());
        entity.setAddress(req.address());
        if (req.timezone() != null && !req.timezone().isBlank()) {
            entity.setTimezone(req.timezone());
        }
        entity.setActive(req.active());
        return entity;
    }

    private String onlyDigits(String s) {
        return s == null ? null : s.replaceAll("\\D", "");
    }
}
