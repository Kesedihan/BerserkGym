package com.berserkgym.gamification;

import static org.assertj.core.api.Assertions.assertThat;

import com.berserkgym.exercise.Exercise.LiftKey;
import com.berserkgym.user.StrengthReferenceSex;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class StrengthStandardsTest {

    private final StrengthStandards standards = new StrengthStandards(new ObjectMapper());

    @Test
    void findsTheMatchingAgeSexAndBodyweightCohort() {
        var result = standards.find(StrengthReferenceSex.F, 1990, 45, LiftKey.BENCH,
                LocalDate.of(2026, 1, 1));

        assertThat(result).isPresent();
        assertThat(result.orElseThrow().ageBand()).isEqualTo("18-39");
        assertThat(result.orElseThrow().bodyweightFromKg()).isEqualTo(40);
        assertThat(result.orElseThrow().sampleSize()).isGreaterThanOrEqualTo(100);
        assertThat(result.orElseThrow().percentileThresholdsKg()).hasSize(4);
    }

    @Test
    void doesNotCompareUnderageUsersToAdultCompetitors() {
        assertThat(standards.find(StrengthReferenceSex.M, 2010, 70, LiftKey.SQUAT,
                LocalDate.of(2026, 1, 1))).isEmpty();
    }
}
