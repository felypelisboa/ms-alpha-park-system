package com.parkingsystem.api.auth;

import com.parkingsystem.api.auth.dto.LoginRequest;
import com.parkingsystem.api.auth.dto.LoginResponse;
import com.parkingsystem.api.core.exception.ApiException;
import com.parkingsystem.api.core.security.JwtService;
import com.parkingsystem.api.user.UserEntity;
import com.parkingsystem.api.user.UserRepository;
import com.parkingsystem.api.user.UserService;
import com.parkingsystem.api.user.dto.UserResponse;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AuthService {

    private final UserRepository userRepo;
    private final UserService userService;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepo, UserService userService,
                       PasswordEncoder encoder, JwtService jwtService) {
        this.userRepo = userRepo;
        this.userService = userService;
        this.encoder = encoder;
        this.jwtService = jwtService;
    }

    public LoginResponse login(LoginRequest req) {
        UserEntity user = userRepo.findByEmailIgnoreCase(req.email())
                .orElseThrow(() -> ApiException.unauthorized("BAD_CREDENTIALS",
                        "Email ou senha inválidos"));

        if (!user.isActive()) {
            throw ApiException.unauthorized("USER_INACTIVE", "Usuário inativo");
        }
        if (!encoder.matches(req.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("BAD_CREDENTIALS",
                    "Email ou senha inválidos");
        }

        String token = jwtService.generate(
                user.getId(),
                user.getEmail(),
                user.getRole().name(),
                user.getEstablishmentId()
        );
        userService.touchLastLogin(user.getId());

        return LoginResponse.of(token, jwtService.expirationSeconds(), UserResponse.from(user));
    }
}
