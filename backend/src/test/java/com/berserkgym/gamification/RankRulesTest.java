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
    void relativeStrengthLevelsFollowTheCompetitionPercentiles() {
        double[] thresholds = {80, 100, 120, 140};
        assertThat(RankRules.relativeStrengthGrade(79, thresholds).level()).isEqualTo(1);
        assertThat(RankRules.relativeStrengthGrade(80, thresholds).level()).isEqualTo(2);
        assertThat(RankRules.relativeStrengthGrade(100, thresholds).level()).isEqualTo(3);
        assertThat(RankRules.relativeStrengthGrade(120, thresholds).level()).isEqualTo(4);
        assertThat(RankRules.relativeStrengthGrade(140, thresholds).level()).isEqualTo(5);
        assertThat(RankRules.relativeStrengthGrade(110, thresholds).progressPct()).isEqualTo(50);
        assertThat(RankRules.relativeStrengthGrade(140, thresholds).nextThresholdKg()).isNull();
    }

    @Test
    void convertsRealStrengthThresholdsToAComparablePercentile() {
        double[] thresholds = {80, 100, 120, 140};
        assertThat(RankRules.percentileFromThresholds(80, thresholds)).isEqualTo(20);
        assertThat(RankRules.percentileFromThresholds(110, thresholds)).isEqualTo(65);
        assertThat(RankRules.percentileFromThresholds(200, thresholds)).isEqualTo(95);
        assertThat(RankRules.percentileFromThresholds(0, thresholds)).isZero();
        assertThat(RankRules.percentileFromThresholds(100, new double[]{80, 100, 100, 140})).isEqualTo(80);
    }

    @Test
    void mapsApprovedPercentileBandsAndSublevels() {
        assertThat(RankRules.percentileRank(10).title()).isEqualTo("Hierro I");
        assertThat(RankRules.percentileRank(39).title()).isEqualTo("Hierro III");
        assertThat(RankRules.percentileRank(40).title()).isEqualTo("Bronce I");
        assertThat(RankRules.percentileRank(99.5).title()).isEqualTo("Campeón I");
        assertThat(RankRules.percentileRank(99.9).title()).isEqualTo("Simétrico");
    }

    @Test
    void calculatesPercentileAsTheShareOfTheCohortWithLowerScores() {
        assertThat(RankRules.percentileRank(java.util.List.of(0.0, 1.0, 2.0, 3.0), 3.0)).isEqualTo(75.0);
        assertThat(RankRules.percentileRank(java.util.List.of(0.0, 1.0, 2.0, 3.0), 0.0)).isZero();
    }

    @Test
    void globalLevelAndTitle() {
        assertThat(RankRules.globalLevel(640)).isEqualTo(1);
        assertThat(RankRules.globalLevel(3_640)).isEqualTo(4);
        assertThat(RankRules.title(4)).isEqualTo("Guerrero");
        assertThat(RankRules.title(1)).isEqualTo("Novato");
    }
}
