package com.berserkgym.gamification;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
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
    void oneRestDayIsProtectedByFreezer() {
        Streak s = new Streak(1L);
        StreakService.advance(s, D);
        StreakService.advance(s, D.plusDays(1));
        StreakService.advance(s, D.plusDays(3)); // falta el día 2 -> se gasta el congelador
        assertThat(s.getCurrentStreak()).isEqualTo(3);
        assertThat(s.getFreezesAvailable()).isZero();
        assertThat(s.getFreezeUsedOn()).isEqualTo(D.plusDays(2));
    }

    @Test
    void secondMissWithoutFreezerResetsStreakButKeepsRecord() {
        Streak s = new Streak(1L);
        StreakService.advance(s, D);
        StreakService.advance(s, D.plusDays(2)); // usa congelador
        StreakService.advance(s, D.plusDays(4)); // sin congelador -> reinicia
        assertThat(s.getCurrentStreak()).isEqualTo(1);
        assertThat(s.getBestStreak()).isEqualTo(2);
    }

    @Test
    void freezerRechargesAfterSevenActiveDays() {
        Streak s = new Streak(1L);
        StreakService.advance(s, D);
        StreakService.advance(s, D.plusDays(2)); // gasta congelador
        for (int i = 3; i <= 9; i++) {
            StreakService.advance(s, D.plusDays(i));
        }
        assertThat(s.getFreezesAvailable()).isEqualTo(1);
    }

    @Test
    void effectiveStreakDropsToZeroAfterTwoMissedDays() {
        Streak s = new Streak(1L);
        StreakService.advance(s, D);
        StreakService.advance(s, D.plusDays(1));
        assertThat(StreakService.effectiveCurrent(s, D.plusDays(2))).isEqualTo(2); // hoy aún puede entrenar
        assertThat(StreakService.effectiveCurrent(s, D.plusDays(3))).isEqualTo(2); // protegido por congelador
        assertThat(StreakService.effectiveCurrent(s, D.plusDays(4))).isZero();
    }
}
