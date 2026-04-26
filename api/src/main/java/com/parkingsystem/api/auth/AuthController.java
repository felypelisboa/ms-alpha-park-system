package com.parkingsystem.api.auth;

import com.parkingsystem.api.auth.dto.LoginRequest;
import com.parkingsystem.api.auth.dto.LoginResponse;
import com.parkingsystem.api.core.security.AuthenticatedUser;
import com.parkingsystem.api.user.UserService;
import com.parkingsystem.api.user.dto.UserResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final UserService userService;

    public AuthController(AuthService authService, UserService userService) {
        this.authService = authService;
        this.userService = userService;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }

    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal AuthenticatedUser principal) {
        return UserResponse.from(userService.getById(principal.id()));
    }
}
