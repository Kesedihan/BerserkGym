package com.berserkgym.gamification;

import com.berserkgym.challenge.ChallengeParticipantRepository;
import com.berserkgym.gamification.RankService.MuscleRank;
import com.berserkgym.social.FriendshipRepository;
import com.berserkgym.workout.WorkoutSessionRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * "Medallas de batalla": logros calculados al vuelo a partir de las estadísticas del atleta
 * (no requieren tabla propia y nunca quedan desincronizados).
 */
@Service
public class MedalService {

    private final WorkoutSessionRepository sessions;
    private final StreakService streaks;
    private final FriendshipRepository friendships;
    private final ChallengeParticipantRepository participants;
    private final MedalDefinitionRepository definitions;
    private final Clock clock;

    public MedalService(WorkoutSessionRepository sessions, StreakService streaks, FriendshipRepository friendships,
                        ChallengeParticipantRepository participants, MedalDefinitionRepository definitions, Clock clock) {
        this.sessions = sessions;
        this.streaks = streaks;
        this.friendships = friendships;
        this.participants = participants;
        this.definitions = definitions;
        this.clock = clock;
    }

    public record Medal(String code, String name, String description, String icon, double progress, double target,
                        boolean earned, String criterion, boolean custom) {}

    private static Medal medal(String code, String name, String description, String icon, double progress, double target,
                               String criterion) {
        return new Medal(code, name, description, icon, Math.min(progress, target), target, progress >= target,
                criterion, false);
    }

    @Transactional(readOnly = true)
    public List<Medal> medals(Long userId, List<MuscleRank> ranks) {
        long workouts = sessions.countByUserId(userId);
        int bestStreak = streaks.view(userId).best();
        double volume = sessions.totalVolume(userId);
        int friends = friendships.friendIds(userId).size();
        long challenges = participants.countByUserIdAndCompletedTrue(userId);
        int maxMuscle = ranks.stream().mapToInt(MuscleRank::level).max().orElse(1);
        long balanced = ranks.stream().filter(r -> r.level() >= 2).count();

        List<Medal> result = new ArrayList<>(List.of(
                medal("FIRST_IRON", "Primer hierro", "Primer entreno", "dumbbell", workouts, 1, "Entrenos acumulados"),
                medal("UNSTOPPABLE", "Imparable", "5 días de racha", "flame", bestStreak, 5, "Mejor racha en días"),
                medal("CENTURION", "Centurión", "100 entrenos", "shield", workouts, 100, "Entrenos acumulados"),
                medal("CONSTANCY", "Constancia", "10 entrenos", "calendar", workouts, 10, "Entrenos acumulados"),
                medal("ON_FIRE", "En llamas", "14 días de racha", "flame", bestStreak, 14, "Mejor racha en días"),
                medal("IRON_MONTH", "Mes de hierro", "30 días de racha", "crown", bestStreak, 30, "Mejor racha en días"),
                medal("TEN_TONS", "10 toneladas", "10.000 kg levantados", "weight", volume, 10_000, "Volumen histórico en kg"),
                medal("TITAN", "Titán", "100.000 kg levantados", "mountain", volume, 100_000, "Volumen histórico en kg"),
                medal("ELITE", "Élite", "Un músculo en nivel 4", "star", maxMuscle, 4, "Nivel muscular"),
                medal("BALANCE", "Equilibrio", "Todos los músculos en nivel 2", "scale", balanced, ranks.size(), "Grupos musculares"),
                medal("PACK", "Manada", "5 amigos", "users", friends, 5, "Amigos"),
                medal("CHALLENGER", "Retador", "Completa un reto", "swords", challenges, 1, "Retos completados")));

        Map<MedalMetric, Double> metrics = Map.of(
                MedalMetric.WORKOUTS, (double) workouts,
                MedalMetric.MONTHLY_WORKOUTS, monthlyWorkouts(userId),
                MedalMetric.STREAK, (double) bestStreak,
                MedalMetric.VOLUME_KG, volume,
                MedalMetric.CHALLENGES, (double) challenges,
                MedalMetric.FRIENDS, (double) friends);
        for (MedalDefinition definition : definitions.findByActiveTrueOrderById()) {
            double value = metrics.get(definition.getMetric());
            double progress = Math.min(value, definition.getTarget());
            result.add(new Medal("CUSTOM_" + definition.getId(), definition.getName(), definition.getDescription(),
                    definition.getIcon(), progress, definition.getTarget(), value >= definition.getTarget(),
                    definition.getMetric().label(), true));
        }
        return List.copyOf(result);
    }

    private double monthlyWorkouts(Long userId) {
        YearMonth month = YearMonth.now(clock);
        Instant from = month.atDay(1).atStartOfDay(clock.getZone()).toInstant();
        Instant to = month.plusMonths(1).atDay(1).atStartOfDay(clock.getZone()).toInstant();
        return sessions.countByUserIdAndFinishedAtGreaterThanEqualAndFinishedAtLessThan(userId, from, to);
    }
}
