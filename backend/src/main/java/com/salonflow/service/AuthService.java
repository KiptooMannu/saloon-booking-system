package com.salonflow.service;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.entity.CustomerEntity;
import com.salonflow.entity.UserEntity;
import com.salonflow.entity.UserRole;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.CustomerRepository;
import com.salonflow.repository.UserRepository;
import com.salonflow.security.CurrentUserPrincipal;
import com.salonflow.security.JwtService;
import com.salonflow.security.SecurityContextHelper;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final CustomerRepository customerRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SecurityContextHelper securityContextHelper;

    public AuthService(
        UserRepository userRepository,
        CustomerRepository customerRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        SecurityContextHelper securityContextHelper
    ) {
        this.userRepository = userRepository;
        this.customerRepository = customerRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.securityContextHelper = securityContextHelper;
    }

    @Transactional(readOnly = true)
    public BootstrapStatusResponse getBootstrapStatus() {
        return new BootstrapStatusResponse(userRepository.existsByRole(UserRole.ADMIN));
    }

    @Transactional
    public AuthSessionResponse setupInitialAdmin(RegisterRequest req) {
        if (userRepository.existsByRole(UserRole.ADMIN)) {
            throw ApiException.conflict("An administrator account already exists.");
        }
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists.");
        }

        UserEntity admin = new UserEntity();
        admin.setId("usr-" + UUID.randomUUID());
        admin.setFullName(req.fullName().trim());
        admin.setEmail(email);
        admin.setPhone(req.phone().trim());
        admin.setPasswordHash(passwordEncoder.encode(req.password()));
        admin.setRole(UserRole.ADMIN);
        admin.setAvatarUrl("/images/user/user-01.jpg");
        admin.setActive(true);
        admin.setCreatedAt(Instant.now());
        userRepository.save(admin);

        return buildSession(admin);
    }

    @Transactional(readOnly = true)
    public AuthSessionResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        UserEntity user = userRepository.findByEmailIgnoreCase(email)
            .filter(UserEntity::isActive)
            .orElseThrow(() -> ApiException.unauthorized("Invalid email or password."));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password.");
        }

        return buildSession(user);
    }

    @Transactional
    public AuthSessionResponse registerCustomer(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists.");
        }

        UserEntity user = new UserEntity();
        user.setId("usr-" + UUID.randomUUID());
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setPhone(req.phone().trim());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(UserRole.CUSTOMER);
        user.setAvatarUrl("/images/user/user-10.jpg");
        user.setActive(true);
        user.setCreatedAt(Instant.now());
        userRepository.save(user);

        CustomerEntity customer = new CustomerEntity();
        customer.setId("cust-" + UUID.randomUUID());
        customer.setUser(user);
        customer.setFullName(user.getFullName());
        customer.setEmail(email);
        customer.setPhone(user.getPhone());
        customer.setAvatarUrl(user.getAvatarUrl());
        customer.setRegistrationDate(LocalDate.now());
        customer.setPreferences("");
        customer.setInternalNotes("");
        customer.setWalkInOnly(false);
        customerRepository.save(customer);

        return buildSession(user);
    }

    @Transactional(readOnly = true)
    public UserDto getCurrentUser() {
        CurrentUserPrincipal principal = securityContextHelper.requireCurrentUser();
        UserEntity user = userRepository.findById(principal.userId())
            .orElseThrow(() -> ApiException.unauthorized("User account not found."));
        return DtoMapper.toUserDto(user);
    }

    @Transactional
    public UserDto updateMyProfile(ProfileUpdateRequest req) {
        CurrentUserPrincipal principal = securityContextHelper.requireCurrentUser();
        UserEntity user = userRepository.findById(principal.userId())
            .orElseThrow(() -> ApiException.unauthorized("User account not found."));

        user.setFullName(req.fullName().trim());
        user.setPhone(req.phone().trim());
        userRepository.save(user);

        if (user.getRole() == UserRole.CUSTOMER) {
            customerRepository.findByUserId(user.getId()).ifPresent(cust -> {
                cust.setFullName(user.getFullName());
                cust.setPhone(user.getPhone());
                cust.setPreferredEmployeeId(
                    req.preferredEmployeeId() != null && !req.preferredEmployeeId().isBlank()
                        ? req.preferredEmployeeId()
                        : null
                );
                if (req.preferences() != null) {
                    cust.setPreferences(req.preferences().trim());
                }
                customerRepository.save(cust);
            });
        }

        return DtoMapper.toUserDto(user);
    }

    private AuthSessionResponse buildSession(UserEntity user) {
        String token = jwtService.generateToken(user);
        String expiresAt = jwtService.computeExpirationInstant().toString();
        return new AuthSessionResponse(token, DtoMapper.toUserDto(user), expiresAt);
    }
}
