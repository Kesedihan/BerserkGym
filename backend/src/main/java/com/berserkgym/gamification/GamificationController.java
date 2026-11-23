package com.berserkgym.gamification;

import com.berserkgym.common.ApiException;
import com.berserkgym.gamification.MedalService.Medal;
import com.berserkgym.gamification.RankService.MuscleRank;
import com.berserkgym.gamification.StreakService.StreakView;
import com.berserkgym.gamification.XpService.LevelInfo;
import com.berserkgym.security.AuthUser;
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
    private final Clock clock;

    public GamificationController(RankService ranks, StreakService streaks, MedalService medals, UserRepository users, Clock clock) {
        this.ranks = ranks;
        this.streaks = streaks;
        this.medals = medals;
        this.users = users;
        this.clock = clock;
    }

    public record RanksView(LevelInfo level, List<MuscleRank> muscles, List<RankService.StrengthLiftRank> strengthLifts,
                            List<Medal> medals, long medalsEarned) {}

    public record StreakPage(StreakView streak, YearMonth month, List<LocalDate> activeDays, LocalDate today) {}

    /** Pestaña "Rangos": nivel global, mapa de calor muscular y medallas (RF-09). */
    @GetMapping("/ranks/me")
    @Transactional(readOnly = true)
    public RanksView ranks(@AuthenticationPrincipal AuthUser me) {
        var user = users.findById(me.id()).orElseThrow(() -> ApiException.notFound("Usuario"));
        List<MuscleRank> muscles = ranks.ranks(user);
        List<RankService.StrengthLiftRank> strengthLifts = ranks.strengthLifts(user);
        List<Medal> list = medals.medals(me.id(), muscles);
        return new RanksView(LevelInfo.of(user.getXp()), muscles, strengthLifts, list,
                list.stream().filter(Medal::earned).count());
    }

    /** RF-10: racha actual, récord, congelador y calendario del mes. */
    @GetMapping("/streak/me")
    public StreakPage streak(@AuthenticationPrincipal AuthUser me, @RequestParam(required = false) YearMonth month) {
        YearMonth m = month != null ? month : YearMonth.now(clock);
        return new StreakPage(streaks.view(me.id()), m, streaks.calendar(me.id(), m), LocalDate.now(clock));
    }
}
