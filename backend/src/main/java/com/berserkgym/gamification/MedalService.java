package com.berserkgym.gamification;

import com.berserkgym.challenge.ChallengeParticipantRepository;
import com.berserkgym.gamification.RankService.MuscleRank;
import com.berserkgym.social.FriendshipRepository;
import com.berserkgym.workout.WorkoutSessionRepository;
import java.util.List;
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

    public MedalService(WorkoutSessionRepository sessions, StreakService streaks, FriendshipRepository friendships,
                        ChallengeParticipantRepository participants) {
        this.sessions = sessions;
        this.streaks = streaks;
        this.friendships = friendships;
        this.participants = participants;
    }

    public record Medal(String code, String name, String description, String icon, double progress, double target,
                        boolean earned) {}

    private static Medal medal(String code, String name, String description, String icon, double progress, double target) {
        return new Medal(code, name, description, icon, Math.min(progress, target), target, progress >= target);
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

        return List.of(
                medal("FIRST_IRON", "Primer hierro", "Primer entreno", "dumbbell", workouts, 1),
                medal("UNSTOPPABLE", "Imparable", "5 días de racha", "flame", bestStreak, 5),
                medal("CENTURION", "Centurión", "100 entrenos", "shield", workouts, 100),
                medal("CONSTANCY", "Constancia", "10 entrenos", "calendar", workouts, 10),
                medal("ON_FIRE", "En llamas", "14 días de racha", "flame", bestStreak, 14),
                medal("IRON_MONTH", "Mes de hierro", "30 días de racha", "crown", bestStreak, 30),
                medal("TEN_TONS", "10 toneladas", "10.000 kg levantados", "weight", volume, 10_000),
                medal("TITAN", "Titán", "100.000 kg levantados", "mountain", volume, 100_000),
                medal("ELITE", "Élite", "Un músculo en nivel 4", "star", maxMuscle, 4),
                medal("BALANCE", "Equilibrio", "Todos los músculos en nivel 2", "scale", balanced, ranks.size()),
                medal("PACK", "Manada", "5 amigos", "users", friends, 5),
                medal("CHALLENGER", "Retador", "Completa un reto", "swords", challenges, 1));
    }
}
