package com.berserkgym.leaderboard;

import com.berserkgym.leaderboard.LeaderboardService.Leaderboard;
import com.berserkgym.leaderboard.LeaderboardService.Period;
import com.berserkgym.leaderboard.LeaderboardService.Type;
import com.berserkgym.exercise.Exercise.LiftKey;
import com.berserkgym.security.AuthUser;
import java.time.YearMonth;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/leaderboards")
public class LeaderboardController {

    private final LeaderboardService service;

    public LeaderboardController(LeaderboardService service) {
        this.service = service;
    }

    @GetMapping("/{type}")
    public Leaderboard get(@AuthenticationPrincipal AuthUser me, @PathVariable Type type,
                           @RequestParam(defaultValue = "MONTH") Period period,
                           @RequestParam(defaultValue = "10") int limit,
                           @RequestParam(required = false) YearMonth month,
                           @RequestParam(required = false) LiftKey lift) {
        return service.get(me.id(), type, period, limit, month, lift);
    }
}
