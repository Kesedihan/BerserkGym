package com.berserkgym.gamification;

import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.exercise.Exercise.LiftKey;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.notification.NotificationType;
import com.berserkgym.user.StrengthReferenceSex;
import com.berserkgym.user.User;
import com.berserkgym.workout.WorkoutSetRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** RF-09: progreso muscular por volumen y niveles relativos de los tres levantamientos patrón. */
@Service
public class RankService {

    private final MuscleProgressRepository progress;
    private final NotificationService notifications;
    private final Clock clock;
    private final WorkoutSetRepository workoutSets;
    private final StrengthStandards strengthStandards;

    public RankService(MuscleProgressRepository progress, NotificationService notifications, Clock clock,
                       WorkoutSetRepository workoutSets, StrengthStandards strengthStandards) {
        this.progress = progress;
        this.notifications = notifications;
        this.clock = clock;
        this.workoutSets = workoutSets;
        this.strengthStandards = strengthStandards;
    }

    public record RankUp(MuscleGroup muscle, int from, int to) {}

    public record MuscleRank(MuscleGroup muscle, int level, String tier, double totalVolumeKg, double bestOneRm,
                             Double nextLevelAt, Double remainingKg, int progressPct) {}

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
        Map<MuscleGroup, MuscleProgress> byMuscle = progress.findByUserId(user.getId()).stream()
                .collect(Collectors.toMap(MuscleProgress::getMuscleGroup, Function.identity()));
        return Arrays.stream(MuscleGroup.values()).filter(m -> m != MuscleGroup.CARDIO).map(m -> {
            MuscleProgress mp = byMuscle.get(m);
            double vol = mp == null ? 0 : mp.getTotalVolumeKg();
            int level = RankRules.muscleLevel(vol);
            Double next = RankRules.nextMuscleThreshold(level);
            double base = RankRules.MUSCLE_THRESHOLDS[level - 1];
            int pct = next == null ? 100 : (int) Math.round((vol - base) * 100 / (next - base));
            return new MuscleRank(m, level, RankRules.tier(level), vol, mp == null ? 0 : mp.getBestOneRm(), next,
                    next == null ? null : Math.max(0, next - vol), pct);
        }).toList();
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
