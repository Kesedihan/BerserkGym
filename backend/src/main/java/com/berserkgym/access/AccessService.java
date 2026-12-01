package com.berserkgym.access;

import com.berserkgym.challenge.ChallengeService;
import com.berserkgym.common.ApiException;
import com.berserkgym.gamification.ActivityDay;
import com.berserkgym.gamification.StreakService;
import com.berserkgym.gamification.StreakService.StreakView;
import com.berserkgym.security.JwtService;
import com.berserkgym.subscription.SubscriptionService;
import com.berserkgym.subscription.SubscriptionService.SubscriptionView;
import com.berserkgym.subscription.SubscriptionStatus;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.user.UserSummary;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** CU-01: pase QR rotativo del atleta y validación en recepción. */
@Service
public class AccessService {

    public static final String DEFAULT_CHECKPOINT = "Recepción · Puesto 01";

    private final JwtService jwt;
    private final UserRepository users;
    private final AccessLogRepository logs;
    private final GymAccessSettingsRepository accessSettings;
    private final SubscriptionService subscriptions;
    private final StreakService streaks;
    private final ChallengeService challenges;
    private final Clock clock;

    public AccessService(JwtService jwt, UserRepository users, AccessLogRepository logs,
                         GymAccessSettingsRepository accessSettings, SubscriptionService subscriptions,
                         StreakService streaks, ChallengeService challenges, Clock clock) {
        this.jwt = jwt;
        this.users = users;
        this.logs = logs;
        this.accessSettings = accessSettings;
        this.subscriptions = subscriptions;
        this.streaks = streaks;
        this.challenges = challenges;
        this.clock = clock;
    }

    public record QrPass(String token, Instant expiresAt, long refreshInSeconds, UserSummary user, SubscriptionView subscription) {}

    public record AccessResult(boolean granted, String reason, String message, UserSummary user, SubscriptionView subscription,
                               Instant scannedAt, String checkpoint, String validatedBy, AccessLog.Method method,
                               Long accessLogId, StreakView streak) {}

    public record AccessLogDto(Long id, UserSummary user, Instant scannedAt, boolean granted, AccessLog.Reason reason,
                               AccessLog.Method method, String checkpoint, String validatedBy) {}

    public record RecentAccesses(long todayCount, List<AccessLogDto> items) {}

    /** RF-05: el QR contiene un JWT firmado de corta duración; la app lo renueva antes de que caduque. */
    @Transactional(readOnly = true)
    public QrPass myPass(Long userId) {
        User u = users.findById(userId).orElseThrow(() -> ApiException.notFound("Usuario"));
        var token = jwt.qrToken(userId);
        long refreshIn = Math.max(30, (token.expiresAt().getEpochSecond() - clock.instant().getEpochSecond()) - 30);
        return new QrPass(token.token(), token.expiresAt(), refreshIn, UserSummary.of(u), subscriptions.view(u));
    }

    @Transactional
    public AccessResult validateQr(Long adminId, String token, String checkpoint) {
        Long userId = jwt.parseQr(token).orElse(null);
        if (userId == null) {
            return new AccessResult(false, "INVALID_QR", "Pase no válido o caducado. Pide al atleta que lo actualice.",
                    null, null, clock.instant(), checkpoint(checkpoint), null, AccessLog.Method.QR, null, null);
        }
        return register(adminId, userId, checkpoint, AccessLog.Method.QR);
    }

    /** "¿No tiene su QR?": validación manual buscando al usuario por nombre, teléfono o ID. */
    @Transactional
    public AccessResult validateManual(Long adminId, Long userId, String checkpoint) {
        return register(adminId, userId, checkpoint, AccessLog.Method.MANUAL);
    }

    @Transactional
    public AccessResult checkInVenue(Long userId, String token, String checkpoint) {
        GymAccessSettings settings = accessSettings.findLockedById(GymAccessSettings.DEFAULT_VENUE_ID)
                .orElseThrow(() -> new IllegalStateException("No hay configuración de acceso para la sede"));
        if (settings.getAccessMode() != AccessMode.STATIC_VENUE) {
            throw ApiException.conflict("ACCESS_MODE_MISMATCH", "El gimnasio no tiene activo el QR de sede");
        }
        JwtService.VenueQrClaims claims = jwt.parseVenueQr(token).orElse(null);
        if (claims == null || claims.venueId() != settings.getId()
                || claims.version() != settings.getStaticQrVersion()) {
            return invalidVenueQr(checkpoint);
        }

        User user = users.findById(userId).orElseThrow(() -> ApiException.notFound("Usuario"));
        Instant now = clock.instant();
        AccessLog previous = logs.findFirstByUserIdAndMethodAndGrantedTrueAndScannedAtGreaterThanEqualOrderByScannedAtDesc(
                userId, AccessLog.Method.SELF_QR, now.minus(Duration.ofMinutes(3))).orElse(null);
        if (previous != null) {
            SubscriptionView subscription = subscriptions.view(user);
            return new AccessResult(true, previous.getReason().name(),
                    "Ingreso ya registrado hace menos de 3 minutos.", UserSummary.of(user), subscription,
                    previous.getScannedAt(), previous.getCheckpoint(), null, AccessLog.Method.SELF_QR,
                    previous.getId(), null);
        }
        return register(null, userId, checkpoint, AccessLog.Method.SELF_QR);
    }

    private AccessResult invalidVenueQr(String checkpoint) {
        return new AccessResult(false, "INVALID_QR", "El código de sede no es válido o fue regenerado.",
                null, null, clock.instant(), checkpoint(checkpoint), null, AccessLog.Method.SELF_QR, null, null);
    }

    private AccessResult register(Long adminId, Long userId, String checkpoint, AccessLog.Method method) {
        User u = users.findById(userId).orElseThrow(() -> ApiException.notFound("Usuario"));
        User admin = adminId == null ? null : users.findById(adminId).orElseThrow();
        SubscriptionView sub = subscriptions.view(u);
        boolean granted = u.isEnabled() && sub.status().allowsAccess();
        AccessLog.Reason reason = !u.isEnabled() ? AccessLog.Reason.DISABLED
                : switch (sub.status()) {
                    case ACTIVE -> AccessLog.Reason.ACTIVE;
                    case EXPIRING -> AccessLog.Reason.EXPIRING;
                    case EXPIRED -> AccessLog.Reason.EXPIRED;
                };

        AccessLog log = new AccessLog();
        log.setUser(u);
        log.setScannedAt(clock.instant());
        log.setGranted(granted);
        log.setReason(reason);
        log.setMethod(method);
        log.setCheckpoint(checkpoint(checkpoint));
        log.setValidatedBy(admin);
        logs.save(log);

        StreakView streak = null;
        if (granted) {
            // La asistencia alimenta la racha del atleta y el mapa de afluencia (CU-01 paso 5).
            LocalDate today = LocalDate.now(clock);
            streak = streaks.recordActivity(u, today, ActivityDay.Source.ACCESS);
            challenges.onAttendance(u, today, streak.current());
        }
        String message = !u.isEnabled() ? "Cuenta desactivada"
                : sub.status() == SubscriptionStatus.EXPIRED ? "Suscripción vencida"
                : "Acceso permitido · Plan vigente";
        return new AccessResult(granted, reason.name(), message, UserSummary.of(u), sub, log.getScannedAt(),
                log.getCheckpoint(), admin == null ? null : admin.getFullName(), method, log.getId(), streak);
    }

    @Transactional(readOnly = true)
    public RecentAccesses recent(int limit) {
        Instant startOfDay = LocalDate.now(clock).atStartOfDay(clock.getZone()).toInstant();
        List<AccessLogDto> items = logs.findRecent(PageRequest.of(0, Math.min(limit, 100))).stream()
                .map(a -> new AccessLogDto(a.getId(), UserSummary.of(a.getUser()), a.getScannedAt(), a.isGranted(),
                        a.getReason(), a.getMethod(), a.getCheckpoint(),
                        a.getValidatedBy() == null ? null : a.getValidatedBy().getFullName()))
                .toList();
        return new RecentAccesses(logs.countByGrantedTrueAndScannedAtGreaterThanEqual(startOfDay), items);
    }

    private static String checkpoint(String cp) {
        return cp == null || cp.isBlank() ? DEFAULT_CHECKPOINT : cp.trim();
    }
}
