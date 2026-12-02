package com.berserkgym.gamification;

import com.berserkgym.user.User;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * RF-10: racha de días consecutivos con actividad (entreno o acceso validado), récord histórico y
 * "Congelador de racha": si falta exactamente un día y hay congelador disponible, la racha continúa.
 * El congelador se recarga tras 7 días activos desde que se gastó.
 */
@Service
public class StreakService {

    public static final int FREEZE_RECHARGE_DAYS = 7;

    private final StreakRepository streaks;
    private final ActivityDayRepository days;
    private final Clock clock;

    public StreakService(StreakRepository streaks, ActivityDayRepository days, Clock clock) {
        this.streaks = streaks;
        this.days = days;
        this.clock = clock;
    }

    public record StreakView(int current, int best, LocalDate lastActiveDate, boolean activeToday, int freezesAvailable,
                             boolean protectedByFreeze, LocalDate freezeUsedOn, boolean atRisk) {}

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
            return; // registro atrasado: no altera la racha actual
        }
        long gap = last == null ? Long.MAX_VALUE : ChronoUnit.DAYS.between(last, date);
        if (gap == 1) {
            s.setCurrentStreak(s.getCurrentStreak() + 1);
            rechargeTick(s);
        } else if (gap == 2 && s.getFreezesAvailable() > 0) {
            s.setFreezesAvailable(s.getFreezesAvailable() - 1);
            s.setFreezeUsedOn(date.minusDays(1));
            s.setFreezeRechargeDays(0);
            s.setCurrentStreak(s.getCurrentStreak() + 1);
        } else {
            s.setCurrentStreak(1);
            rechargeTick(s);
        }
        s.setLastActiveDate(date);
        s.setBestStreak(Math.max(s.getBestStreak(), s.getCurrentStreak()));
    }

    private static void rechargeTick(Streak s) {
        if (s.getFreezesAvailable() == 0) {
            s.setFreezeRechargeDays(s.getFreezeRechargeDays() + 1);
            if (s.getFreezeRechargeDays() >= FREEZE_RECHARGE_DAYS) {
                s.setFreezesAvailable(1);
                s.setFreezeRechargeDays(0);
            }
        }
    }

    @Transactional(readOnly = true)
    public StreakView view(Long userId) {
        return streaks.findById(userId).map(this::view)
                .orElseGet(() -> new StreakView(0, 0, null, false, 1, false, null, false));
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

    /** La racha "efectiva" hoy: si ya pasó más de un día sin actividad (y sin congelador), es 0. */
    public StreakView view(Streak s) {
        LocalDate today = LocalDate.now(clock);
        int current = effectiveCurrent(s, today);
        boolean activeToday = today.equals(s.getLastActiveDate());
        boolean atRisk = current > 0 && !activeToday;
        boolean protectedByFreeze = current > 0 && s.getFreezesAvailable() > 0
                && ChronoUnit.DAYS.between(s.getLastActiveDate(), today) == 2;
        return new StreakView(current, s.getBestStreak(), s.getLastActiveDate(), activeToday, s.getFreezesAvailable(),
                protectedByFreeze, s.getFreezeUsedOn(), atRisk);
    }

    public static int effectiveCurrent(Streak s, LocalDate today) {
        if (s.getLastActiveDate() == null) {
            return 0;
        }
        long gap = ChronoUnit.DAYS.between(s.getLastActiveDate(), today);
        if (gap <= 1) {
            return s.getCurrentStreak();
        }
        return gap == 2 && s.getFreezesAvailable() > 0 ? s.getCurrentStreak() : 0;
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
