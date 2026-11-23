package com.berserkgym.leaderboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.berserkgym.exercise.Exercise.LiftKey;
import com.berserkgym.gamification.ActivityDayRepository;
import com.berserkgym.gamification.StreakRepository;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.workout.WorkoutSessionRepository;
import com.berserkgym.workout.WorkoutSetRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class LeaderboardServiceTest {

    @Mock UserRepository users;
    @Mock WorkoutSetRepository sets;
    @Mock WorkoutSessionRepository sessions;
    @Mock StreakRepository streaks;
    @Mock ActivityDayRepository days;

    private LeaderboardService service;

    @BeforeEach
    void setUp() {
        service = new LeaderboardService(users, sets, sessions, streaks, days,
                Clock.fixed(Instant.parse("2026-01-15T12:00:00Z"), ZoneOffset.UTC));
        when(users.findByRoleInAndEnabledTrue(List.of(Role.USER, Role.TRAINER)))
                .thenReturn(List.of(athlete(1L, "Luz"), athlete(2L, "Sol")));
    }

    @Test
    void filtersStrengthBoardToTheSelectedLiftWhileKeepingTotalAvailable() {
        when(sets.bestLiftsBetween(any(), any())).thenReturn(List.<Object[]>of(
                new Object[]{1L, LiftKey.BENCH, 150.0},
                new Object[]{1L, LiftKey.SQUAT, 220.0},
                new Object[]{1L, LiftKey.DEADLIFT, 250.0},
                new Object[]{2L, LiftKey.BENCH, 100.0},
                new Object[]{2L, LiftKey.SQUAT, 180.0},
                new Object[]{2L, LiftKey.DEADLIFT, 200.0}));

        var bench = service.get(1L, LeaderboardService.Type.STRENGTH, LeaderboardService.Period.MONTH,
                10, YearMonth.of(2026, 1), LiftKey.BENCH);
        var squat = service.get(1L, LeaderboardService.Type.STRENGTH, LeaderboardService.Period.MONTH,
                10, YearMonth.of(2026, 1), LiftKey.SQUAT);
        var deadlift = service.get(1L, LeaderboardService.Type.STRENGTH, LeaderboardService.Period.MONTH,
                10, YearMonth.of(2026, 1), LiftKey.DEADLIFT);
        var total = service.get(1L, LeaderboardService.Type.STRENGTH, LeaderboardService.Period.MONTH,
                10, YearMonth.of(2026, 1), null);

        assertThat(bench.top()).extracting(LeaderboardService.Entry::value).containsExactly(150.0, 100.0);
        assertThat(bench.lift()).isEqualTo(LiftKey.BENCH);
        assertThat(squat.top()).extracting(LeaderboardService.Entry::value).containsExactly(220.0, 180.0);
        assertThat(deadlift.top()).extracting(LeaderboardService.Entry::value).containsExactly(250.0, 200.0);
        assertThat(total.top()).extracting(LeaderboardService.Entry::value).containsExactly(620.0, 480.0);
        assertThat(total.lift()).isNull();
    }

    @Test
    void usesSelectedPastMonthAsTheVolumeArchiveRange() {
        when(sessions.volumeByUserBetween(any(), any())).thenReturn(List.<Object[]>of(new Object[]{1L, 12_500.0}));

        var result = service.get(1L, LeaderboardService.Type.VOLUME, LeaderboardService.Period.MONTH,
                10, YearMonth.of(2025, 11), null);

        ArgumentCaptor<Instant> from = ArgumentCaptor.forClass(Instant.class);
        ArgumentCaptor<Instant> to = ArgumentCaptor.forClass(Instant.class);
        verify(sessions).volumeByUserBetween(from.capture(), to.capture());
        assertThat(from.getValue()).isEqualTo(Instant.parse("2025-11-01T00:00:00Z"));
        assertThat(to.getValue()).isEqualTo(Instant.parse("2025-12-01T00:00:00Z"));
        assertThat(result.month()).isEqualTo(YearMonth.of(2025, 11));
        assertThat(result.top().getFirst().value()).isEqualTo(12_500.0);
    }

    private User athlete(Long id, String nickname) {
        User user = new User();
        user.setId(id);
        user.setFullName(nickname);
        user.setNickname(nickname);
        user.setRole(Role.USER);
        return user;
    }
}
