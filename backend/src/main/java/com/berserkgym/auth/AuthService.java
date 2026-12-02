package com.berserkgym.auth;

import com.berserkgym.auth.AuthDtos.*;
import com.berserkgym.common.ApiException;
import com.berserkgym.common.AppProperties;
import com.berserkgym.security.JwtService;
import com.berserkgym.user.BodyWeightLog;
import com.berserkgym.user.BodyWeightLogRepository;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.user.UserSummary;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Duration RESET_CODE_TTL = Duration.ofMinutes(15);
    private static final Duration REMEMBER_REFRESH_TTL = Duration.ofDays(60);
    private static final Duration REMEMBER_ABSOLUTE_TTL = Duration.ofDays(90);
    private static final Duration SESSION_REFRESH_TTL = Duration.ofHours(24);
    private static final Duration ROTATION_GRACE = Duration.ofSeconds(12);

    private final UserRepository users;
    private final BodyWeightLogRepository weightLogs;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordResetTokenRepository resetTokens;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final MessageSender messages;
    private final AppProperties props;
    private final Clock clock;
    private final RefreshTokenCipher refreshTokenCipher;

    public AuthService(UserRepository users, BodyWeightLogRepository weightLogs, RefreshTokenRepository refreshTokens,
                       PasswordResetTokenRepository resetTokens, PasswordEncoder encoder, JwtService jwt,
                       MessageSender messages, AppProperties props, Clock clock, RefreshTokenCipher refreshTokenCipher) {
        this.users = users;
        this.weightLogs = weightLogs;
        this.refreshTokens = refreshTokens;
        this.resetTokens = resetTokens;
        this.encoder = encoder;
        this.jwt = jwt;
        this.messages = messages;
        this.props = props;
        this.clock = clock;
        this.refreshTokenCipher = refreshTokenCipher;
    }

    public static String normalizePhone(String phone) {
        if (phone == null) return null;
        String normalized = phone.replaceAll("[\\s()-]", "");
        if (normalized.matches("\\d{10}")) return "+57" + normalized;
        if (normalized.matches("57\\d{10}")) return "+" + normalized;
        return normalized;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        return issueTokens(createRegisteredUser(req), true);
    }

    @Transactional
    public UserSummary registerForAdmin(RegisterRequest req) {
        return UserSummary.of(createRegisteredUser(req));
    }

    private User createRegisteredUser(RegisterRequest req) {
        String phone = normalizePhone(req.phone());
        String email = req.email() == null || req.email().isBlank() ? null : req.email().trim().toLowerCase();
        String nickname = req.nickname().trim();

        if (users.existsByNicknameIgnoreCase(nickname)) {
            throw ApiException.conflict("NICKNAME_TAKEN", "Ese apodo ya está en uso");
        }
        if (phoneExists(phone)) {
            throw ApiException.conflict("PHONE_TAKEN", "Ya existe una cuenta con ese teléfono");
        }
        if (email != null && users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("EMAIL_TAKEN", "Ya existe una cuenta con ese correo");
        }

        User u = new User();
        u.setFullName(req.fullName().trim());
        u.setNickname(nickname);
        u.setPhone(phone);
        u.setEmail(email);
        u.setPasswordHash(encoder.encode(req.password()));
        u.setRole(Role.USER);
        u.setWeightKg(req.weightKg());
        u.setHeightCm(req.heightCm());
        u.setBirthYear(req.birthDate().getYear());
        u.setStrengthReferenceSex(req.strengthReferenceSex());
        u.setWhatsappOptIn(req.whatsappOptIn());
        if (req.whatsappOptIn()) {
            u.setWhatsappOptInAt(clock.instant());
        }
        u.setCreatedAt(clock.instant());
        users.save(u);
        u.setMemberCode(memberCode(u.getId()));

        weightLogs.save(new BodyWeightLog(u, req.weightKg(), LocalDate.now(clock)));
        return u;
    }

    public static String memberCode(Long id) {
        return "BG-%04d".formatted(id);
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        User u = findByIdentifier(req.identifier())
                .filter(User::isEnabled)
                .filter(x -> encoder.matches(req.password(), x.getPasswordHash()))
                .orElseThrow(() -> ApiException.unauthorized("BAD_CREDENTIALS", "Teléfono/correo o contraseña incorrectos"));
        return issueTokens(u, req.rememberMe());
    }

    @Transactional(noRollbackFor = ApiException.class)
    public AuthResponse refresh(String rawRefreshToken) {
        Instant now = clock.instant();
        refreshTokens.clearExpiredGraceTokens(now);
        RefreshToken stored = refreshTokens.findByTokenHashForUpdate(Hashing.sha256(rawRefreshToken))
                .orElseThrow(() -> ApiException.unauthorized("INVALID_REFRESH", "Sesión expirada"));
        if (stored.isRevoked()) {
            if (withinGrace(stored, now)) {
                String descendant = activeRefreshTokenFromGraceChain(stored, now);
                if (descendant != null) {
                    return authResponse(stored.getUser(), descendant);
                }
                throw ApiException.conflict("REFRESH_IN_PROGRESS",
                        "La sesión acaba de renovarse en otra pestaña. Vuelve a intentarlo.");
            }
            refreshTokens.revokeAllForFamily(stored.getFamilyId());
            throw ApiException.unauthorized("INVALID_REFRESH", "Sesión expirada");
        }
        if (!isUsable(stored, now)) {
            throw ApiException.unauthorized("INVALID_REFRESH", "Sesión expirada");
        }

        String nextRawToken = Hashing.randomToken();
        stored.setRevoked(true);
        stored.setRevokedAt(now);
        stored.setGraceRefreshTokenCiphertext(refreshTokenCipher.encrypt(nextRawToken));
        stored.setGraceExpiresAt(now.plus(ROTATION_GRACE));
        refreshTokens.save(stored);

        RefreshToken next = rotatedToken(stored, nextRawToken, now);
        refreshTokens.save(next);
        return authResponse(stored.getUser(), nextRawToken);
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        refreshTokens.findByTokenHashForUpdate(Hashing.sha256(rawRefreshToken))
                .ifPresent(token -> refreshTokens.revokeAllForFamily(token.getFamilyId()));
    }

    /** Siempre responde igual exista o no el correo, para no revelar qué cuentas están registradas. */
    @Transactional
    public void forgotPassword(String identifier) {
        if (!messages.emailEnabled()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EMAIL_NOT_CONFIGURED",
                    "La recuperación por correo no está configurada. Contacta al administrador.");
        }
        findByEmailIdentifier(identifier).filter(User::isEnabled).ifPresent(u -> {
            resetTokens.invalidateAllForUser(u.getId());
            String code = Hashing.randomDigits(6);
            PasswordResetToken t = new PasswordResetToken();
            t.setUser(u);
            t.setCodeHash(Hashing.sha256(code));
            t.setExpiresAt(clock.instant().plus(RESET_CODE_TTL));
            t.setCreatedAt(clock.instant());
            resetTokens.save(t);

            String subject = "Recupera tu cuenta de BerserkGym";
            String link = props.frontendUrl() + "/reset-password?id="
                    + URLEncoder.encode(u.getEmail(), StandardCharsets.UTF_8) + "&code=" + code;
            String emailText = "Tu código es " + code + " (válido 15 min). O abre: " + link;
            String logoUrl = props.frontendUrl().replaceAll("/+$", "") + "/logoBerserk.jpeg";
            String emailHtml = PasswordRecoveryEmailTemplate.render(code, link, logoUrl);
            messages.sendEmail(u.getEmail(), subject, emailText, emailHtml);
        });
    }

    @Transactional(noRollbackFor = ApiException.class)
    public void resetPassword(ResetPasswordRequest req) {
        ApiException invalid = ApiException.badRequest("INVALID_CODE", "El código no es válido o ha caducado");
        User u = findByEmailIdentifier(req.identifier()).orElseThrow(() -> invalid);
        PasswordResetToken t = resetTokens.findFirstByUserIdAndUsedFalseOrderByCreatedAtDesc(u.getId())
                .orElseThrow(() -> invalid);
        if (t.getExpiresAt().isBefore(clock.instant()) || t.getAttempts() >= PasswordResetToken.MAX_ATTEMPTS) {
            t.setUsed(true);
            throw invalid;
        }
        if (!t.getCodeHash().equals(Hashing.sha256(req.code()))) {
            t.setAttempts(t.getAttempts() + 1);
            throw invalid;
        }
        t.setUsed(true);
        u.setPasswordHash(encoder.encode(req.newPassword()));
        refreshTokens.revokeAllForUser(u.getId());
    }

    public boolean nicknameAvailable(String nickname) {
        return nickname != null && !nickname.isBlank() && !users.existsByNicknameIgnoreCase(nickname.trim());
    }

    public boolean phoneAvailable(String rawPhone) {
        return rawPhone != null && !rawPhone.isBlank() && !phoneExists(normalizePhone(rawPhone));
    }

    private boolean phoneExists(String phone) {
        return users.existsByPhone(phone)
                || (phone.startsWith("+57") && users.existsByPhone(phone.substring(3)));
    }

    @Transactional
    public void changePassword(Long userId, String current, String next) {
        User u = users.findById(userId).orElseThrow(() -> ApiException.notFound("Usuario"));
        if (!encoder.matches(current, u.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "BAD_PASSWORD", "La contraseña actual no es correcta");
        }
        u.setPasswordHash(encoder.encode(next));
        refreshTokens.revokeAllForUser(userId);
    }

    private Optional<User> findByIdentifier(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return Optional.empty();
        }
        String id = identifier.trim();
        if (id.contains("@")) return users.findByEmailIgnoreCase(id);
        String phone = normalizePhone(id);
        Optional<User> user = users.findByPhone(phone);
        return user.isPresent() || !phone.startsWith("+57") ? user : users.findByPhone(phone.substring(3));
    }

    private Optional<User> findByEmailIdentifier(String identifier) {
        if (identifier == null || identifier.isBlank() || !identifier.contains("@")) {
            return Optional.empty();
        }
        return users.findByEmailIgnoreCase(identifier.trim());
    }

    private AuthResponse issueTokens(User u, boolean rememberMe) {
        Instant now = clock.instant();
        UUID familyId = UUID.randomUUID();
        Instant absoluteExpiresAt = now.plus(rememberMe ? REMEMBER_ABSOLUTE_TTL : SESSION_REFRESH_TTL);
        String raw = Hashing.randomToken();
        RefreshToken rt = new RefreshToken();
        rt.setUser(u);
        rt.setTokenHash(Hashing.sha256(raw));
        rt.setRememberMe(rememberMe);
        rt.setFamilyId(familyId);
        rt.setAbsoluteExpiresAt(absoluteExpiresAt);
        rt.setExpiresAt(min(now.plus(refreshTtl(rememberMe)), absoluteExpiresAt));
        rt.setCreatedAt(now);
        refreshTokens.save(rt);
        return authResponse(u, raw);
    }

    private RefreshToken rotatedToken(RefreshToken parent, String rawToken, Instant now) {
        RefreshToken token = new RefreshToken();
        token.setUser(parent.getUser());
        token.setTokenHash(Hashing.sha256(rawToken));
        token.setRememberMe(parent.isRememberMe());
        token.setFamilyId(parent.getFamilyId());
        token.setAbsoluteExpiresAt(parent.getAbsoluteExpiresAt());
        token.setExpiresAt(min(now.plus(refreshTtl(parent.isRememberMe())), parent.getAbsoluteExpiresAt()));
        token.setCreatedAt(now);
        return token;
    }

    private AuthResponse authResponse(User user, String rawRefreshToken) {
        return new AuthResponse(jwt.accessToken(user), rawRefreshToken, jwt.accessTtlSeconds(), UserSummary.of(user));
    }

    private String activeRefreshTokenFromGraceChain(RefreshToken parent, Instant now) {
        if (!withinGrace(parent, now) || parent.getGraceRefreshTokenCiphertext() == null) {
            return null;
        }

        String nextRaw = refreshTokenCipher.decrypt(parent.getGraceRefreshTokenCiphertext());
        RefreshToken next = refreshTokens.findByTokenHash(Hashing.sha256(nextRaw)).orElse(null);
        if (next == null
                || !next.getFamilyId().equals(parent.getFamilyId())
                || next.isRevoked()
                || !isUsable(next, now)) {
            return null;
        }
        return nextRaw;
    }

    private static boolean withinGrace(RefreshToken token, Instant now) {
        return token.getRevokedAt() != null
                && token.getGraceExpiresAt() != null
                && now.isBefore(token.getGraceExpiresAt())
                && now.isBefore(token.getRevokedAt().plus(ROTATION_GRACE));
    }

    private static boolean isUsable(RefreshToken token, Instant now) {
        return token.getUser().isEnabled()
                && token.getExpiresAt() != null && token.getExpiresAt().isAfter(now)
                && token.getAbsoluteExpiresAt() != null && token.getAbsoluteExpiresAt().isAfter(now);
    }

    private static Duration refreshTtl(boolean rememberMe) {
        return rememberMe ? REMEMBER_REFRESH_TTL : SESSION_REFRESH_TTL;
    }

    private static Instant min(Instant first, Instant second) {
        return first.isBefore(second) ? first : second;
    }
}
