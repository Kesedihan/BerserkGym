package com.berserkgym.user;

import com.berserkgym.auth.AuthDtos;
import com.berserkgym.auth.AuthService;
import com.berserkgym.common.ApiException;
import com.berserkgym.common.ImageDataUrls;
import com.berserkgym.gamification.StreakService;
import com.berserkgym.gamification.StreakService.StreakView;
import com.berserkgym.gamification.XpService.LevelInfo;
import com.berserkgym.notification.NotificationRepository;
import com.berserkgym.routine.RoutineDtos.RoutineSummary;
import com.berserkgym.routine.RoutineService;
import com.berserkgym.security.AuthUser;
import com.berserkgym.social.FriendshipRepository;
import com.berserkgym.subscription.SubscriptionService;
import com.berserkgym.subscription.SubscriptionService.SubscriptionView;
import com.berserkgym.workout.WorkoutSessionRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** Endpoints del atleta autenticado: Inicio (RF-04/06), Perfil (RF-13) y datos de cuenta. */
@RestController
@RequestMapping("/api/me")
public class MeController {

    private final UserRepository users;
    private final BodyWeightLogRepository weights;
    private final SubscriptionService subscriptions;
    private final RoutineService routines;
    private final StreakService streaks;
    private final WorkoutSessionRepository sessions;
    private final FriendshipRepository friendships;
    private final NotificationRepository notifications;
    private final AuthService auth;
    private final Clock clock;

    public MeController(UserRepository users, BodyWeightLogRepository weights, SubscriptionService subscriptions,
                        RoutineService routines, StreakService streaks, WorkoutSessionRepository sessions,
                        FriendshipRepository friendships, NotificationRepository notifications, AuthService auth, Clock clock) {
        this.users = users;
        this.weights = weights;
        this.subscriptions = subscriptions;
        this.routines = routines;
        this.streaks = streaks;
        this.sessions = sessions;
        this.friendships = friendships;
        this.notifications = notifications;
        this.auth = auth;
        this.clock = clock;
    }

    public record MeDto(UserSummary user, String phone, String email, Double weightKg, Integer heightCm, Instant memberSince,
                        Integer birthYear, StrengthReferenceSex strengthReferenceSex,
                        LevelInfo level, SubscriptionView subscription, boolean whatsappOptIn, Instant whatsappOptInAt) {}

    public record UpdateMeRequest(@Size(max = 120) String fullName,
                                  @Size(min = 3, max = 40) @Pattern(regexp = "^[\\p{L}\\p{N} ._-]+$") String nickname,
                                  @Email @Size(max = 160) String email, @Min(100) @Max(250) Integer heightCm,
                                  @Size(max = ImageDataUrls.MAX_AVATAR_DATA_URL_CHARS) String avatarUrl,
                                  @Valid StrengthReferenceUpdate strengthReference) {}

    public record StrengthReferenceUpdate(@Min(1900) @Max(2100) Integer birthYear, StrengthReferenceSex sex) {}

    public record WhatsappConsentRequest(@NotNull Boolean enabled) {}

    public record ChangePasswordRequest(@NotBlank String currentPassword,
                                        @NotBlank @Pattern(regexp = AuthDtos.PASSWORD_REGEX, message = AuthDtos.PASSWORD_MSG) String newPassword) {}

    public record DayStatus(LocalDate date, boolean active, boolean today, boolean future) {}

    public record HomeView(UserSummary user, LocalDate today, SubscriptionView subscription, List<RoutineSummary> featured,
                           StreakView streak, List<DayStatus> week, LevelInfo level, long unreadNotifications,
                           String motivationalMessage) {}

    public record ProfileView(UserSummary user, LevelInfo level, long totalWorkouts, StreakView streak, Double weightKg,
                              Integer heightCm, long friends, Instant memberSince) {}

    public record WeightPoint(LocalDate date, double weightKg) {}

    public record WeightSeries(List<WeightPoint> points, Double initialKg, Double currentKg, Double changeKg, Integer heightCm,
                               LocalDate lastLoggedOn) {}

    public record WeightRequest(@NotNull @DecimalMin("30") @DecimalMax("300") Double weightKg, LocalDate date) {}

    @GetMapping
    @Transactional(readOnly = true)
    public MeDto me(@AuthenticationPrincipal AuthUser me) {
        User u = find(me.id());
        return new MeDto(UserSummary.of(u), u.getPhone(), u.getEmail(), u.getWeightKg(), u.getHeightCm(), u.getCreatedAt(),
                u.getBirthYear(), u.getStrengthReferenceSex(), LevelInfo.of(u.getXp()), subscriptions.view(u),
                u.isWhatsappOptIn(), u.getWhatsappOptInAt());
    }

    @PutMapping("/whatsapp-consent")
    @Transactional
    public MeDto updateWhatsappConsent(@AuthenticationPrincipal AuthUser me,
                                       @Valid @RequestBody WhatsappConsentRequest req) {
        User user = find(me.id());
        boolean enabled = req.enabled();
        user.setWhatsappOptIn(enabled);
        if (enabled) {
            user.setWhatsappOptInAt(clock.instant());
        }
        return me(me);
    }

    @PutMapping
    @Transactional
    public MeDto update(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody UpdateMeRequest req) {
        User u = find(me.id());
        if (req.fullName() != null && !req.fullName().isBlank()) u.setFullName(req.fullName().trim());
        if (req.nickname() != null && !req.nickname().trim().equalsIgnoreCase(u.getNickname())) {
            if (users.existsByNicknameIgnoreCase(req.nickname().trim())) {
                throw ApiException.conflict("NICKNAME_TAKEN", "Ese apodo ya está en uso");
            }
            u.setNickname(req.nickname().trim());
        }
        if (req.email() != null) {
            String email = req.email().isBlank() ? null : req.email().trim().toLowerCase();
            if (email != null && !email.equalsIgnoreCase(u.getEmail()) && users.existsByEmailIgnoreCase(email)) {
                throw ApiException.conflict("EMAIL_TAKEN", "Ya existe una cuenta con ese correo");
            }
            u.setEmail(email);
        }
        if (req.heightCm() != null) u.setHeightCm(req.heightCm());
        if (req.avatarUrl() != null) {
            ImageDataUrls.validateReference(req.avatarUrl(), ImageDataUrls.MAX_AVATAR_UPLOAD_BYTES);
            u.setAvatarUrl(req.avatarUrl().isBlank() ? null : req.avatarUrl());
        }
        if (req.strengthReference() != null) {
            if (u.getRole() != Role.ADMIN && req.strengthReference().sex() == null) {
                throw ApiException.badRequest("SEX_REQUIRED", "Elige masculino o femenino para continuar");
            }
            Integer birthYear = req.strengthReference().birthYear();
            if (birthYear != null && birthYear > LocalDate.now(clock).getYear()) {
                throw ApiException.badRequest("INVALID_BIRTH_YEAR", "El año de nacimiento no puede ser futuro");
            }
            u.setBirthYear(birthYear);
            u.setStrengthReferenceSex(req.strengthReference().sex());
        }
        return me(me);
    }

    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody ChangePasswordRequest req) {
        auth.changePassword(me.id(), req.currentPassword(), req.newPassword());
    }

    /** Pantalla de Inicio en una sola llamada. */
    @GetMapping("/home")
    @Transactional(readOnly = true)
    public HomeView home(@AuthenticationPrincipal AuthUser me) {
        User u = find(me.id());
        LocalDate today = LocalDate.now(clock);
        LocalDate from = today.minusDays(5);
        LocalDate to = today.plusDays(1);
        Set<LocalDate> active = new HashSet<>(streaks.activeDaysBetween(me.id(), from, today));
        List<DayStatus> week = new ArrayList<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            week.add(new DayStatus(d, active.contains(d), d.equals(today), d.isAfter(today)));
        }
        return new HomeView(UserSummary.of(u), today, subscriptions.view(u), routines.featured(), streaks.view(me.id()), week,
                LevelInfo.of(u.getXp()), notifications.countByUserIdAndReadFalse(me.id()), subscriptions.dailyMotivation());
    }

    @GetMapping("/profile")
    @Transactional(readOnly = true)
    public ProfileView profile(@AuthenticationPrincipal AuthUser me) {
        User u = find(me.id());
        return new ProfileView(UserSummary.of(u), LevelInfo.of(u.getXp()), sessions.countByUserId(me.id()),
                streaks.view(me.id()), u.getWeightKg(), u.getHeightCm(), friendships.friendIds(me.id()).size(), u.getCreatedAt());
    }

    /** HU-06: evolución del peso corporal. */
    @GetMapping("/weight")
    @Transactional(readOnly = true)
    public WeightSeries weight(@AuthenticationPrincipal AuthUser me, @RequestParam(defaultValue = "3") int months) {
        User u = find(me.id());
        LocalDate from = LocalDate.now(clock).minusMonths(Math.max(1, Math.min(months, 36)));
        List<WeightPoint> points = weights.findByUserIdAndLoggedOnGreaterThanEqualOrderByLoggedOnAsc(me.id(), from).stream()
                .map(w -> new WeightPoint(w.getLoggedOn(), w.getWeightKg())).toList();
        Double initial = weights.findFirstByUserIdOrderByLoggedOnAsc(me.id()).map(BodyWeightLog::getWeightKg).orElse(null);
        Double current = u.getWeightKg();
        Double change = initial == null || current == null ? null : Math.round((current - initial) * 10) / 10.0;
        return new WeightSeries(points, initial, current, change, u.getHeightCm(),
                points.isEmpty() ? null : points.getLast().date());
    }

    @PostMapping("/weight")
    @Transactional
    public WeightSeries logWeight(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody WeightRequest req) {
        User u = find(me.id());
        LocalDate today = LocalDate.now(clock);
        LocalDate date = req.date() == null ? today : req.date();
        if (date.isAfter(today)) {
            throw ApiException.badRequest("INVALID_DATE", "No puedes registrar un peso en el futuro");
        }
        BodyWeightLog log = weights.findByUserIdAndLoggedOn(me.id(), date).orElseGet(() -> new BodyWeightLog(u, req.weightKg(), date));
        log.setWeightKg(req.weightKg());
        weights.save(log);
        if (!date.isBefore(today)) {
            u.setWeightKg(req.weightKg());
        }
        return weight(me, 3);
    }

    private User find(Long id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("Usuario"));
    }
}
