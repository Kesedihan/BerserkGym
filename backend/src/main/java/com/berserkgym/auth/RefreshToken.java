package com.berserkgym.auth;

import com.berserkgym.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "refresh_tokens")
@Getter
@Setter
@NoArgsConstructor
public class RefreshToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    /** Solo se guarda el hash SHA-256: el token en claro nunca toca la base de datos. */
    @Column(name = "token_hash", nullable = false)
    private String tokenHash;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "absolute_expires_at", nullable = false)
    private Instant absoluteExpiresAt;

    @Column(name = "remember_me", nullable = false)
    private boolean rememberMe;

    @Column(name = "family_id", nullable = false)
    private UUID familyId;

    @Column(nullable = false)
    private boolean revoked;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    @Column(name = "grace_refresh_token_ciphertext", columnDefinition = "TEXT")
    private String graceRefreshTokenCiphertext;

    @Column(name = "grace_expires_at")
    private Instant graceExpiresAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();
}
