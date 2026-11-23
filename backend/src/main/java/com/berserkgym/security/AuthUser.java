package com.berserkgym.security;

import com.berserkgym.user.Role;

/** Principal autenticado extraído del JWT. Se inyecta con {@code @AuthenticationPrincipal AuthUser me}. */
public record AuthUser(Long id, Role role) {

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }

    public boolean isTrainer() {
        return role == Role.TRAINER;
    }
}
