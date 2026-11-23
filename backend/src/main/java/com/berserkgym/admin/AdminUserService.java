package com.berserkgym.admin;

import com.berserkgym.auth.RefreshTokenRepository;

import com.berserkgym.access.AccessLog;
import com.berserkgym.access.AccessLogRepository;
import com.berserkgym.common.ApiException;
import com.berserkgym.common.PageResponse;
import com.berserkgym.gamification.StreakService;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.routine.TrainingPlan;
import com.berserkgym.routine.TrainingPlanRepository;
import com.berserkgym.subscription.*;
import com.berserkgym.subscription.SubscriptionService.SubscriptionView;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.user.UserSummary;
import com.berserkgym.workout.WorkoutSessionRepository;
import jakarta.persistence.criteria.Predicate;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** RF-17 / HU-11 / CU-04: directorio de socios, renovación de planes y recordatorios push. */
@Service
public class AdminUserService {

    public enum StatusFilter { ALL, ACTIVE, EXPIRING, EXPIRED }

    private final UserRepository users;
    private final SubscriptionService subscriptions;
    private final PaymentRepository payments;
    private final AccessLogRepository accessLogs;
    private final TrainingPlanRepository plans;
    private final WorkoutSessionRepository sessions;
    private final StreakService streaks;
    private final NotificationService notifications;
    private final RefreshTokenRepository refreshTokens;
    private final Clock clock;

    public AdminUserService(UserRepository users, SubscriptionService subscriptions, PaymentRepository payments,
                            AccessLogRepository accessLogs, TrainingPlanRepository plans, WorkoutSessionRepository sessions,
                            StreakService streaks, NotificationService notifications,
                            RefreshTokenRepository refreshTokens, Clock clock) {
        this.users = users;
        this.subscriptions = subscriptions;
        this.payments = payments;
        this.accessLogs = accessLogs;
        this.plans = plans;
        this.sessions = sessions;
        this.streaks = streaks;
        this.notifications = notifications;
        this.refreshTokens = refreshTokens;
        this.clock = clock;
    }

    public record AdminUserRow(UserSummary user, String phone, String email, String planName, BigDecimal monthlyFee,
                               LocalDate expiresAt, Long daysLeft, SubscriptionStatus status, boolean enabled) {}

    public record StatusCounts(long all, long active, long expiring, long expired, int thresholdDays) {}

    public record PaymentDto(Long id, BigDecimal amount, PaymentMethod method, String reference, LocalDate previousExpiry,
                             LocalDate periodStart, LocalDate periodEnd, String registeredBy, Instant paidAt) {
        static PaymentDto of(Payment p) {
            return p == null ? null : new PaymentDto(p.getId(), p.getAmount(), p.getMethod(), p.getReference(),
                    p.getPreviousExpiry(), p.getPeriodStart(), p.getPeriodEnd(),
                    p.getRegisteredBy() == null ? null : p.getRegisteredBy().getFullName(), p.getPaidAt());
        }
    }

    public record AdminUserDetail(UserSummary user, String phone, String email, Instant memberSince, boolean enabled,
                                  Double weightKg, Integer heightCm, SubscriptionView subscription, PaymentDto lastPayment,
                                  Instant lastAccessAt, String coach, String trainingPlan, boolean pushEnabled,
                                  Instant lastReminderAt, long totalWorkouts, int currentStreak, String reminderPreview) {}

    public record RenewRequest(@NotNull MembershipTerm term, PaymentMethod method) {}

    public record RenewalResult(UserSummary user, SubscriptionView subscription, PaymentDto payment) {}

    public record AdminUserUpdate(@Size(max = 80) String planName, @DecimalMin("0") BigDecimal monthlyFee, Boolean enabled) {}

    public record BulkReminderRequest(List<Long> userIds, StatusFilter status) {}

    public record BulkReminderResult(int sent) {}

    public record RoleUpdateResult(UserSummary user) {}

    @Transactional(readOnly = true)
    public PageResponse<AdminUserRow> list(StatusFilter status, String q, int page, int size) {
        var spec = spec(status, q);
        var result = users.findAll(spec, PageRequest.of(page, Math.min(size, 100),
                Sort.by(Sort.Order.asc("planExpiresAt").nullsFirst(), Sort.Order.asc("fullName"))));
        return PageResponse.of(result, this::row);
    }

    @Transactional(readOnly = true)
    public StatusCounts counts() {
        return new StatusCounts(users.count(spec(StatusFilter.ALL, null)), users.count(spec(StatusFilter.ACTIVE, null)),
                users.count(spec(StatusFilter.EXPIRING, null)), users.count(spec(StatusFilter.EXPIRED, null)),
                subscriptions.threshold());
    }

    @Transactional(readOnly = true)
    public AdminUserDetail detail(Long id) {
        User u = find(id);
        TrainingPlan plan = plans.findFirstByAthleteIdAndActiveTrueOrderByStartDateDesc(id).orElse(null);
        SubscriptionView sub = subscriptions.view(u);
        return new AdminUserDetail(UserSummary.of(u), u.getPhone(), u.getEmail(), u.getCreatedAt(), u.isEnabled(),
                u.getWeightKg(), u.getHeightCm(), sub,
                PaymentDto.of(payments.findFirstByUserIdOrderByPaidAtDesc(id).orElse(null)),
                accessLogs.findFirstByUserIdAndGrantedTrueOrderByScannedAtDesc(id).map(AccessLog::getScannedAt).orElse(null),
                plan == null ? null : plan.getCoach().getFullName(), plan == null ? null : plan.getName(),
                notifications.hasPushEnabled(id), u.getLastReminderAt(), sessions.countByUserId(id),
                streaks.view(id).current(), reminderPreview(u, sub));
    }

    /** CU-04 paso 3-4: "Marcar Plan Renovado". */
    @Transactional
    public RenewalResult renew(Long adminId, Long userId, RenewRequest req) {
        User u = find(userId);
        User admin = users.findById(adminId).orElseThrow();
        MembershipTerm term = req == null ? MembershipTerm.MONTH : req.term();
        Payment p = subscriptions.renew(u, term, req == null ? null : req.method(), admin);
        return new RenewalResult(UserSummary.of(u), subscriptions.view(u), PaymentDto.of(p));
    }

    @Transactional
    public void remind(Long userId) {
        subscriptions.sendReminder(find(userId));
    }

    /** CU-04 paso 2: recordatorio a varios usuarios (seleccionados o todos los "Por vencer"). */
    @Transactional
    public BulkReminderResult remindBulk(BulkReminderRequest req) {
        List<User> targets = req.userIds() != null && !req.userIds().isEmpty()
                ? users.findAllById(req.userIds())
                : users.findAll(spec(req.status() == null ? StatusFilter.EXPIRING : req.status(), null));
        List<User> recipients = targets.stream().filter(AdminUserService::isAthlete).toList();
        recipients.forEach(subscriptions::sendReminder);
        return new BulkReminderResult(recipients.size());
    }

    @Transactional
    public AdminUserDetail update(Long userId, AdminUserUpdate req) {
        User u = find(userId);
        if (req.planName() != null) u.setPlanName(req.planName());
        if (req.monthlyFee() != null) u.setMonthlyFee(req.monthlyFee());
        if (req.enabled() != null) {
            u.setEnabled(req.enabled());
            if (!req.enabled()) {
                refreshTokens.revokeAllForUser(u.getId()); // cierra sus sesiones al caducar el access token
            }
        }
        return detail(userId);
    }

    @Transactional
    public RoleUpdateResult updateRole(Long userId, Role role) {
        if (role != Role.USER && role != Role.TRAINER) {
            throw ApiException.badRequest("INVALID_ROLE", "Solo se puede asignar o quitar el rol de entrenador");
        }
        User user = find(userId);
        user.setRole(role);
        return new RoleUpdateResult(UserSummary.of(user));
    }

    private User find(Long id) {
        return users.findById(id).filter(AdminUserService::isAthlete).orElseThrow(() -> ApiException.notFound("Usuario"));
    }

    private static boolean isAthlete(User user) {
        return user.getRole() == Role.USER || user.getRole() == Role.TRAINER;
    }

    private AdminUserRow row(User u) {
        LocalDate today = LocalDate.now(clock);
        Long daysLeft = u.getPlanExpiresAt() == null ? null : ChronoUnit.DAYS.between(today, u.getPlanExpiresAt());
        return new AdminUserRow(UserSummary.of(u), u.getPhone(), u.getEmail(), u.getPlanName(), u.getMonthlyFee(),
                u.getPlanExpiresAt(), daysLeft, subscriptions.status(u), u.isEnabled());
    }

    private String reminderPreview(User u, SubscriptionView sub) {
        if (sub.expiresAt() == null) {
            return u.getNickname() + ", activa tu plan en recepción y empieza a sumar.";
        }
        String date = sub.expiresAt().getDayOfMonth() + " de "
                + sub.expiresAt().getMonth().getDisplayName(java.time.format.TextStyle.FULL, Locale.forLanguageTag("es"));
        return sub.status() == SubscriptionStatus.EXPIRED
                ? u.getNickname() + ", tu plan venció el " + date + ". Renueva en recepción y vuelve a entrenar."
                : u.getNickname() + ", tu plan vence el " + date + ". Renueva en recepción y sigue superándote.";
    }

    private Specification<User> spec(StatusFilter status, String q) {
        LocalDate today = LocalDate.now(clock);
        LocalDate limit = today.plusDays(subscriptions.threshold());
        return (root, query, cb) -> {
            List<Predicate> ps = new ArrayList<>();
            ps.add(root.get("role").in(Role.USER, Role.TRAINER));
            var exp = root.<LocalDate>get("planExpiresAt");
            switch (status == null ? StatusFilter.ALL : status) {
                case ACTIVE -> ps.add(cb.greaterThan(exp, limit));
                case EXPIRING -> ps.add(cb.between(exp, today, limit));
                case EXPIRED -> ps.add(cb.or(cb.isNull(exp), cb.lessThan(exp, today)));
                case ALL -> { }
            }
            if (q != null && !q.isBlank()) {
                String like = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
                List<Predicate> or = new ArrayList<>(List.of(
                        cb.like(cb.lower(root.get("fullName")), like),
                        cb.like(cb.lower(root.get("nickname")), like),
                        cb.like(root.get("phone"), "%" + q.replaceAll("[\\s()-]", "") + "%"),
                        cb.like(cb.lower(root.get("memberCode")), like)));
                ps.add(cb.or(or.toArray(Predicate[]::new)));
            }
            return cb.and(ps.toArray(Predicate[]::new));
        };
    }
}
