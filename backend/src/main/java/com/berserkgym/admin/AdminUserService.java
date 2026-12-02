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
import com.berserkgym.subscription.SubscriptionService.RenewalPreview;
import com.berserkgym.subscription.SubscriptionService.SubscriptionView;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.user.UserSummary;
import com.berserkgym.workout.WorkoutSessionRepository;
import jakarta.persistence.criteria.Predicate;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** RF-17 / HU-11 / CU-04: directorio de socios, renovación y recordatorios in-app/push/WhatsApp consentido. */
@Service
public class AdminUserService {

    public enum StatusFilter { ALL, ACTIVE, EXPIRING, EXPIRED }
    public enum DirectoryScope { MEMBERS, PERSONAL }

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

    public record AdminUserRow(UserSummary user, String phone, String email, String planName, BigDecimal fee,
                               MembershipTerm term,
                               LocalDate expiresAt, Long daysLeft, SubscriptionStatus status, boolean enabled,
                               boolean whatsappOptIn) {}

    public record StatusCounts(long all, long active, long expiring, long expired, int thresholdDays) {}

    public record PaymentDto(Long id, BigDecimal amount, MembershipTerm term, PaymentMethod method, String reference, LocalDate previousExpiry,
                             LocalDate periodStart, LocalDate periodEnd, String registeredBy, Instant paidAt) {
        static PaymentDto of(Payment p) {
            return p == null ? null : new PaymentDto(p.getId(), p.getAmount(), p.getTerm(), p.getMethod(), p.getReference(),
                    p.getPreviousExpiry(), p.getPeriodStart(), p.getPeriodEnd(),
                    p.getRegisteredBy() == null ? null : p.getRegisteredBy().getFullName(), p.getPaidAt());
        }
    }

    public record AdminUserDetail(UserSummary user, String phone, String email, Instant memberSince, boolean enabled,
                                  Double weightKg, Integer heightCm, SubscriptionView subscription, PaymentDto lastPayment,
                                  Instant lastAccessAt, List<AccessVisit> accessHistory, String coach, String trainingPlan, boolean pushEnabled,
                                  Instant lastReminderAt, long totalWorkouts, int currentStreak, String reminderPreview,
                                  boolean canSendReminder, String reminderDisabledReason) {}

    public record AccessVisit(Long id, Instant visitedAt, AccessLog.Method method, String checkpoint) {}

    public record RenewRequest(@NotNull MembershipTerm term, PaymentMethod method) {}

    public record CustomPlanRequest(@NotBlank @Size(max = 80) String name,
                                   @NotNull @DecimalMin("0") @Digits(integer = 12, fraction = 0) BigDecimal price,
                                   @NotNull @Min(1) @Max(3650) Integer durationDays,
                                   PaymentMethod method) {}

    public record RenewalResult(UserSummary user, SubscriptionView subscription, PaymentDto payment) {}

    @Transactional(readOnly = true)
    public RenewalPreview previewRenewal(Long userId, RenewRequest req) {
        User user = findAthlete(userId);
        MembershipTerm term = req == null ? MembershipTerm.MONTH : req.term();
        return subscriptions.previewRenewal(user, term);
    }

    @Transactional(readOnly = true)
    public RenewalPreview previewCustomPlan(Long userId, CustomPlanRequest req) {
        User user = findAthlete(userId);
        return subscriptions.previewCustom(user, req.name(), req.price(), req.durationDays());
    }

    public record AdminUserUpdate(@Size(max = 80) String planName, @DecimalMin("0") BigDecimal monthlyFee, Boolean enabled) {}

    public record BulkReminderRequest(List<Long> userIds, StatusFilter status) {}

    public record BulkReminderResult(int sent) {}

    public record RoleUpdateResult(UserSummary user) {}

    @Transactional(readOnly = true)
    public PageResponse<AdminUserRow> list(StatusFilter status, String q, int page, int size, DirectoryScope scope) {
        var sort = Sort.by(Sort.Order.asc("planExpiresAt").nullsFirst(), Sort.Order.asc("fullName"));
        var pageable = PageRequest.of(page, Math.min(size, 100), sort);
        var result = users.findAll(spec(status, q, scope), pageable);
        return PageResponse.of(result, this::row);
    }

    @Transactional(readOnly = true)
    public StatusCounts counts() {
        return new StatusCounts(users.count(spec(StatusFilter.ALL, null, DirectoryScope.MEMBERS)),
                users.count(spec(StatusFilter.ACTIVE, null, DirectoryScope.MEMBERS)),
                users.count(spec(StatusFilter.EXPIRING, null, DirectoryScope.MEMBERS)),
                users.count(spec(StatusFilter.EXPIRED, null, DirectoryScope.MEMBERS)),
                subscriptions.threshold());
    }

    @Transactional(readOnly = true)
    public AdminUserDetail detail(Long id) {
        User u = findAccount(id);
        TrainingPlan plan = plans.findFirstByAthleteIdAndActiveTrueOrderByStartDateDesc(id).orElse(null);
        SubscriptionView sub = subscriptions.view(u);
        String reminderDisabledReason = subscriptions.reminderDisabledReason(u);
        List<AccessVisit> accessHistory = accessLogs.findTop10ByUserIdAndGrantedTrueOrderByScannedAtDesc(id).stream()
                .map(access -> new AccessVisit(access.getId(), access.getScannedAt(), access.getMethod(), access.getCheckpoint()))
                .toList();
        Instant lastAccessAt = accessHistory.isEmpty() ? null : accessHistory.get(0).visitedAt();
        return new AdminUserDetail(UserSummary.of(u), u.getPhone(), u.getEmail(), u.getCreatedAt(), u.isEnabled(),
                u.getWeightKg(), u.getHeightCm(), sub,
                PaymentDto.of(payments.findFirstByUserIdOrderByPaidAtDesc(id).orElse(null)),
                lastAccessAt, accessHistory, plan == null ? null : plan.getCoach().getFullName(), plan == null ? null : plan.getName(),
                notifications.hasPushEnabled(id), u.getLastReminderAt(), sessions.countByUserId(id),
                streaks.view(id).current(), reminderPreview(u, sub),
                reminderDisabledReason == null, reminderDisabledReason);
    }

    /** CU-04 paso 3-4: "Marcar Plan Renovado". */
    @Transactional
    public RenewalResult renew(Long adminId, Long userId, RenewRequest req) {
        User u = findAthlete(userId);
        User admin = users.findById(adminId).orElseThrow();
        MembershipTerm term = req == null ? MembershipTerm.MONTH : req.term();
        Payment p = subscriptions.renew(u, term, req == null ? null : req.method(), admin);
        return new RenewalResult(UserSummary.of(u), subscriptions.view(u), PaymentDto.of(p));
    }

    @Transactional
    public RenewalResult assignCustomPlan(Long adminId, Long userId, CustomPlanRequest req) {
        User user = findAthlete(userId);
        User admin = users.findById(adminId).orElseThrow();
        Payment payment = subscriptions.renewCustom(user, req.name(), req.price(), req.durationDays(), req.method(), admin);
        return new RenewalResult(UserSummary.of(user), subscriptions.view(user), PaymentDto.of(payment));
    }

    @Transactional
    public void remind(Long userId) {
        User user = findAthlete(userId);
        String disabledReason = subscriptions.reminderDisabledReason(user);
        if (disabledReason != null) {
            throw ApiException.badRequest("REMINDER_NOT_DUE", disabledReason);
        }
        if (!subscriptions.sendReminder(user)) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "PUSH_NOT_DELIVERED",
                    "No se pudo entregar el recordatorio push. Verifica la configuración y las suscripciones del socio.");
        }
    }

    /** CU-04 paso 2: recordatorio a varios usuarios (seleccionados o todos los "Por vencer"). */
    @Transactional
    public BulkReminderResult remindBulk(BulkReminderRequest req) {
        List<User> targets = req.userIds() != null && !req.userIds().isEmpty()
                ? users.findAllById(req.userIds())
                : users.findAll(spec(req.status() == null ? StatusFilter.EXPIRING : req.status(), null, DirectoryScope.MEMBERS));
        List<User> recipients = targets.stream().filter(AdminUserService::isAthlete).toList();
        int sent = (int) recipients.stream().filter(subscriptions::sendReminder).count();
        return new BulkReminderResult(sent);
    }

    @Transactional
    public AdminUserDetail update(Long userId, AdminUserUpdate req) {
        User u = findAccount(userId);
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
        if (role != Role.USER && role != Role.TRAINER && role != Role.RECEPTION) {
            throw ApiException.badRequest("INVALID_ROLE", "No se puede asignar ese rol desde Socios");
        }
        User user = findAccount(userId);
        if (role == Role.RECEPTION) {
            user.setAthleteAccess(false);
        } else {
            user.setAthleteAccess(true);
        }
        user.setRole(role);
        refreshTokens.revokeAllForUser(user.getId());
        return new RoleUpdateResult(UserSummary.of(user));
    }

    @Transactional
    public RoleUpdateResult updateAthleteAccess(Long userId, boolean enabled) {
        User user = findAccount(userId);
        if (user.getRole() != Role.RECEPTION) {
            throw ApiException.badRequest("INVALID_ROLE", "El acceso de atleta solo se configura para Recepción");
        }
        user.setAthleteAccess(enabled);
        refreshTokens.revokeAllForUser(user.getId());
        return new RoleUpdateResult(UserSummary.of(user));
    }

    private User findAccount(Long id) {
        return users.findById(id).filter(user -> isAthlete(user) || user.getRole() == Role.RECEPTION)
                .orElseThrow(() -> ApiException.notFound("Usuario"));
    }

    private User findAthlete(Long id) {
        return users.findById(id).filter(AdminUserService::isAthlete)
                .orElseThrow(() -> ApiException.notFound("Socio"));
    }

    private static boolean isAthlete(User user) {
        return user.hasAthleteAccess();
    }

    private AdminUserRow row(User u) {
        LocalDate today = LocalDate.now(clock);
        Long daysLeft = u.getPlanExpiresAt() == null ? null : ChronoUnit.DAYS.between(today, u.getPlanExpiresAt());
        return new AdminUserRow(UserSummary.of(u), u.getPhone(), u.getEmail(), u.getPlanName(), u.getMonthlyFee(),
                u.getMembershipTerm(), u.getPlanExpiresAt(), daysLeft, subscriptions.status(u), u.isEnabled(),
                u.isWhatsappOptIn());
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

    private Specification<User> spec(StatusFilter status, String q, DirectoryScope scope) {
        LocalDate today = LocalDate.now(clock);
        LocalDate limit = today.plusDays(subscriptions.threshold());
        return (root, query, cb) -> {
            List<Predicate> ps = new ArrayList<>();
            if (scope == DirectoryScope.PERSONAL) {
                ps.add(cb.equal(root.get("role"), Role.RECEPTION));
            } else {
                ps.add(cb.or(root.get("role").in(Role.USER, Role.TRAINER),
                        cb.and(cb.equal(root.get("role"), Role.RECEPTION), cb.isTrue(root.get("athleteAccess")))));
            }
            var exp = root.<LocalDate>get("planExpiresAt");
            if (scope != DirectoryScope.PERSONAL) {
                switch (status == null ? StatusFilter.ALL : status) {
                    case ACTIVE -> ps.add(cb.greaterThan(exp, limit));
                    case EXPIRING -> ps.add(cb.between(exp, today, limit));
                    case EXPIRED -> ps.add(cb.or(cb.isNull(exp), cb.lessThan(exp, today)));
                    case ALL -> { }
                }
            }
            if (q != null && !q.isBlank()) {
                String normalizedQuery = normalizeSearch(q);
                String like = "%" + normalizedQuery + "%";
                String phoneLike = "%" + q.replaceAll("[\\s()-]", "") + "%";
                var fullName = cb.lower(cb.function("unaccent_immutable", String.class, root.get("fullName")));
                var nickname = cb.lower(cb.function("unaccent_immutable", String.class, root.get("nickname")));
                var memberCode = cb.lower(cb.function("unaccent_immutable", String.class, root.get("memberCode")));
                List<Predicate> or = new ArrayList<>(List.of(
                        cb.like(fullName, like),
                        cb.like(nickname, like),
                        cb.like(root.get("phone"), phoneLike),
                        cb.like(memberCode, like)));
                ps.add(cb.or(or.toArray(Predicate[]::new)));
            }
            return cb.and(ps.toArray(Predicate[]::new));
        };
    }

    private static String normalizeSearch(String query) {
        return Normalizer.normalize(query.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT);
    }
}
