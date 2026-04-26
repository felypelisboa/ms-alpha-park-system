package com.parkingsystem.api.establishment;

import com.parkingsystem.api.establishment.dto.CreateEstablishmentRequest;
import com.parkingsystem.api.establishment.dto.EstablishmentResponse;
import com.parkingsystem.api.establishment.dto.UpdateEstablishmentRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/establishments")
public class EstablishmentController {

    private final EstablishmentService service;

    public EstablishmentController(EstablishmentService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'MANAGER')")
    public Page<EstablishmentResponse> list(Pageable pageable) {
        return service.list(pageable).map(EstablishmentResponse::from);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'MANAGER')")
    public EstablishmentResponse get(@PathVariable UUID id) {
        return EstablishmentResponse.from(service.getById(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<EstablishmentResponse> create(
            @Valid @RequestBody CreateEstablishmentRequest req) {
        EstablishmentEntity created = service.create(req);
        return ResponseEntity.created(URI.create("/api/v1/establishments/" + created.getId()))
                .body(EstablishmentResponse.from(created));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public EstablishmentResponse update(@PathVariable UUID id,
                                        @Valid @RequestBody UpdateEstablishmentRequest req) {
        return EstablishmentResponse.from(service.update(id, req));
    }
}
