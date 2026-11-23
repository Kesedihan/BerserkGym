package com.berserkgym.leaderboard;

import com.berserkgym.exercise.Exercise.LiftKey;
import com.berserkgym.gamification.ActivityDayRepository;
import com.berserkgym.gamification.StreakRepository;
import com.berserkgym.gamification.StreakService;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.user.UserSummary;
import com.berserkgym.workout.WorkoutSessionRepository;
import com.berserkgym.workout.WorkoutSetRepository;
import java.time.*;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** RF-12: tablas de clasificación locales del gimnasio por fuerza, volumen, racha y consistencia. */
@Service
public class LeaderboardService {

    public enum Type { STRENGTH, VOLUME, STREAK, CONSISTENCY }

    public enum Period { MONTH, ALL }

    private final UserRepository users;
    private final WorkoutSetRepository sets;
    private final WorkoutSessionRepository sessions;
    private final StreakRepository streaks;
    private final ActivityDayRepository days;
    private final Clock clock;

    public LeaderboardService(UserRepository users, WorkoutSetRepository sets, WorkoutSessionRepository sessions,
                              StreakRepository streaks, ActivityDayRepository days, Clock clock) {
        this.users = users;
        this.sets = sets;
        this.streaks = streaks;
        this.sessions = sessions;
        this.days = days;
        this.clock = clock;
    }

    public record Entry(int rank, UserSummary user, double value, boolean me) {}

    public record Leaderboard(Type type, Period period, String unit, YearMonth month, LiftKey lift, int totalAthletes,
                              List<Entry> top, Entry me, Entry leader) {}

    @Transactional(readOnly = true)
    public Leaderboard get(Long meId, Type type, Period period, int limit, YearMonth requestedMonth, LiftKey lift) {
        ZoneId zone = clock.getZone();
        LocalDate today = LocalDate.now(clock);
        YearMonth month = requestedMonth == null ? YearMonth.from(today) : requestedMonth;
        LocalDate fromDay = period == Period.MONTH ? month.atDay(1) : LocalDate.of(2000, 1, 1);
        LocalDate endDay = period == Period.MONTH
                ? (month.plusMonths(1).atDay(1).isBefore(today.plusDays(1))
                        ? month.plusMonths(1).atDay(1) : today.plusDays(1))
                : today.plusDays(1);
        Instant from = fromDay.atStartOfDay(zone).toInstant();
        Instant to = endDay.atStartOfDay(zone).toInstant();

        Map<Long, Double> values = switch (type) {
            case STRENGTH -> sets.bestLiftsBetween(from, to).stream()
                    .filter(r -> lift == null || lift == liftKey(r[1]))
                    .collect(Collectors.groupingBy(r -> (Long) r[0],
                            Collectors.summingDouble(r -> ((Number) r[2]).doubleValue())));
            case VOLUME -> sessions.volumeByUserBetween(from, to).stream()
                    .collect(Collectors.toMap(r -> (Long) r[0], r -> ((Number) r[1]).doubleValue()));
            case STREAK -> streaks.findByCurrentStreakGreaterThan(0).stream()
                    .collect(Collectors.toMap(s -> s.getUserId(), s -> (double) StreakService.effectiveCurrent(s, today)));
            case CONSISTENCY -> days.countByUserBetween(fromDay, today).stream()
                    .collect(Collectors.toMap(r -> (Long) r[0], r -> ((Number) r[1]).doubleValue()));
        };

        Map<Long, User> athletes = users.findByRoleInAndEnabledTrue(List.of(Role.USER, Role.TRAINER)).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        List<Map.Entry<Long, Double>> sorted = values.entrySet().stream()
                .filter(e -> athletes.containsKey(e.getKey()) && e.getValue() > 0)
                .sorted(Map.Entry.<Long, Double>comparingByValue().reversed()
                        .thenComparing(e -> athletes.get(e.getKey()).getNickname()))
                .toList();

        List<Entry> ranked = new ArrayList<>();
        for (int i = 0; i < sorted.size(); i++) {
            var e = sorted.get(i);
            ranked.add(new Entry(i + 1, UserSummary.of(athletes.get(e.getKey())), e.getValue(), e.getKey().equals(meId)));
        }
        Entry mine = ranked.stream().filter(Entry::me).findFirst().orElse(null);
        String unit = switch (type) {
            case STRENGTH, VOLUME -> "kg";
            case STREAK, CONSISTENCY -> "días";
        };
        return new Leaderboard(type, period, unit, month, type == Type.STRENGTH ? lift : null, athletes.size(),
                ranked.stream().limit(Math.max(1, Math.min(limit, 100))).toList(), mine,
                ranked.isEmpty() ? null : ranked.getFirst());
    }

    private LiftKey liftKey(Object value) {
        return value instanceof LiftKey key ? key : LiftKey.valueOf(value.toString());
    }
}
