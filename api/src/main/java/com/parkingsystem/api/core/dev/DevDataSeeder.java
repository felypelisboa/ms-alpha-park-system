package com.parkingsystem.api.core.dev;

import com.parkingsystem.api.user.UserEntity;
import com.parkingsystem.api.user.UserRepository;
import com.parkingsystem.api.user.UserRole;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Cria o super-admin default em ambientes de desenvolvimento.
 * NÃO roda em produção (limitado ao profile `dev`).
 *
 * Credenciais default:
 *   email:  admin@parking.local
 *   senha:  admin123
 */
@Component
@Profile("dev")
public class DevDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private static final String DEFAULT_EMAIL = "admin@parking.local";
    private static final String DEFAULT_PASSWORD = "admin123";

    private final UserRepository userRepo;
    private final PasswordEncoder encoder;

    public DevDataSeeder(UserRepository userRepo, PasswordEncoder encoder) {
        this.userRepo = userRepo;
        this.encoder = encoder;
    }

    @Override
    public void run(String... args) {
        if (userRepo.existsByEmailIgnoreCase(DEFAULT_EMAIL)) {
            log.info("Super-admin de dev já existe ({})", DEFAULT_EMAIL);
            return;
        }
        UserEntity admin = UserEntity.create(
                DEFAULT_EMAIL,
                encoder.encode(DEFAULT_PASSWORD),
                "Super Admin",
                UserRole.SUPER_ADMIN,
                null
        );
        userRepo.save(admin);
        log.warn("Criado super-admin de DEV: {} / {} — NUNCA usar em produção",
                DEFAULT_EMAIL, DEFAULT_PASSWORD);
    }
}
