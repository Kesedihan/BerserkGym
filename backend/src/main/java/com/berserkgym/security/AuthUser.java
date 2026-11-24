package com.berserkgym.security;

import com.berserkgym.user.Role;

/** Principal autenticado extraído del JWT. Se inyecta con {@code @AuthenticationPrincipal AuthUser me}. */
public record AuthUser(Long id, Role role, boolean athleteAccess) {

    public AuthUser(Long id, Role role) {
        this(id, role, role == Role.USER || role == Role.TRAINER);
    }

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }

    public boolean isTrainer() {
        return role == Role.TRAINER;
    }

    public boolean isReception() {
        return role == Role.RECEPTION;
    }

    public boolean hasAthleteAccess() {
        return role == Role.USER || role == Role.TRAINER || (role == Role.RECEPTION && athleteAccess);
    }
}
