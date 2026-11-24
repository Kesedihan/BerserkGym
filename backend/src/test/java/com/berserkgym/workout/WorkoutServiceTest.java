package com.berserkgym.workout;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.berserkgym.challenge.ChallengeService;
import com.berserkgym.exercise.Exercise;
import com.berserkgym.exercise.ExerciseRepository;
import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.gamification.ActivityDay;
import com.berserkgym.gamification.RankService;
import com.berserkgym.gamification.StreakService;
import com.berserkgym.gamification.StreakService.StreakView;
import com.berserkgym.gamification.XpService;
import com.berserkgym.routine.RoutineRepository;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.workout.WorkoutDtos.CompleteWorkoutRequest;
import com.berserkgym.workout.WorkoutDtos.MuscleExercise;
import com.berserkgym.workout.WorkoutDtos.SetRequest;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class WorkoutServiceTest {

    @Test
    void returnsOnlyExercisesTheAthleteHasTrainedForTheSelectedMuscle() {
        WorkoutSetRepository sets = mock(WorkoutSetRepository.class);
        WorkoutSetRepository.MuscleExerciseSummary summary = mock(WorkoutSetRepository.MuscleExerciseSummary.class);
        when(summary.getExerciseId()).thenReturn(12L);
        when(summary.getExerciseName()).thenReturn("Press de banca");
        when(summary.getSetCount()).thenReturn(8L);
        when(summary.getTotalVolumeKg()).thenReturn(4_000.0);
        when(summary.getBestEstimatedOneRmKg()).thenReturn(100.0);
        when(sets.trainedExercisesByMuscle(7L, MuscleGroup.CHEST)).thenReturn(List.of(summary));

        WorkoutService service = new WorkoutService(mock(WorkoutSessionRepository.class), sets,
                mock(ExerciseRepository.class), mock(RoutineRepository.class), mock(UserRepository.class),
                mock(RankService.class), mock(StreakService.class), mock(XpService.class),
                mock(ChallengeService.class), Clock.systemUTC());

        List<MuscleExercise> exercises = service.trainedExercisesByMuscle(7L, MuscleGroup.CHEST);

        org.assertj.core.api.Assertions.assertThat(exercises)
                .containsExactly(new MuscleExercise(12L, "Press de banca", 8L, 4_000.0, 100.0));
        verify(sets).trainedExercisesByMuscle(7L, MuscleGroup.CHEST);
    }

    @Test
    void sendsActualWeightToMaxWeightChallengeButKeepsEstimatedOneRmForMuscleRanks() {
        WorkoutSessionRepository sessions = mock(WorkoutSessionRepository.class);
        WorkoutSetRepository sets = mock(WorkoutSetRepository.class);
        ExerciseRepository exercises = mock(ExerciseRepository.class);
        UserRepository users = mock(UserRepository.class);
        RankService ranks = mock(RankService.class);
        StreakService streaks = mock(StreakService.class);
        XpService xp = mock(XpService.class);
        ChallengeService challenges = mock(ChallengeService.class);
        Instant finished = Instant.parse("2026-11-23T12:00:00Z");
        Clock clock = Clock.fixed(finished, ZoneOffset.UTC);

        User user = new User();
        user.setId(7L);
        Exercise exercise = new Exercise();
        exercise.setId(99L);
        exercise.setName("Press de banca");
        exercise.setMuscleGroup(MuscleGroup.CHEST);
        exercise.setRankable(true);
        when(users.findById(7L)).thenReturn(Optional.of(user));
        when(exercises.findAllById(any())).thenReturn(List.of(exercise));
        when(sessions.countByUserIdAndFinishedAtGreaterThanEqualAndFinishedAtLessThan(eq(7L), any(), any()))
                .thenReturn(0L);
        when(sets.maxWeight(7L, 99L)).thenReturn(null);
        when(ranks.apply(eq(user), anyMap(), anyMap())).thenReturn(List.of());
        when(streaks.recordActivity(eq(user), any(LocalDate.class), eq(ActivityDay.Source.WORKOUT)))
                .thenReturn(new StreakView(1, 1, LocalDate.of(2026, 11, 23), true, 1, false, null, false));
        when(challenges.onWorkout(eq(user), any(LocalDate.class), anyDouble(), anyMap(), anyBoolean(), anyInt()))
                .thenReturn(List.of());

        WorkoutService service = new WorkoutService(sessions, sets, exercises, mock(RoutineRepository.class), users,
                ranks, streaks, xp, challenges, clock);
        service.complete(7L, new CompleteWorkoutRequest(null, null, null, finished.minusSeconds(1800), finished,
                30, List.of(new SetRequest(99L, 1, 10, 100)), null));

        verify(challenges).onWorkout(eq(user), eq(LocalDate.of(2026, 11, 23)), anyDouble(),
                argThat(weights -> weights.equals(Map.of(99L, 100.0))), eq(true), eq(1));
        verify(ranks).apply(eq(user), anyMap(),
                argThat(oneRms -> Math.abs(oneRms.get(MuscleGroup.CHEST) - 133.3333333333) < 0.001));
    }
}
