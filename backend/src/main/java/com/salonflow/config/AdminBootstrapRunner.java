package com.salonflow.config;

import com.salonflow.entity.UserEntity;
import com.salonflow.entity.UserRole;
import com.salonflow.repository.UserRepository;
import java.time.Instant;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Optionally provisions the initial ADMIN user if SALONFLOW_ADMIN_EMAIL and
 * SALONFLOW_ADMIN_PASSWORD environment variables are provided and no ADMIN exists.
 * Otherwise the UI provides a one-time /api/auth/setup-admin screen on first run.
 */
@Component
public class AdminBootstrapRunner implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.bootstrap.admin-email:}")
    private String adminEmail;

    @Value("${app.bootstrap.admin-password:}")
    private String adminPassword;

    @Value("${app.bootstrap.admin-name:SalonFlow Administrator}")
    private String adminName;

    @Value("${app.bootstrap.admin-phone:+254700000000}")
    private String adminPhone;

    public AdminBootstrapRunner(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.existsByRole(UserRole.ADMIN)) {
            return;
        }
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            return;
        }

        String normalizedEmail = adminEmail.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            return;
        }

        UserEntity admin = new UserEntity();
        admin.setId("usr-" + UUID.randomUUID());
        admin.setFullName(adminName.trim());
        admin.setEmail(normalizedEmail);
        admin.setPhone(adminPhone.trim());
        admin.setPasswordHash(passwordEncoder.encode(adminPassword));
        admin.setRole(UserRole.ADMIN);
        admin.setAvatarUrl("/images/user/user-01.jpg");
        admin.setActive(true);
        admin.setCreatedAt(Instant.now());
        userRepository.save(admin);
    }
}
