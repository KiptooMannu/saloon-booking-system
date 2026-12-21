package com.salonflow.security;

import com.salonflow.entity.UserRole;

public record CurrentUserPrincipal(
    String userId,
    String email,
    String fullName,
    UserRole role
) {}
