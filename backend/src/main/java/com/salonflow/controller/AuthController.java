package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/bootstrap-status")
    public BootstrapStatusResponse getBootstrapStatus() {
        return authService.getBootstrapStatus();
    }

    @PostMapping("/setup-admin")
    public AuthSessionResponse setupInitialAdmin(@Valid @RequestBody RegisterRequest request) {
        return authService.setupInitialAdmin(request);
    }

    @PostMapping("/login")
    public AuthSessionResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/register")
    public AuthSessionResponse registerCustomer(@Valid @RequestBody RegisterRequest request) {
        return authService.registerCustomer(request);
    }

    @GetMapping("/me")
    public UserDto getCurrentUser() {
        return authService.getCurrentUser();
    }

    @PutMapping("/me")
    public UserDto updateMyProfile(@Valid @RequestBody ProfileUpdateRequest request) {
        return authService.updateMyProfile(request);
    }
}
