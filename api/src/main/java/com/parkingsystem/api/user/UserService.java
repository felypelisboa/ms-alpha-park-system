package com.parkingsystem.api.user;

import com.parkingsystem.api.core.exception.ApiException;
import com.parkingsystem.api.user.dto.CreateUserRequest;
import com.parkingsystem.api.user.dto.UpdateUserRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
@Transactional
public class UserService {

    private final UserRepository repo;
    private final PasswordEncoder encoder;

    public UserService(UserRepository repo, PasswordEncoder encoder) {
        this.repo = repo;
        this.encoder = encoder;
    }

    @Transactional(readOnly = true)
    public Page<UserEntity> list(UUID establishmentId, Pageable pageable) {
        if (establishmentId == null) {
            return repo.findAll(pageable);
        }
        return repo.findByEstablishmentId(establishmentId, pageable);
    }

    @Transactional(readOnly = true)
    public UserEntity getById(UUID id) {
        return repo.findById(id).orElseThrow(() ->
                ApiException.notFound("USER_NOT_FOUND", "Usuário não encontrado"));
    }

    @Transactional(readOnly = true)
    public UserEntity getByEmail(String email) {
        return repo.findByEmailIgnoreCase(email).orElseThrow(() ->
                ApiException.notFound("USER_NOT_FOUND", "Usuário não encontrado"));
    }

    public UserEntity create(CreateUserRequest req) {
        if (repo.existsByEmailIgnoreCase(req.email())) {
            throw ApiException.conflict("USER_EMAIL_TAKEN", "Já existe usuário com esse e-mail");
        }
        validateEstablishmentForRole(req.role(), req.establishmentId());

        UserEntity entity = UserEntity.create(
                req.email().toLowerCase(),
                encoder.encode(req.password()),
                req.fullName(),
                req.role(),
                req.establishmentId()
        );
        return repo.save(entity);
    }

    public UserEntity update(UUID id, UpdateUserRequest req) {
        UserEntity user = getById(id);
        user.setFullName(req.fullName());
        user.setActive(req.active());
        return user;
    }

    public void touchLastLogin(UUID id) {
        repo.findById(id).ifPresent(u -> u.setLastLoginAt(Instant.now()));
    }

    private void validateEstablishmentForRole(UserRole role, UUID establishmentId) {
        if (role == UserRole.SUPER_ADMIN && establishmentId != null) {
            throw ApiException.badRequest("SUPER_ADMIN_NO_ESTABLISHMENT",
                    "Super-admin não pertence a um estabelecimento");
        }
        if ((role == UserRole.MANAGER || role == UserRole.OPERATOR) && establishmentId == null) {
            throw ApiException.badRequest("USER_NEEDS_ESTABLISHMENT",
                    "Usuário com esse papel precisa estar vinculado a um estabelecimento");
        }
    }
}
