package com.berserkgym.gamification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.berserkgym.user.User;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class StreakServiceTest {

    private static final LocalDate D = LocalDate.of(2026, 10, 1);

    @Test
    void consecutiveDaysIncreaseStreakAndRecord() {
        Streak s = new Streak(1L);
        for (int i = 0; i < 5; i++) {
            StreakService.advance(s, D.plusDays(i));
        }
        assertThat(s.getCurrentStreak()).isEqualTo(5);
        assertThat(s.getBestStreak()).isEqualTo(5);
    }

    @Test
    void sameDayCountsOnce() {
        Streak s = new Streak(1L);
        StreakService.advance(s, D);
        StreakService.advance(s, D);
        assertThat(s.getCurrentStreak()).isEqualTo(1);
    }

    @Test
    void repeatedActivityOnSameDatePersistsOnlyOneActivityDay() {
        StreakRepository streaks = mock(StreakRepository.class);
        ActivityDayRepository days = mock(ActivityDayRepository.class);
        User user = new User();
        user.setId(1L);
        Streak streak = new Streak(1L);
        when(streaks.findById(1L)).thenReturn(Optional.of(streak));
        when(days.existsByUserIdAndActivityDate(1L, D)).thenReturn(false, true);
        StreakService service = new StreakService(streaks, days,
                Clock.fixed(D.atStartOfDay().toInstant(ZoneOffset.UTC), ZoneOffset.UTC));

        service.recordActivity(user, D, ActivityDay.Source.WORKOUT);
        service.recordActivity(user, D, ActivityDay.Source.ACCESS);

        verify(days, times(1)).save(any(ActivityDay.class));
        assertThat(streak.getCurrentStreak()).isEqualTo(1);
        assertThat(streak.getBestStreak()).isEqualTo(1);
    }

    @Test
    void twoWeekendRestDaysKeepTheStreakAndResetOnMonday() {
        Streak s = new Streak(1L);
        LocalDate friday = LocalDate.of(2026, 10, 2);
        StreakService.advance(s, friday);
        StreakService.advance(s, friday.plusDays(3));
        assertThat(s.getCurrentStreak()).isEqualTo(4);
        assertThat(s.getRestDaysAvailable()).isEqualTo(2);
        assertThat(s.getRestWeekStart()).isEqualTo(LocalDate.of(2026, 10, 5));
    }

    @Test
    void twoRestDaysInOneWeekKeepStreakAndUseWeeklyAllowance() {
        Streak s = new Streak(1L);
        LocalDate monday = LocalDate.of(2026, 10, 5);
        StreakService.advance(s, monday);
        StreakService.advance(s, monday.plusDays(3)); // descansa martes y miércoles
        assertThat(s.getCurrentStreak()).isEqualTo(4);
        assertThat(s.getRestDaysAvailable()).isZero();
    }

    @Test
    void thirdRestDayInSameWeekResetsTheStreak() {
        Streak s = new Streak(1L);
        LocalDate monday = LocalDate.of(2026, 10, 5);
        StreakService.advance(s, monday);
        StreakService.advance(s, monday.plusDays(4)); // descansa martes, miércoles y jueves
        assertThat(s.getCurrentStreak()).isEqualTo(1);
        assertThat(s.getBestStreak()).isEqualTo(1);
        assertThat(s.getRestDaysAvailable()).isZero();
    }

    @Test
    void weeklyRestAllowanceResetsAtStartOfNewWeek() {
        Streak s = new Streak(1L);
        LocalDate friday = LocalDate.of(2026, 10, 2);
        StreakService.advance(s, friday);
        StreakService.advance(s, friday.plusDays(3)); // descansa sábado y domingo
        StreakService.advance(s, friday.plusDays(5)); // descansa el martes de la semana siguiente
        assertThat(s.getCurrentStreak()).isEqualTo(6);
        assertThat(s.getRestDaysAvailable()).isEqualTo(1);
    }

    @Test
    void effectiveStreakAllowsTwoRestDaysButExpiresAfterThirdMissInSameWeek() {
        Streak s = new Streak(1L);
        LocalDate monday = LocalDate.of(2026, 10, 5);
        StreakService.advance(s, monday);
        assertThat(StreakService.effectiveCurrent(s, monday.plusDays(3))).isEqualTo(1);
        assertThat(StreakService.effectiveCurrent(s, monday.plusDays(4))).isEqualTo(0);
    }

    @Test
    void viewReportsRemainingRestDaysForTheCurrentWeek() {
        Streak streak = new Streak(1L);
        LocalDate monday = LocalDate.of(2026, 10, 5);
        StreakService.advance(streak, monday);
        Clock clock = Clock.fixed(monday.plusDays(2).atStartOfDay(ZoneOffset.UTC).toInstant(), ZoneOffset.UTC);
        StreakService service = new StreakService(mock(StreakRepository.class), mock(ActivityDayRepository.class), clock);

        assertThat(service.view(streak).restDaysAvailable()).isEqualTo(1);
        assertThat(service.view(streak).restDaysUsedThisWeek()).isEqualTo(1);
        assertThat(service.view(streak).current()).isEqualTo(1);
    }
}
