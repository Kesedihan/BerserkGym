package com.berserkgym.gamification;

import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.exercise.Exercise.LiftKey;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.notification.NotificationType;
import com.berserkgym.user.StrengthReferenceSex;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.workout.WorkoutSetRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** RF-09: progreso muscular por volumen y niveles relativos de los tres levantamientos patrón. */
@Service
public class RankService {

    private static final int MIN_RANK_COHORT_SIZE = 10;

    private final MuscleProgressRepository progress;
    private final NotificationService notifications;
    private final Clock clock;
    private final WorkoutSetRepository workoutSets;
    private final StrengthStandards strengthStandards;
    private final UserRepository users;

    public RankService(MuscleProgressRepository progress, NotificationService notifications, Clock clock,
                       WorkoutSetRepository workoutSets, StrengthStandards strengthStandards, UserRepository users) {
        this.progress = progress;
        this.notifications = notifications;
        this.clock = clock;
        this.workoutSets = workoutSets;
        this.strengthStandards = strengthStandards;
        this.users = users;
    }

    public record RankUp(MuscleGroup muscle, int from, int to) {}

    public record MuscleRank(MuscleGroup muscle, int level, String tier, double totalVolumeKg, double bestOneRm,
                             Double nextLevelAt, Double remainingKg, int progressPct, String rankName,
                             String rankSublevel, Double percentile, int cohortSize, int rankProgressPct) {}

    public record OverallRank(String name, String sublevel, Double percentile, Double topPercent,
                              int cohortSize, int progressPct, String status, String weightBand) {}

    public record RankProfile(List<MuscleRank> muscles, OverallRank overall) {}

    public record StrengthLiftRank(LiftKey lift, String name, Double estimatedOneRmKg, Double relativeToBodyweight,
                                   Integer level, String levelName, Double nextLevelAtKg, Double remainingKg,
                                   int progressPct, Integer sampleSize, String referenceBand, String status) {}

    /** Aplica el volumen de un entrenamiento y devuelve los grupos que subieron de nivel (CU-02 paso 4 y 6). */
    @Transactional
    public List<RankUp> apply(User user, Map<MuscleGroup, Double> volumeByMuscle, Map<MuscleGroup, Double> best1RmByMuscle) {
        Map<MuscleGroup, MuscleProgress> current = progress.findByUserId(user.getId()).stream()
                .collect(Collectors.toMap(MuscleProgress::getMuscleGroup, Function.identity()));
        List<RankUp> ups = new ArrayList<>();
        Set<MuscleGroup> touched = new HashSet<>(volumeByMuscle.keySet());
        touched.addAll(best1RmByMuscle.keySet());
        touched.remove(MuscleGroup.CARDIO);
        for (MuscleGroup m : touched) {
            MuscleProgress mp = current.computeIfAbsent(m, k -> new MuscleProgress(user, k));
            mp.setTotalVolumeKg(mp.getTotalVolumeKg() + volumeByMuscle.getOrDefault(m, 0.0));
            mp.setBestOneRm(Math.max(mp.getBestOneRm(), best1RmByMuscle.getOrDefault(m, 0.0)));
            if (user.getWeightKg() != null && user.getWeightKg() > 0) {
                double relative = best1RmByMuscle.getOrDefault(m, 0.0) / user.getWeightKg();
                mp.setBestRelativeStrength(Math.max(mp.getBestRelativeStrength(), relative));
            }
            int before = mp.getLevel();
            int after = RankRules.muscleLevel(mp.getTotalVolumeKg());
            mp.setLevel(after);
            mp.setUpdatedAt(clock.instant());
            progress.save(mp);
            if (after > before) {
                ups.add(new RankUp(m, before, after));
            }
        }
        if (!ups.isEmpty()) {
            String what = ups.stream().map(u -> u.muscle().name() + " " + u.to()).collect(Collectors.joining(", "));
            notifications.notify(user, NotificationType.RANK_UP, "¡Nivel de volumen superado!",
                    "Nuevo nivel de volumen muscular: " + what, false);
        }
        return ups;
    }

    @Transactional(readOnly = true)
    public List<MuscleRank> ranks(User user) {
        return rankProfile(user).muscles();
    }

    @Transactional(readOnly = true)
    public RankProfile rankProfile(User user) {
        Map<MuscleGroup, MuscleProgress> ownProgress = progress.findByUserId(user.getId()).stream()
                .collect(Collectors.toMap(MuscleProgress::getMuscleGroup, Function.identity()));
        List<MuscleRank> baseRanks = Arrays.stream(MuscleGroup.values()).filter(m -> m != MuscleGroup.CARDIO)
                .map(m -> muscleRank(m, ownProgress.get(m), null, 0)).toList();

        if (user.getWeightKg() == null || user.getWeightKg() <= 0 || user.getStrengthReferenceSex() == null) {
            return new RankProfile(baseRanks, new OverallRank(null, null, null, null, 0, 0,
                    "MISSING_REFERENCE_PROFILE", null));
        }

        double minWeight = Math.min(150, Math.floor(user.getWeightKg() / 10) * 10);
        Double maxWeight = minWeight >= 150 ? null : minWeight + 10;
        List<User> cohort = users.findRankCohort(user.getStrengthReferenceSex(), minWeight, maxWeight);
        List<Long> cohortIds = cohort.stream().map(User::getId).toList();
        if (cohort.size() < MIN_RANK_COHORT_SIZE) {
            return new RankProfile(baseRanks, new OverallRank(null, null, null, null, 0, 0, "NO_COHORT",
                    weightBand(minWeight)));
        }

        Map<Long, Double> bodyweights = cohort.stream().collect(Collectors.toMap(User::getId, User::getWeightKg));
        Map<Long, EnumMap<MuscleGroup, Double>> peakScores = new HashMap<>();
        Map<Long, EnumMap<MuscleGroup, Double>> recentScores = new HashMap<>();
        for (Long id : cohortIds) {
            peakScores.put(id, new EnumMap<>(MuscleGroup.class));
            recentScores.put(id, new EnumMap<>(MuscleGroup.class));
        }
        for (MuscleProgress mp : progress.findByUserIdsWithUsers(cohortIds)) {
            Long id = mp.getUser().getId();
            Double bodyweight = bodyweights.get(id);
            if (bodyweight != null && bodyweight > 0) {
                double peak = Math.max(mp.getBestRelativeStrength(), mp.getBestOneRm() / bodyweight);
                peakScores.get(id).put(mp.getMuscleGroup(), peak);
            }
        }
        Instant recentFrom = clock.instant().minus(Duration.ofDays(90));
        for (Object[] row : workoutSets.bestMuscleLiftsSince(cohortIds, recentFrom)) {
            Long id = ((Number) row[0]).longValue();
            MuscleGroup muscle = row[1] instanceof MuscleGroup group
                    ? group : MuscleGroup.valueOf(row[1].toString());
            double relative = ((Number) row[2]).doubleValue() / bodyweights.get(id);
            recentScores.get(id).put(muscle, relative);
        }

        Map<Long, EnumMap<MuscleGroup, Double>> scores = new HashMap<>();
        for (Long id : cohortIds) {
            EnumMap<MuscleGroup, Double> groupScores = new EnumMap<>(MuscleGroup.class);
            for (MuscleGroup muscle : MuscleGroup.values()) {
                if (muscle == MuscleGroup.CARDIO) continue;
                double peak = peakScores.get(id).getOrDefault(muscle, 0.0);
                double recent = recentScores.get(id).getOrDefault(muscle, 0.0);
                groupScores.put(muscle, Math.max(peak * 0.85, peak * 0.4 + recent * 0.6));
            }
            scores.put(id, groupScores);
        }

        EnumMap<MuscleGroup, List<Double>> cohortScores = new EnumMap<>(MuscleGroup.class);
        for (MuscleGroup muscle : MuscleGroup.values()) {
            if (muscle != MuscleGroup.CARDIO) {
                cohortScores.put(muscle, scores.values().stream().map(s -> s.get(muscle)).toList());
            }
        }
        EnumMap<MuscleGroup, Double> percentilesByUser = new EnumMap<>(MuscleGroup.class);
        for (MuscleGroup muscle : cohortScores.keySet()) {
            percentilesByUser.put(muscle, RankRules.percentileRank(cohortScores.get(muscle),
                    scores.get(user.getId()).get(muscle)));
        }

        List<MuscleRank> rankedMuscles = Arrays.stream(MuscleGroup.values()).filter(m -> m != MuscleGroup.CARDIO)
                .map(m -> muscleRank(m, ownProgress.get(m), percentilesByUser.get(m), cohort.size())).toList();
        double legPercentile = (percentilesByUser.get(MuscleGroup.LEGS)
                + percentilesByUser.get(MuscleGroup.GLUTES)
                + percentilesByUser.get(MuscleGroup.CALVES)) / 3;
        double overallPercentile = (percentilesByUser.get(MuscleGroup.CHEST)
                + percentilesByUser.get(MuscleGroup.BACK)
                + legPercentile
                + percentilesByUser.get(MuscleGroup.SHOULDERS)
                + percentilesByUser.get(MuscleGroup.ARMS)
                + percentilesByUser.get(MuscleGroup.CORE)) / 6;
        RankRules.PercentileRank overall = RankRules.percentileRank(overallPercentile);
        OverallRank global = new OverallRank(overall.name(), overall.sublevel(), overallPercentile,
                Math.max(0, 100 - overallPercentile), cohort.size(), overall.progressPct(), "AVAILABLE",
                weightBand(minWeight));
        return new RankProfile(rankedMuscles, global);
    }

    private MuscleRank muscleRank(MuscleGroup muscle, MuscleProgress mp, Double percentile, int cohortSize) {
        double volume = mp == null ? 0 : mp.getTotalVolumeKg();
        int level = RankRules.muscleLevel(volume);
        Double next = RankRules.nextMuscleThreshold(level);
        double base = RankRules.MUSCLE_THRESHOLDS[level - 1];
        int progressPct = next == null ? 100 : (int) Math.round((volume - base) * 100 / (next - base));
        RankRules.PercentileRank rank = percentile == null ? null : RankRules.percentileRank(percentile);
        return new MuscleRank(muscle, level, RankRules.tier(level), volume, mp == null ? 0 : mp.getBestOneRm(), next,
                next == null ? null : Math.max(0, next - volume), progressPct, rank == null ? null : rank.name(),
                rank == null ? null : rank.sublevel(), percentile, cohortSize, rank == null ? 0 : rank.progressPct());
    }

    private String weightBand(double minWeight) {
        return minWeight >= 150 ? "150+ kg" : (int) minWeight + "–" + ((int) minWeight + 9) + " kg";
    }

    @Transactional(readOnly = true)
    public List<StrengthLiftRank> strengthLifts(User user) {
        Map<LiftKey, Double> bestByLift = new EnumMap<>(LiftKey.class);
        for (Object[] row : workoutSets.bestEstimatedLiftsByUserId(user.getId())) {
            LiftKey lift = row[0] instanceof LiftKey key ? key : LiftKey.valueOf(row[0].toString());
            bestByLift.put(lift, ((Number) row[1]).doubleValue());
        }

        return List.of(LiftKey.BENCH, LiftKey.SQUAT, LiftKey.DEADLIFT).stream()
                .map(lift -> strengthLiftRank(lift, bestByLift.get(lift), user))
                .toList();
    }

    private StrengthLiftRank strengthLiftRank(LiftKey lift, Double oneRm, User user) {
        String name = switch (lift) {
            case BENCH -> "Press de banca";
            case SQUAT -> "Sentadilla con barra";
            case DEADLIFT -> "Peso muerto";
        };
        Double bodyweight = user.getWeightKg();
        Double ratio = oneRm == null || bodyweight == null || bodyweight <= 0 ? null : oneRm / bodyweight;
        if (oneRm == null) {
            return new StrengthLiftRank(lift, name, null, ratio, null, null, null, null, 0,
                    null, null, "NO_LIFT_DATA");
        }
        if (bodyweight == null || bodyweight <= 0) {
            return new StrengthLiftRank(lift, name, oneRm, null, null, null, null, null, 0,
                    null, null, "MISSING_WEIGHT");
        }
        if (user.getBirthYear() == null || user.getStrengthReferenceSex() == null) {
            return new StrengthLiftRank(lift, name, oneRm, ratio, null, null, null, null, 0,
                    null, null, "MISSING_REFERENCE_PROFILE");
        }
        Optional<StrengthStandards.Benchmark> standard = strengthStandards.find(user.getStrengthReferenceSex(),
                user.getBirthYear(), bodyweight, lift, LocalDate.now(clock));
        if (standard.isEmpty()) {
            return new StrengthLiftRank(lift, name, oneRm, ratio, null, null, null, null, 0,
                    null, null, "NO_COHORT");
        }

        StrengthStandards.Benchmark benchmark = standard.get();
        double[] thresholds = benchmark.percentileThresholdsKg().stream().mapToDouble(Double::doubleValue).toArray();
        RankRules.RelativeStrengthGrade grade = RankRules.relativeStrengthGrade(oneRm, thresholds);
        String bodyweightBand = benchmark.bodyweightFromKg() >= 150
                ? "150+ kg"
                : benchmark.bodyweightFromKg() + "–" + (benchmark.bodyweightFromKg() + 9) + " kg";
        String referenceBand = benchmark.ageBand() + " años · " + bodyweightBand;
        return new StrengthLiftRank(lift, name, oneRm, ratio, grade.level(), grade.label(), grade.nextThresholdKg(),
                grade.nextThresholdKg() == null ? null : Math.max(0, grade.nextThresholdKg() - oneRm),
                grade.progressPct(), benchmark.sampleSize(), referenceBand, "AVAILABLE");
    }
}
