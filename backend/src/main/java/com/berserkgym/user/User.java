package com.berserkgym.user;

import jakarta.persistence.*;
import com.berserkgym.subscription.MembershipTerm;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "member_code")
    private String memberCode;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(nullable = false)
    private String nickname;

    @Column(nullable = false)
    private String phone;

    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role = Role.USER;

    @Column(name = "weight_kg")
    private Double weightKg;

    @Column(name = "height_cm")
    private Integer heightCm;

    @Column(name = "birth_year")
    private Integer birthYear;

    @Enumerated(EnumType.STRING)
    @Column(name = "strength_reference_sex", length = 1)
    private StrengthReferenceSex strengthReferenceSex;

    @Column(name = "avatar_url", columnDefinition = "TEXT")
    private String avatarUrl;

    @Column(nullable = false)
    private int xp;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(name = "athlete_access", nullable = false)
    private boolean athleteAccess = true;

    // --- Suscripción (RF-04, RF-17) ---
    @Column(name = "plan_name")
    private String planName;

    @Column(name = "monthly_fee")
    private BigDecimal monthlyFee;

    @Enumerated(EnumType.STRING)
    @Column(name = "membership_term", length = 16)
    private MembershipTerm membershipTerm;

    /** Último día (inclusive) con acceso permitido. Null = nunca ha pagado. */
    @Column(name = "plan_expires_at")
    private LocalDate planExpiresAt;

    @Column(name = "last_reminder_at")
    private Instant lastReminderAt;

    @Column(name = "whatsapp_opt_in", nullable = false)
    private boolean whatsappOptIn;

    @Column(name = "whatsapp_opt_in_at")
    private Instant whatsappOptInAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }

    public boolean hasAthleteAccess() {
        return role != Role.ADMIN && athleteAccess;
    }

    public String initials() {
        // Atletas: iniciales del apodo público ("Marcos R." -> MR). Staff: del nombre real ("Diego Ramírez" -> DR).
        boolean useNickname = (role == Role.USER || role == Role.TRAINER)
                && nickname != null && !nickname.isBlank();
        return Initials.of(useNickname ? nickname : fullName);
    }
}
