package com.berserkgym.user;

import com.berserkgym.gamification.RankService;
import com.berserkgym.gamification.StreakService;
import com.berserkgym.gamification.XpService.LevelInfo;
import com.berserkgym.social.FollowRepository;
import com.berserkgym.social.Friendship;
import com.berserkgym.social.FriendshipRepository;
import com.berserkgym.workout.WorkoutService;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProfileService {

    private final UserRepository users;
    private final BodyWeightLogRepository weights;
    private final FriendshipRepository friendships;
    private final FollowRepository follows;
    private final WorkoutService workouts;
    private final RankService ranks;
    private final StreakService streaks;
    private final Clock clock;

    public ProfileService(UserRepository users, BodyWeightLogRepository weights, FriendshipRepository friendships,
                          FollowRepository follows, WorkoutService workouts, RankService ranks, StreakService streaks,
                          Clock clock) {
        this.users = users;
        this.weights = weights;
        this.friendships = friendships;
        this.follows = follows;
        this.workouts = workouts;
        this.ranks = ranks;
        this.streaks = streaks;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PublicProfileView profile(Long profileId, Long viewerId) {
        User user = athlete(profileId);
        boolean friends = friendships.between(viewerId, profileId)
                .map(friendship -> friendship.getStatus() == Friendship.Status.ACCEPTED).orElse(false);
        return new PublicProfileView(UserSummary.of(user), LevelInfo.of(user.getXp()), workouts.count(profileId),
                friendships.friendIds(profileId).size(), follows.countByFollowedId(profileId),
                follows.countByFollowerId(profileId), user.getWeightKg(), user.getCreatedAt(),
                user.getStrengthReferenceSex(), follows.existsByFollowerIdAndFollowedId(viewerId, profileId), friends);
    }

    @Transactional(readOnly = true)
    public MeController.WeightSeries weight(Long profileId, int months) {
        User user = athlete(profileId);
        LocalDate from = LocalDate.now(clock).minusMonths(Math.max(1, Math.min(months, 36)));
        List<MeController.WeightPoint> points = weights
                .findByUserIdAndLoggedOnGreaterThanEqualOrderByLoggedOnAsc(profileId, from).stream()
                .map(weight -> new MeController.WeightPoint(weight.getLoggedOn(), weight.getWeightKg())).toList();
        Double initial = weights.findFirstByUserIdOrderByLoggedOnAsc(profileId)
                .map(BodyWeightLog::getWeightKg).orElse(null);
        Double current = user.getWeightKg();
        Double change = initial == null || current == null ? null : Math.round((current - initial) * 10) / 10.0;
        return new MeController.WeightSeries(points, initial, current, change, null,
                points.isEmpty() ? null : points.getLast().date());
    }

    @Transactional(readOnly = true)
    public PublicRanksView ranks(Long profileId) {
        User user = athlete(profileId);
        RankService.RankProfile profile = ranks.rankProfile(user);
        return new PublicRanksView(LevelInfo.of(user.getXp()), profile.muscles(), profile.overall(),
                ranks.strengthLifts(user));
    }

    @Transactional(readOnly = true)
    public List<LocalDate> attendance(Long profileId, int months) {
        athlete(profileId);
        LocalDate today = LocalDate.now(clock);
        return streaks.activeDaysBetween(profileId, today.minusMonths(Math.max(1, Math.min(months, 24))), today);
    }

    @Transactional(readOnly = true)
    public void requireAthlete(Long profileId) {
        athlete(profileId);
    }

    private User athlete(Long profileId) {
        return users.findById(profileId).filter(User::isEnabled)
                .filter(User::hasAthleteAccess).orElseThrow(() -> com.berserkgym.common.ApiException.notFound("Perfil"));
    }

    public record PublicProfileView(UserSummary user, LevelInfo level, long totalWorkouts, long friends,
                                    long followers, long following, Double weightKg, java.time.Instant memberSince,
                                    StrengthReferenceSex strengthReferenceSex,
                                    boolean followedByMe, boolean friendsWithMe) {}

    public record PublicRanksView(LevelInfo level, List<RankService.MuscleRank> muscles,
                                  RankService.OverallRank overallRank,
                                  List<RankService.StrengthLiftRank> strengthLifts) {}
}
