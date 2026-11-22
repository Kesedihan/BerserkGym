package com.berserkgym.gamification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import org.junit.jupiter.api.Test;

class RankRulesTest {

    @Test
    void muscleLevelFollowsThresholds() {
        assertThat(RankRules.muscleLevel(0)).isEqualTo(1);
        assertThat(RankRules.muscleLevel(4_999)).isEqualTo(1);
        assertThat(RankRules.muscleLevel(5_000)).isEqualTo(2);
        assertThat(RankRules.muscleLevel(40_000)).isEqualTo(4);
        assertThat(RankRules.muscleLevel(10_000_000)).isEqualTo(RankRules.MUSCLE_THRESHOLDS.length);
        assertThat(RankRules.nextMuscleThreshold(RankRules.MUSCLE_THRESHOLDS.length)).isNull();
    }

    @Test
    void tiersMatchHeatmapLegend() {
        assertThat(RankRules.tier(2)).isEqualTo("BASE");
        assertThat(RankRules.tier(3)).isEqualTo("STRENGTH");
        assertThat(RankRules.tier(4)).isEqualTo("ELITE");
    }

    @Test
    void epleyOneRepMax() {
        assertThat(RankRules.estimatedOneRm(100, 1)).isEqualTo(100);
        assertThat(RankRules.estimatedOneRm(100, 5)).isCloseTo(116.67, within(0.01));
        assertThat(RankRules.estimatedOneRm(0, 10)).isZero();
    }

    @Test
    void globalLevelAndTitle() {
        assertThat(RankRules.globalLevel(640)).isEqualTo(1);
        assertThat(RankRules.globalLevel(3_640)).isEqualTo(4);
        assertThat(RankRules.title(4)).isEqualTo("Guerrero");
        assertThat(RankRules.title(1)).isEqualTo("Novato");
    }
}
