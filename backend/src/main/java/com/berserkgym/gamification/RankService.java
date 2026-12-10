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

    private static final int MIN_RANK_COHORT_SIZE = 2;
    private static final int MIN_MUSCLE_COHORT_SIZE = 2;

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
                             String rankSublevel, Double percentile, int cohortSize, int rankProgressPct,
                             String comparisonSource) {}

    public record OverallRank(String name, String sublevel, Double percentile, Double topPercent,
                              int cohortSize, int progressPct, String status, String weightBand, String category) {}

    public record RankProfile(List<MuscleRank> muscles, OverallRank overall) {}

    private record MuscleStats(double volume, double bestOneRm) {}
    private record StrengthPercentile(double percentile, int sampleSize) {}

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
                    "Nuevo nivel de volumen muscular: " + what);
        }
        return ups;
    }

    @Transactional(readOnly = true)
    public List<MuscleRank> ranks(User user) {
        Map<MuscleGroup, MuscleProgress> ownProgress = progress.findByUserId(user.getId()).stream()
                .collect(Collectors.toMap(MuscleProgress::getMuscleGroup, Function.identity()));
        Map<MuscleGroup, MuscleStats> ownStats = muscleStats(workoutSets.muscleStatsByUserId(user.getId()));
        return MuscleGroup.rankableGroups().stream()
                .map(muscle -> muscleRank(muscle, ownProgress.get(muscle), ownStats.get(muscle), null, 0, "NONE"))
                .toList();
    }

    @Transactional(readOnly = true)
    public RankProfile rankProfile(User user) {
        Map<MuscleGroup, MuscleProgress> ownProgress = progress.findByUserId(user.getId()).stream()
                .collect(Collectors.toMap(MuscleProgress::getMuscleGroup, Function.identity()));
        Map<MuscleGroup, MuscleStats> ownStats = muscleStats(workoutSets.muscleStatsByUserId(user.getId()));
        Map<MuscleGroup, StrengthPercentile> standardPercentiles = standardMusclePercentiles(user);
        List<MuscleRank> baseRanks = MuscleGroup.rankableGroups().stream()
                .map(m -> {
                    StrengthPercentile standard = standardPercentiles.get(m);
                    return muscleRank(m, ownProgress.get(m), ownStats.get(m),
                            standard == null ? null : standard.percentile(),
                            standard == null ? 0 : standard.sampleSize(),
                            standard == null ? "NONE" : "OPENPOWERLIFTING");
                }).toList();

        if (user.getWeightKg() == null || user.getWeightKg() <= 0 || user.getStrengthReferenceSex() == null) {
            return new RankProfile(baseRanks, new OverallRank(null, null, null, null, 0, 0,
                    "MISSING_REFERENCE_PROFILE", null, null));
        }

        double minWeight = Math.min(150, Math.floor(user.getWeightKg() / 10) * 10);
        Double maxWeight = minWeight >= 150 ? null : minWeight + 10;
        String category = strengthStandards.category(user.getStrengthReferenceSex(), user.getBirthYear(),
                user.getWeightKg(), LocalDate.now(clock)).orElse(null);
        List<User> cohort = users.findRankCohort(user.getStrengthReferenceSex(), minWeight, maxWeight);
        List<Long> cohortIds = cohort.stream().map(User::getId).toList();
        if (cohort.size() < MIN_RANK_COHORT_SIZE) {
            return new RankProfile(baseRanks, new OverallRank(null, null, null, null, 0, 0, "NO_COHORT",
                    weightBand(minWeight), category));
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
        for (Object[] row : workoutSets.bestMuscleLiftsByUsers(cohortIds)) {
            Long id = ((Number) row[0]).longValue();
            MuscleGroup muscle = row[1] instanceof MuscleGroup group
                    ? group : MuscleGroup.valueOf(row[1].toString());
            double relative = ((Number) row[2]).doubleValue() / bodyweights.get(id);
            peakScores.get(id).merge(muscle, relative, Math::max);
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
            for (MuscleGroup muscle : MuscleGroup.rankableGroups()) {
                double peak = peakScores.get(id).getOrDefault(muscle, 0.0);
                double recent = recentScores.get(id).getOrDefault(muscle, 0.0);
                groupScores.put(muscle, Math.max(peak * 0.85, peak * 0.4 + recent * 0.6));
            }
            scores.put(id, groupScores);
        }

        EnumMap<MuscleGroup, List<Double>> cohortScores = new EnumMap<>(MuscleGroup.class);
        for (MuscleGroup muscle : MuscleGroup.rankableGroups()) {
            cohortScores.put(muscle, scores.values().stream().map(s -> s.get(muscle)).toList());
        }
        EnumMap<MuscleGroup, Double> percentilesByUser = new EnumMap<>(MuscleGroup.class);
        EnumMap<MuscleGroup, Integer> samplesByMuscle = new EnumMap<>(MuscleGroup.class);
        EnumMap<MuscleGroup, String> sourcesByMuscle = new EnumMap<>(MuscleGroup.class);
        for (MuscleGroup muscle : cohortScores.keySet()) {
            double ownScore = scores.get(user.getId()).get(muscle);
            List<Double> comparableScores = cohortScores.get(muscle).stream()
                    .filter(score -> score != null && score > 0)
                    .toList();
            Double localPercentile = ownScore > 0 && comparableScores.size() >= MIN_MUSCLE_COHORT_SIZE
                    ? RankRules.percentileRank(comparableScores, ownScore) : null;
            StrengthPercentile standard = standardPercentiles.get(muscle);
            if (standard != null && (localPercentile == null || standard.percentile() > localPercentile)) {
                percentilesByUser.put(muscle, standard.percentile());
                samplesByMuscle.put(muscle, standard.sampleSize());
                sourcesByMuscle.put(muscle, "OPENPOWERLIFTING");
            } else if (localPercentile != null) {
                percentilesByUser.put(muscle, localPercentile);
                samplesByMuscle.put(muscle, comparableScores.size());
                sourcesByMuscle.put(muscle, "LOCAL_COHORT");
            }
        }
        if (percentilesByUser.isEmpty()) {
            return new RankProfile(baseRanks, new OverallRank(null, null, null, null, 0, 0, "NO_RANK_DATA",
                    weightBand(minWeight), category));
        }

        List<MuscleRank> rankedMuscles = MuscleGroup.rankableGroups().stream()
                .map(m -> muscleRank(m, ownProgress.get(m), ownStats.get(m), percentilesByUser.get(m),
                        samplesByMuscle.getOrDefault(m, 0), sourcesByMuscle.getOrDefault(m, "NONE")))
                .toList();
        double overallPercentile = percentilesByUser.values().stream()
                .mapToDouble(Double::doubleValue)
                .average().orElse(0);
        RankRules.PercentileRank overall = RankRules.percentileRank(overallPercentile);
        OverallRank global = new OverallRank(overall.name(), overall.sublevel(), overallPercentile,
                Math.max(0, 100 - overallPercentile), cohort.size(), overall.progressPct(), "AVAILABLE",
                weightBand(minWeight), category);
        return new RankProfile(rankedMuscles, global);
    }

    /**
     * Calcula rangos globales para una lista de amistades: cargas medidas y actividad de cohorte
     * se consultan en lotes, y las cohortes se reutilizan para usuarios con la misma referencia.
     */
    @Transactional(readOnly = true)
    public Map<Long, OverallRank> overallRanks(Collection<User> targets) {
        if (targets.isEmpty()) return Map.of();
        List<User> eligible = targets.stream().filter(user -> user.getId() != null).toList();
        if (eligible.isEmpty()) return Map.of();

        Map<RankCohortKey, List<User>> targetsByCohort = new HashMap<>();
        for (User user : eligible) {
            if (user.getWeightKg() == null || user.getWeightKg() <= 0 || user.getStrengthReferenceSex() == null) continue;
            targetsByCohort.computeIfAbsent(cohortKey(user), ignored -> new ArrayList<>()).add(user);
        }

        Map<RankCohortKey, List<User>> cohorts = new HashMap<>();
        Map<RankCohortKey, EnumMap<MuscleGroup, List<Double>>> scoresByCohort = new HashMap<>();
        Map<Long, User> cohortUsers = new HashMap<>();
        for (RankCohortKey key : targetsByCohort.keySet()) {
            List<User> cohort = users.findRankCohort(key.sex(), key.minWeight(), key.maxWeight());
            cohorts.put(key, cohort);
            cohort.forEach(user -> cohortUsers.put(user.getId(), user));
        }

        List<Long> cohortIds = List.copyOf(cohortUsers.keySet());
        Map<Long, EnumMap<MuscleGroup, Double>> peakScores = new HashMap<>();
        Map<Long, EnumMap<MuscleGroup, Double>> recentScores = new HashMap<>();
        cohortIds.forEach(id -> {
            peakScores.put(id, new EnumMap<>(MuscleGroup.class));
            recentScores.put(id, new EnumMap<>(MuscleGroup.class));
        });
        if (!cohortIds.isEmpty()) {
            for (MuscleProgress mp : progress.findByUserIdsWithUsers(cohortIds)) {
                Long userId = mp.getUser().getId();
                Double bodyweight = cohortUsers.get(userId).getWeightKg();
                if (bodyweight != null && bodyweight > 0) {
                    peakScores.get(userId).put(mp.getMuscleGroup(),
                            Math.max(mp.getBestRelativeStrength(), mp.getBestOneRm() / bodyweight));
                }
            }
            for (Object[] row : workoutSets.bestMuscleLiftsByUsers(cohortIds)) {
                addRelativeLift(peakScores, cohortUsers, row);
            }
            Instant recentFrom = clock.instant().minus(Duration.ofDays(90));
            for (Object[] row : workoutSets.bestMuscleLiftsSince(cohortIds, recentFrom)) {
                addRelativeLift(recentScores, cohortUsers, row);
            }
        }

        List<Long> targetIds = eligible.stream().map(User::getId).toList();
        Map<Long, EnumMap<LiftKey, Double>> estimatedLifts = new HashMap<>();
        for (Object[] row : workoutSets.bestEstimatedLiftsByUsers(targetIds)) {
            Long userId = ((Number) row[0]).longValue();
            LiftKey lift = row[1] instanceof LiftKey key ? key : LiftKey.valueOf(row[1].toString());
            estimatedLifts.computeIfAbsent(userId, ignored -> new EnumMap<>(LiftKey.class))
                    .put(lift, ((Number) row[2]).doubleValue());
        }

        Map<Long, OverallRank> result = new HashMap<>();
        for (User user : eligible) {
            if (user.getWeightKg() == null || user.getWeightKg() <= 0 || user.getStrengthReferenceSex() == null) {
                result.put(user.getId(), unavailableOverall("MISSING_REFERENCE_PROFILE", null, null));
                continue;
            }

            RankCohortKey key = cohortKey(user);
            String category = strengthStandards.category(user.getStrengthReferenceSex(), user.getBirthYear(),
                    user.getWeightKg(), LocalDate.now(clock)).orElse(null);
            List<User> cohort = cohorts.getOrDefault(key, List.of());
            if (cohort.size() < MIN_RANK_COHORT_SIZE || !cohortUsers.containsKey(user.getId())) {
                result.put(user.getId(), unavailableOverall("NO_COHORT", key.minWeight(), category));
                continue;
            }
            EnumMap<MuscleGroup, List<Double>> cohortScores = scoresByCohort.computeIfAbsent(key, ignored -> {
                EnumMap<MuscleGroup, List<Double>> scores = new EnumMap<>(MuscleGroup.class);
                for (MuscleGroup muscle : MuscleGroup.rankableGroups()) {
                    scores.put(muscle, cohort.stream().map(candidate -> {
                        double candidatePeak = peakScores.get(candidate.getId()).getOrDefault(muscle, 0.0);
                        double candidateRecent = recentScores.get(candidate.getId()).getOrDefault(muscle, 0.0);
                        return Math.max(candidatePeak * 0.85, candidatePeak * 0.4 + candidateRecent * 0.6);
                    }).filter(score -> score > 0).toList());
                }
                return scores;
            });

            Map<MuscleGroup, Double> percentiles = new EnumMap<>(MuscleGroup.class);
            for (MuscleGroup muscle : MuscleGroup.rankableGroups()) {
                double peak = peakScores.get(user.getId()).getOrDefault(muscle, 0.0);
                double recent = recentScores.get(user.getId()).getOrDefault(muscle, 0.0);
                double ownScore = Math.max(peak * 0.85, peak * 0.4 + recent * 0.6);
                List<Double> comparableScores = cohortScores.get(muscle);
                Double localPercentile = ownScore > 0 && comparableScores.size() >= MIN_MUSCLE_COHORT_SIZE
                        ? RankRules.percentileRank(comparableScores, ownScore) : null;
                Double standardPercentile = standardPercentile(user, muscle, estimatedLifts.get(user.getId()));
                if (standardPercentile != null && (localPercentile == null || standardPercentile > localPercentile)) {
                    percentiles.put(muscle, standardPercentile);
                } else if (localPercentile != null) {
                    percentiles.put(muscle, localPercentile);
                }
            }

            if (percentiles.isEmpty()) {
                result.put(user.getId(), unavailableOverall("NO_RANK_DATA", key.minWeight(), category));
                continue;
            }
            double percentile = percentiles.values().stream().mapToDouble(Double::doubleValue).average().orElse(0);
            RankRules.PercentileRank rank = RankRules.percentileRank(percentile);
            result.put(user.getId(), new OverallRank(rank.name(), rank.sublevel(), percentile,
                    Math.max(0, 100 - percentile), cohort.size(), rank.progressPct(), "AVAILABLE",
                    weightBand(key.minWeight()), category));
        }
        return Map.copyOf(result);
    }

    private record RankCohortKey(StrengthReferenceSex sex, double minWeight, Double maxWeight) {}

    private RankCohortKey cohortKey(User user) {
        double minWeight = Math.min(150, Math.floor(user.getWeightKg() / 10) * 10);
        return new RankCohortKey(user.getStrengthReferenceSex(), minWeight,
                minWeight >= 150 ? null : minWeight + 10);
    }

    private static void addRelativeLift(Map<Long, EnumMap<MuscleGroup, Double>> scores,
                                        Map<Long, User> cohortUsers, Object[] row) {
        Long userId = ((Number) row[0]).longValue();
        MuscleGroup muscle = row[1] instanceof MuscleGroup group
                ? group : MuscleGroup.valueOf(row[1].toString());
        Double bodyweight = cohortUsers.get(userId).getWeightKg();
        if (bodyweight != null && bodyweight > 0) {
            scores.get(userId).merge(muscle, ((Number) row[2]).doubleValue() / bodyweight, Math::max);
        }
    }

    private Double standardPercentile(User user, MuscleGroup muscle, Map<LiftKey, Double> lifts) {
        if (lifts == null || user.getBirthYear() == null || user.getStrengthReferenceSex() == null) return null;
        LiftKey lift = switch (muscle) {
            case CHEST -> LiftKey.BENCH;
            case GLUTES -> LiftKey.DEADLIFT;
            case QUADRICEPS -> LiftKey.SQUAT;
            default -> null;
        };
        if (lift == null) return null;
        Double estimatedOneRm = lifts.get(lift);
        if (estimatedOneRm == null) return null;
        return strengthStandards.find(user.getStrengthReferenceSex(), user.getBirthYear(), user.getWeightKg(),
                lift, LocalDate.now(clock))
                .map(benchmark -> RankRules.percentileFromThresholds(estimatedOneRm,
                        benchmark.percentileThresholdsKg().stream().mapToDouble(Double::doubleValue).toArray()))
                .orElse(null);
    }

    private OverallRank unavailableOverall(String status, Double minWeight, String category) {
        return new OverallRank(null, null, null, null, 0, 0, status,
                minWeight == null ? null : weightBand(minWeight), category);
    }

    private Map<MuscleGroup, MuscleStats> muscleStats(List<Object[]> rows) {
        Map<MuscleGroup, MuscleStats> result = new EnumMap<>(MuscleGroup.class);
        for (Object[] row : rows) {
            MuscleGroup muscle = row[0] instanceof MuscleGroup group
                    ? group : MuscleGroup.valueOf(row[0].toString());
            result.put(muscle, new MuscleStats(((Number) row[1]).doubleValue(), ((Number) row[2]).doubleValue()));
        }
        return result;
    }

    private Map<MuscleGroup, StrengthPercentile> standardMusclePercentiles(User user) {
        if (user.getWeightKg() == null || user.getWeightKg() <= 0 || user.getBirthYear() == null
                || user.getStrengthReferenceSex() == null) {
            return Map.of();
        }
        Map<LiftKey, Double> lifts = new EnumMap<>(LiftKey.class);
        for (Object[] row : workoutSets.bestEstimatedLiftsByUserId(user.getId())) {
            LiftKey lift = row[0] instanceof LiftKey key ? key : LiftKey.valueOf(row[0].toString());
            lifts.put(lift, ((Number) row[1]).doubleValue());
        }
        Map<MuscleGroup, LiftKey> referenceLifts = Map.of(
                MuscleGroup.CHEST, LiftKey.BENCH,
                MuscleGroup.GLUTES, LiftKey.DEADLIFT,
                MuscleGroup.QUADRICEPS, LiftKey.SQUAT);
        Map<MuscleGroup, StrengthPercentile> result = new EnumMap<>(MuscleGroup.class);
        for (Map.Entry<MuscleGroup, LiftKey> entry : referenceLifts.entrySet()) {
            Double value = lifts.get(entry.getValue());
            if (value == null) continue;
            strengthStandards.find(user.getStrengthReferenceSex(), user.getBirthYear(), user.getWeightKg(),
                    entry.getValue(), LocalDate.now(clock)).ifPresent(benchmark -> {
                        double[] thresholds = benchmark.percentileThresholdsKg().stream()
                                .mapToDouble(Double::doubleValue).toArray();
                        result.put(entry.getKey(), new StrengthPercentile(
                                RankRules.percentileFromThresholds(value, thresholds), benchmark.sampleSize()));
                    });
        }
        return result;
    }

    private MuscleRank muscleRank(MuscleGroup muscle, MuscleProgress mp, MuscleStats stats,
                                  Double percentile, int cohortSize, String comparisonSource) {
        double volume = stats != null ? stats.volume() : mp == null ? 0 : mp.getTotalVolumeKg();
        double bestOneRm = stats != null ? stats.bestOneRm() : mp == null ? 0 : mp.getBestOneRm();
        int level = RankRules.muscleLevel(volume);
        Double next = RankRules.nextMuscleThreshold(level);
        double base = RankRules.MUSCLE_THRESHOLDS[level - 1];
        int progressPct = next == null ? 100 : (int) Math.round((volume - base) * 100 / (next - base));
        RankRules.PercentileRank rank = percentile == null ? null : RankRules.percentileRank(percentile);
        return new MuscleRank(muscle, level, RankRules.tier(level), volume, bestOneRm, next,
                next == null ? null : Math.max(0, next - volume), progressPct, rank == null ? null : rank.name(),
                rank == null ? null : rank.sublevel(), percentile, cohortSize, rank == null ? 0 : rank.progressPct(),
                comparisonSource);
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
