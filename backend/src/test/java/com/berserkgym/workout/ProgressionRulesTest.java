package com.berserkgym.workout;

import static org.assertj.core.api.Assertions.assertThat;

import com.berserkgym.workout.WorkoutDtos.SetDto;
import org.junit.jupiter.api.Test;

class ProgressionRulesTest {

    @Test
    void addsOneRepUntilTheTopOfTheTargetRange() {
        var goal = ProgressionRules.next(new SetDto(3, 11, 40));

        assertThat(goal.weightKg()).isEqualTo(40);
        assertThat(goal.reps()).isEqualTo(12);
    }

    @Test
    void increasesLoadAndResetsRepsAfterCompletingTwelve() {
        var goal = ProgressionRules.next(new SetDto(3, 12, 80));

        assertThat(goal.weightKg()).isEqualTo(82);
        assertThat(goal.reps()).isEqualTo(8);
    }
}
