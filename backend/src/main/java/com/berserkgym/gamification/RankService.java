package com.berserkgym.gamification;

import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.notification.NotificationType;
import com.berserkgym.user.User;
import java.time.Clock;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** RF-09: rango de fuerza por grupo muscular a partir del volumen histórico levantado. */
@Service
public class RankService {

    private final MuscleProgressRepository progress;
    private final NotificationService notifications;
    private final Clock clock;

    public RankService(MuscleProgressRepository progress, NotificationService notifications, Clock clock) {
        this.progress = progress;
        this.notifications = notifications;
        this.clock = clock;
    }

    public record RankUp(MuscleGroup muscle, int from, int to) {}

    public record MuscleRank(MuscleGroup muscle, int level, String tier, double totalVolumeKg, double bestOneRm,
                             Double nextLevelAt, Double remainingKg, int progressPct) {}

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
            notifications.notify(user, NotificationType.RANK_UP, "¡Rango superado!", "Nuevo nivel muscular: " + what, false);
        }
        return ups;
    }

    @Transactional(readOnly = true)
    public List<MuscleRank> ranks(Long userId) {
        Map<MuscleGroup, MuscleProgress> byMuscle = progress.findByUserId(userId).stream()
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
}
