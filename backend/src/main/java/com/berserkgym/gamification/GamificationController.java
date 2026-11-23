package com.berserkgym.gamification;

import com.berserkgym.common.ApiException;
import com.berserkgym.gamification.MedalService.Medal;
import com.berserkgym.gamification.RankService.MuscleRank;
import com.berserkgym.gamification.StreakService.StreakView;
import com.berserkgym.gamification.XpService.LevelInfo;
import com.berserkgym.security.AuthUser;
import com.berserkgym.social.Friendship;
import com.berserkgym.social.FriendshipRepository;
import com.berserkgym.user.UserRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class GamificationController {

    private final RankService ranks;
    private final StreakService streaks;
    private final MedalService medals;
    private final UserRepository users;
    private final FriendshipRepository friendships;
    private final Clock clock;

    public GamificationController(RankService ranks, StreakService streaks, MedalService medals, UserRepository users,
                                  FriendshipRepository friendships, Clock clock) {
        this.ranks = ranks;
        this.streaks = streaks;
        this.medals = medals;
        this.users = users;
        this.friendships = friendships;
        this.clock = clock;
    }

    public record RanksView(LevelInfo level, List<MuscleRank> muscles, RankService.OverallRank overallRank,
                            List<RankService.StrengthLiftRank> strengthLifts, List<Medal> medals, long medalsEarned) {}

    public record StreakPage(StreakView streak, YearMonth month, List<LocalDate> activeDays, LocalDate today) {}

    public record RankComparison(RankService.OverallRank mine, RankService.OverallRank friend,
                                 List<MuscleRank> myMuscles, List<MuscleRank> friendMuscles) {}

    /** Pestaña "Rangos": nivel global, mapa de calor muscular y medallas (RF-09). */
    @GetMapping("/ranks/me")
    @Transactional(readOnly = true)
    public RanksView ranks(@AuthenticationPrincipal AuthUser me) {
        var user = users.findById(me.id()).orElseThrow(() -> ApiException.notFound("Usuario"));
        RankService.RankProfile rankProfile = ranks.rankProfile(user);
        List<MuscleRank> muscles = rankProfile.muscles();
        List<RankService.StrengthLiftRank> strengthLifts = ranks.strengthLifts(user);
        List<Medal> list = medals.medals(me.id(), muscles);
        return new RanksView(LevelInfo.of(user.getXp()), muscles, rankProfile.overall(), strengthLifts, list,
                list.stream().filter(Medal::earned).count());
    }

    @GetMapping("/ranks/friends/{friendId}")
    @Transactional(readOnly = true)
    public RankComparison compareWithFriend(@AuthenticationPrincipal AuthUser me, @PathVariable Long friendId) {
        Friendship friendship = friendships.between(me.id(), friendId)
                .filter(f -> f.getStatus() == Friendship.Status.ACCEPTED)
                .orElseThrow(() -> ApiException.forbidden("Solo puedes comparar rangos con una amistad aceptada"));
        var friend = users.findById(friendship.other(me.id()).getId())
                .orElseThrow(() -> ApiException.notFound("Amigo"));
        var myUser = users.findById(me.id()).orElseThrow(() -> ApiException.notFound("Usuario"));
        RankService.RankProfile myProfile = ranks.rankProfile(myUser);
        RankService.RankProfile friendProfile = ranks.rankProfile(friend);
        return new RankComparison(myProfile.overall(), friendProfile.overall(),
                myProfile.muscles(), friendProfile.muscles());
    }

    /** RF-10: racha actual, récord, congelador y calendario del mes. */
    @GetMapping("/streak/me")
    public StreakPage streak(@AuthenticationPrincipal AuthUser me, @RequestParam(required = false) YearMonth month) {
        YearMonth m = month != null ? month : YearMonth.now(clock);
        return new StreakPage(streaks.view(me.id()), m, streaks.calendar(me.id(), m), LocalDate.now(clock));
    }
}
