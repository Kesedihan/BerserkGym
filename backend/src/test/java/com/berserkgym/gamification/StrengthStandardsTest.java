package com.berserkgym.gamification;

import static org.assertj.core.api.Assertions.assertThat;

import com.berserkgym.exercise.Exercise.LiftKey;
import com.berserkgym.user.StrengthReferenceSex;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class StrengthStandardsTest {

    private final StrengthStandards standards = new StrengthStandards(JsonMapper.builder().build());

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

    @Test
    void exposesTheRealComparisonCategoryForTheUser() {
        assertThat(standards.category(StrengthReferenceSex.M, 1990, 80, LocalDate.of(2026, 1, 1)))
                .contains("Masculino · 18-39 años · 80–89 kg");
    }
}
