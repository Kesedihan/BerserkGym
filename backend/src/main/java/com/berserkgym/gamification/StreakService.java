package com.berserkgym.gamification;

import com.berserkgym.user.User;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.TemporalAdjusters;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * RF-10: racha de actividad (entreno o acceso validado) y hasta dos días de descanso por semana.
 * La semana de descanso se cuenta de lunes a domingo.
 */
@Service
public class StreakService {

    public static final int REST_DAYS_PER_WEEK = 2;

    private final StreakRepository streaks;
    private final ActivityDayRepository days;
    private final Clock clock;

    public StreakService(StreakRepository streaks, ActivityDayRepository days, Clock clock) {
        this.streaks = streaks;
        this.days = days;
        this.clock = clock;
    }

    public record StreakView(int current, int best, LocalDate lastActiveDate, boolean activeToday,
                             int restDaysAvailable, int restDaysUsedThisWeek, boolean atRisk) {}

    private record RestProjection(boolean streakIntact, int restDaysUsedSinceLastActivity,
                                  int restDaysAvailable, LocalDate restWeekStart) {}

    /** Registra actividad en {@code date}. Idempotente: un mismo día solo cuenta una vez. */
    @Transactional
    public StreakView recordActivity(User user, LocalDate date, ActivityDay.Source source) {
        Streak s = streaks.findById(user.getId()).orElseGet(() -> streaks.save(new Streak(user.getId())));
        if (days.existsByUserIdAndActivityDate(user.getId(), date)) {
            return view(s);
        }
        days.save(new ActivityDay(user, date, source));
        advance(s, date);
        return view(s);
    }

    /** Lógica pura de avance de la racha (visible para tests). */
    static void advance(Streak s, LocalDate date) {
        LocalDate last = s.getLastActiveDate();
        if (last != null && !date.isAfter(last)) {
            return;
        }

        if (last == null) {
            s.setRestWeekStart(weekStart(date));
            s.setRestDaysAvailable(REST_DAYS_PER_WEEK);
            s.setCurrentStreak(1);
        } else {
            RestProjection projection = projectRestDays(s, date.minusDays(1));
            int current = projection.streakIntact()
                    ? s.getCurrentStreak() + projection.restDaysUsedSinceLastActivity() + 1
                    : 1;
            LocalDate activityWeek = weekStart(date);
            if (!activityWeek.equals(projection.restWeekStart())) {
                s.setRestWeekStart(activityWeek);
                s.setRestDaysAvailable(REST_DAYS_PER_WEEK);
            } else {
                s.setRestWeekStart(projection.restWeekStart());
                s.setRestDaysAvailable(projection.restDaysAvailable());
            }
            s.setCurrentStreak(current);
        }

        s.setLastActiveDate(date);
        s.setBestStreak(Math.max(s.getBestStreak(), s.getCurrentStreak()));
    }

    @Transactional(readOnly = true)
    public StreakView view(Long userId) {
        return streaks.findById(userId).map(this::view)
                .orElseGet(() -> new StreakView(0, 0, null, false, REST_DAYS_PER_WEEK, 0, false));
    }

    @Transactional(readOnly = true)
    public Map<Long, Integer> currentStreaks(Collection<Long> userIds) {
        if (userIds.isEmpty()) {
            return Map.of();
        }
        LocalDate today = LocalDate.now(clock);
        Map<Long, Integer> currentByUser = new HashMap<>();
        streaks.findAllById(userIds).forEach(streak ->
                currentByUser.put(streak.getUserId(), effectiveCurrent(streak, today)));
        return currentByUser;
    }

    public StreakView view(Streak s) {
        LocalDate today = LocalDate.now(clock);
        LocalDate lastActive = s.getLastActiveDate();
        if (lastActive == null) {
            return new StreakView(0, s.getBestStreak(), null, false, REST_DAYS_PER_WEEK, 0, false);
        }

        RestProjection projection = projectRestDays(s, today.minusDays(1));
        LocalDate currentWeek = weekStart(today);
        int available = projection.restDaysAvailable();
        if (!currentWeek.equals(projection.restWeekStart())) {
            available = REST_DAYS_PER_WEEK;
        }
        int current = projection.streakIntact() ? s.getCurrentStreak() : 0;
        boolean activeToday = today.equals(lastActive);
        return new StreakView(current, s.getBestStreak(), lastActive, activeToday, available,
                REST_DAYS_PER_WEEK - available, current > 0 && !activeToday);
    }

    public static int effectiveCurrent(Streak s, LocalDate today) {
        if (s.getLastActiveDate() == null) {
            return 0;
        }
        return projectRestDays(s, today.minusDays(1)).streakIntact() ? s.getCurrentStreak() : 0;
    }

    private static RestProjection projectRestDays(Streak s, LocalDate throughDate) {
        LocalDate lastActive = s.getLastActiveDate();
        LocalDate restWeekStart = s.getRestWeekStart();
        int available = s.getRestDaysAvailable();
        if (restWeekStart == null) {
            restWeekStart = weekStart(lastActive);
            available = REST_DAYS_PER_WEEK;
        }

        boolean streakIntact = s.getCurrentStreak() > 0;
        int restDaysUsed = 0;
        if (lastActive != null) {
            for (LocalDate day = lastActive.plusDays(1); !day.isAfter(throughDate); day = day.plusDays(1)) {
                LocalDate dayWeekStart = weekStart(day);
                if (!dayWeekStart.equals(restWeekStart)) {
                    restWeekStart = dayWeekStart;
                    available = REST_DAYS_PER_WEEK;
                }
                if (available > 0) {
                    available--;
                    restDaysUsed++;
                } else {
                    streakIntact = false;
                }
            }
        }
        return new RestProjection(streakIntact, restDaysUsed, available, restWeekStart);
    }

    private static LocalDate weekStart(LocalDate date) {
        return date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    @Transactional(readOnly = true)
    public List<LocalDate> calendar(Long userId, YearMonth month) {
        return days.datesBetween(userId, month.atDay(1), month.atEndOfMonth());
    }

    @Transactional(readOnly = true)
    public List<LocalDate> activeDaysBetween(Long userId, LocalDate from, LocalDate to) {
        return days.datesBetween(userId, from, to);
    }
}
