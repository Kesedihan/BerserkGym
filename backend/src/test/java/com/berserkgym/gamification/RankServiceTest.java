package com.berserkgym.gamification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

import com.berserkgym.exercise.Exercise.LiftKey;
import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.user.StrengthReferenceSex;
import com.berserkgym.user.User;
import com.berserkgym.workout.WorkoutSetRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class RankServiceTest {

    @Mock MuscleProgressRepository progress;
    @Mock NotificationService notifications;
    @Mock WorkoutSetRepository workoutSets;
    @Mock StrengthStandards strengthStandards;

    private RankService ranks;

    @BeforeEach
    void setUp() {
        ranks = new RankService(progress, notifications, Clock.fixed(Instant.parse("2026-01-01T00:00:00Z"), ZoneOffset.UTC),
                workoutSets, strengthStandards);
    }

    @Test
    void appliesExerciseVolumeAndReturnsTheMuscleRankUp() {
        User user = new User();
        user.setId(5L);
        when(progress.findByUserId(5L)).thenReturn(List.of());

        var result = ranks.apply(user, Map.of(MuscleGroup.CHEST, 5_000.0), Map.of(MuscleGroup.CHEST, 100.0));

        assertThat(result).containsExactly(new RankService.RankUp(MuscleGroup.CHEST, 1, 2));
        ArgumentCaptor<MuscleProgress> saved = ArgumentCaptor.forClass(MuscleProgress.class);
        verify(progress).save(saved.capture());
        assertThat(saved.getValue().getTotalVolumeKg()).isEqualTo(5_000.0);
    }

    @Test
    void cardioDoesNotAdvanceOrAppearAsAMuscleStrengthRank() {
        User user = new User();
        user.setId(5L);
        when(progress.findByUserId(5L)).thenReturn(List.of());

        assertThat(ranks.apply(user, Map.of(MuscleGroup.CARDIO, 20_000.0), Map.of(MuscleGroup.CARDIO, 100.0))).isEmpty();
        assertThat(ranks.ranks(user)).extracting(RankService.MuscleRank::muscle).doesNotContain(MuscleGroup.CARDIO);
        verify(progress, never()).save(any());
    }

    @Test
    void gluteVolumeAdvancesTheGluteRankIndependentlyFromLegs() {
        User user = new User();
        user.setId(5L);
        when(progress.findByUserId(5L)).thenReturn(List.of());

        var result = ranks.apply(user, Map.of(MuscleGroup.GLUTES, 5_000.0), Map.of(MuscleGroup.GLUTES, 80.0));

        assertThat(result).containsExactly(new RankService.RankUp(MuscleGroup.GLUTES, 1, 2));
        ArgumentCaptor<MuscleProgress> saved = ArgumentCaptor.forClass(MuscleProgress.class);
        verify(progress).save(saved.capture());
        assertThat(saved.getValue().getMuscleGroup()).isEqualTo(MuscleGroup.GLUTES);
    }

    @Test
    void ranksBenchmarkLiftsByEstimatedOneRmRelativeToBodyweight() {
        User user = new User();
        user.setId(5L);
        user.setWeightKg(80.0);
        user.setBirthYear(1990);
        user.setStrengthReferenceSex(StrengthReferenceSex.M);
        when(workoutSets.bestEstimatedLiftsByUserId(5L))
                .thenReturn(List.<Object[]>of(new Object[]{LiftKey.BENCH, 110.0}));
        when(strengthStandards.find(StrengthReferenceSex.M, 1990, 80.0, LiftKey.BENCH,
                LocalDate.of(2026, 1, 1)))
                .thenReturn(Optional.of(new StrengthStandards.Benchmark(List.of(80.0, 100.0, 120.0, 140.0),
                        500, "18-39", 80)));

        var bench = ranks.strengthLifts(user).getFirst();

        assertThat(bench.estimatedOneRmKg()).isEqualTo(110.0);
        assertThat(bench.relativeToBodyweight()).isEqualTo(1.375);
        assertThat(bench.level()).isEqualTo(3);
        assertThat(bench.nextLevelAtKg()).isEqualTo(120.0);
        assertThat(bench.remainingKg()).isEqualTo(10.0);
        assertThat(bench.progressPct()).isEqualTo(50);
        assertThat(bench.sampleSize()).isEqualTo(500);
    }
}
