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
import org.springframework.context.ApplicationEventPublisher;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Duration RESET_CODE_TTL = Duration.ofMinutes(15);

    private final UserRepository users;
    private final BodyWeightLogRepository weightLogs;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordResetTokenRepository resetTokens;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final MessageSender messages;
    private final AppProperties props;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    public AuthService(UserRepository users, BodyWeightLogRepository weightLogs, RefreshTokenRepository refreshTokens,
                       PasswordResetTokenRepository resetTokens, PasswordEncoder encoder, JwtService jwt,
                       MessageSender messages, AppProperties props, Clock clock, ApplicationEventPublisher events) {
        this.users = users;
        this.weightLogs = weightLogs;
        this.refreshTokens = refreshTokens;
        this.resetTokens = resetTokens;
        this.encoder = encoder;
        this.jwt = jwt;
        this.messages = messages;
        this.props = props;
        this.clock = clock;
        this.events = events;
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
        return issueTokens(u);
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
        return issueTokens(u);
    }

    @Transactional
    public AuthResponse refresh(String rawRefreshToken) {
        RefreshToken stored = refreshTokens.findByTokenHash(Hashing.sha256(rawRefreshToken))
                .orElseThrow(() -> ApiException.unauthorized("INVALID_REFRESH", "Sesión expirada"));
        if (stored.isRevoked()) {
            // Reutilización de un token ya rotado: posible robo -> se cierran todas las sesiones.
            refreshTokens.revokeAllForUser(stored.getUser().getId());
            throw ApiException.unauthorized("INVALID_REFRESH", "Sesión expirada");
        }
        if (stored.getExpiresAt().isBefore(clock.instant()) || !stored.getUser().isEnabled()) {
            throw ApiException.unauthorized("INVALID_REFRESH", "Sesión expirada");
        }
        stored.setRevoked(true);
        return issueTokens(stored.getUser());
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        refreshTokens.findByTokenHash(Hashing.sha256(rawRefreshToken)).ifPresent(t -> t.setRevoked(true));
    }

    /** Siempre responde igual exista o no la cuenta, para no revelar qué teléfonos/correos están registrados. */
    @Transactional
    public void forgotPassword(String identifier) {
        findByIdentifier(identifier).filter(User::isEnabled).ifPresent(u -> {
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
                    + URLEncoder.encode(identifier.trim(), StandardCharsets.UTF_8) + "&code=" + code;
            String emailText = "Tu código es " + code + " (válido 15 min). O abre: " + link;
            String whatsappText = "BerserkGym: tu código de recuperación es " + code + " (válido 15 min).";

            if (identifier.contains("@")) {
                messages.sendEmail(u.getEmail(), subject, emailText);
            } else if (messages.smsEnabled()) {
                messages.sendSms(u.getPhone(), whatsappText);
            } else if (u.isWhatsappOptIn() && messages.whatsappEnabled()) {
                events.publishEvent(new PasswordResetWhatsAppRequested(u.getPhone(), whatsappText,
                        u.getEmail(), subject, emailText));
            } else if (messages.emailEnabled() && u.getEmail() != null) {
                messages.sendEmail(u.getEmail(), subject, emailText);
            } else {
                messages.sendSms(u.getPhone(), whatsappText);
            }
        });
    }

    @Transactional(noRollbackFor = ApiException.class)
    public void resetPassword(ResetPasswordRequest req) {
        ApiException invalid = ApiException.badRequest("INVALID_CODE", "El código no es válido o ha caducado");
        User u = findByIdentifier(req.identifier()).orElseThrow(() -> invalid);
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

    private AuthResponse issueTokens(User u) {
        String raw = Hashing.randomToken();
        RefreshToken rt = new RefreshToken();
        rt.setUser(u);
        rt.setTokenHash(Hashing.sha256(raw));
        rt.setExpiresAt(clock.instant().plus(props.jwt().refreshTtl()));
        rt.setCreatedAt(clock.instant());
        refreshTokens.save(rt);
        return new AuthResponse(jwt.accessToken(u), raw, jwt.accessTtlSeconds(), UserSummary.of(u));
    }
}
