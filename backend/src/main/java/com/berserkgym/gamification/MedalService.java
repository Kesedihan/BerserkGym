package com.berserkgym.gamification;

import com.berserkgym.challenge.ChallengeParticipantRepository;
import com.berserkgym.gamification.RankService.MuscleRank;
import com.berserkgym.exercise.MuscleGroup;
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

    public record SystemMedalDefinition(String code, String name, String description, String icon,
                                        MedalMetric metric, double target) {}

    public static List<SystemMedalDefinition> systemMedalDefinitions() {
        return List.of(
                new SystemMedalDefinition("FIRST_IRON", "Primer hierro", "Primer entreno", "dumbbell", MedalMetric.WORKOUTS, 1),
                new SystemMedalDefinition("UNSTOPPABLE", "Imparable", "5 días de racha", "flame", MedalMetric.STREAK, 5),
                new SystemMedalDefinition("CENTURION", "Centurión", "100 entrenos", "shield", MedalMetric.WORKOUTS, 100),
                new SystemMedalDefinition("CONSTANCY", "Constancia", "10 entrenos", "calendar", MedalMetric.WORKOUTS, 10),
                new SystemMedalDefinition("ON_FIRE", "En llamas", "14 días de racha", "flame", MedalMetric.STREAK, 14),
                new SystemMedalDefinition("IRON_MONTH", "Mes de hierro", "30 días de racha", "crown", MedalMetric.STREAK, 30),
                new SystemMedalDefinition("TEN_TONS", "10 toneladas", "10.000 kg levantados", "weight", MedalMetric.VOLUME_KG, 10_000),
                new SystemMedalDefinition("TITAN", "Titán", "100.000 kg levantados", "mountain", MedalMetric.VOLUME_KG, 100_000),
                new SystemMedalDefinition("ELITE", "Élite", "Un músculo en nivel 4", "star", MedalMetric.MUSCLE_LEVEL, 4),
                new SystemMedalDefinition("BALANCE", "Equilibrio", "Todos los músculos en nivel 2", "scale",
                        MedalMetric.BALANCED_MUSCLES, MuscleGroup.rankableGroups().size()),
                new SystemMedalDefinition("PACK", "Manada", "5 amigos", "users", MedalMetric.FRIENDS, 5),
                new SystemMedalDefinition("CHALLENGER", "Retador", "Completa un reto", "swords", MedalMetric.CHALLENGES, 1));
    }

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

        Map<MedalMetric, Double> metrics = Map.of(
                MedalMetric.WORKOUTS, (double) workouts,
                MedalMetric.MONTHLY_WORKOUTS, monthlyWorkouts(userId),
                MedalMetric.STREAK, (double) bestStreak,
                MedalMetric.VOLUME_KG, volume,
                MedalMetric.CHALLENGES, (double) challenges,
                MedalMetric.FRIENDS, (double) friends,
                MedalMetric.MUSCLE_LEVEL, (double) maxMuscle,
                MedalMetric.BALANCED_MUSCLES, (double) balanced);
        List<Medal> result = new ArrayList<>();
        for (SystemMedalDefinition systemMedal : systemMedalDefinitions()) {
            double value = metrics.get(systemMedal.metric());
            result.add(medal(systemMedal.code(), systemMedal.name(), systemMedal.description(), systemMedal.icon(),
                    value, systemMedal.target(), systemMedal.metric().label()));
        }
        for (MedalDefinition definition : definitions.findByActiveTrueOrderById()) {
            MedalMetric metric = definition.getMetricDefinition() == null
                    ? definition.getMetric() : definition.getMetricDefinition().getSourceMetric();
            double value = metrics.get(metric);
            double progress = Math.min(value, definition.getTarget());
            result.add(new Medal("CUSTOM_" + definition.getId(), definition.getName(), definition.getDescription(),
                    definition.getIcon(), progress, definition.getTarget(), value >= definition.getTarget(),
                    definition.getMetricDefinition() == null ? metric.label() : definition.getMetricDefinition().getName(), true));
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
