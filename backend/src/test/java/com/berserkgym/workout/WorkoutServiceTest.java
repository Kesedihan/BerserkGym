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
import com.berserkgym.gamification.XpService.LevelInfo;
import com.berserkgym.routine.RoutineRepository;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.workout.WorkoutDtos.CompleteWorkoutRequest;
import com.berserkgym.workout.WorkoutDtos.MuscleExercise;
import com.berserkgym.workout.WorkoutDtos.SetRequest;
import com.berserkgym.workout.WorkoutDtos.WorkoutCompleted;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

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
                mock(ChallengeService.class), Clock.systemUTC(), objectMapper());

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
        when(sets.maxWeightsByExercises(eq(7L), any())).thenReturn(List.of());
        when(ranks.apply(eq(user), anyMap(), anyMap())).thenReturn(List.of());
        when(streaks.recordActivity(eq(user), any(LocalDate.class), eq(ActivityDay.Source.WORKOUT)))
                .thenReturn(new StreakView(1, 1, LocalDate.of(2026, 11, 23), true, 1, false, null, false));
        when(challenges.onWorkout(eq(user), any(LocalDate.class), anyDouble(), anyMap(), anyBoolean(), anyInt()))
                .thenReturn(List.of());

        WorkoutService service = new WorkoutService(sessions, sets, exercises, mock(RoutineRepository.class), users,
                ranks, streaks, xp, challenges, clock, objectMapper());
        service.complete(7L, new CompleteWorkoutRequest(null, null, null, finished.minusSeconds(1800), finished,
                30, List.of(new SetRequest(99L, 1, 10, 100, SetType.DROPSET)), null, null));

        org.mockito.ArgumentCaptor<WorkoutSession> saved = org.mockito.ArgumentCaptor.forClass(WorkoutSession.class);
        verify(sessions, atLeastOnce()).saveAndFlush(saved.capture());
        org.assertj.core.api.Assertions.assertThat(saved.getAllValues().getFirst().getSets().getFirst().getSetType())
                .isEqualTo(SetType.DROPSET);
        verify(sets).maxWeightsByExercises(eq(7L), eq(java.util.Set.of(99L)));
        verify(sets, never()).maxWeight(any(), any());
        verify(challenges).onWorkout(eq(user), eq(LocalDate.of(2026, 11, 23)), anyDouble(),
                argThat(weights -> weights.equals(Map.of(99L, 100.0))), eq(true), eq(1));
        verify(ranks).apply(eq(user), anyMap(),
                argThat(oneRms -> Math.abs(oneRms.get(MuscleGroup.CHEST) - 133.3333333333) < 0.001));
    }

    @Test
    void doesNotUseBodyWeightForAnUnloadedBodyweightExercise() {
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
        user.setWeightKg(75.0);
        Exercise exercise = new Exercise();
        exercise.setId(100L);
        exercise.setName("Dominadas");
        exercise.setEquipmentType("Peso corporal");
        exercise.setMuscleGroup(MuscleGroup.BACK);
        exercise.setRankable(true);
        when(users.findById(7L)).thenReturn(Optional.of(user));
        when(exercises.findAllById(any())).thenReturn(List.of(exercise));
        when(sessions.countByUserIdAndFinishedAtGreaterThanEqualAndFinishedAtLessThan(eq(7L), any(), any()))
                .thenReturn(0L);
        when(sets.maxWeightsByExercises(eq(7L), any())).thenReturn(List.of());
        when(ranks.apply(eq(user), anyMap(), anyMap())).thenReturn(List.of());
        when(streaks.recordActivity(eq(user), any(LocalDate.class), eq(ActivityDay.Source.WORKOUT)))
                .thenReturn(new StreakView(1, 1, LocalDate.of(2026, 11, 23), true, 1, false, null, false));
        when(challenges.onWorkout(eq(user), any(LocalDate.class), anyDouble(), anyMap(), anyBoolean(), anyInt()))
                .thenReturn(List.of());

        WorkoutService service = new WorkoutService(sessions, sets, exercises, mock(RoutineRepository.class), users,
                ranks, streaks, xp, challenges, clock, objectMapper());
        service.complete(7L, new CompleteWorkoutRequest(null, null, null, finished.minusSeconds(1800), finished,
                30, List.of(new SetRequest(100L, 1, 10, 0)), null, null));

        org.mockito.ArgumentCaptor<WorkoutSession> saved = org.mockito.ArgumentCaptor.forClass(WorkoutSession.class);
        verify(sessions, atLeastOnce()).saveAndFlush(saved.capture());
        WorkoutSession savedSession = saved.getAllValues().getFirst();
        org.assertj.core.api.Assertions.assertThat(savedSession.getSets().getFirst().getWeightKg()).isZero();
        org.assertj.core.api.Assertions.assertThat(savedSession.getTotalVolumeKg()).isZero();
        verify(ranks).apply(eq(user),
                argThat(volumes -> volumes.getOrDefault(MuscleGroup.BACK, -1.0) == 0.0),
                argThat(Map::isEmpty));
        verify(challenges).onWorkout(eq(user), eq(LocalDate.of(2026, 11, 23)), eq(0.0),
                argThat(Map::isEmpty), eq(true), eq(1));
    }

    @Test
    void repeatedMutationReturnsThePersistedResultWithoutApplyingRewardsAgain() throws Exception {
        WorkoutSessionRepository sessions = mock(WorkoutSessionRepository.class);
        UUID mutationId = UUID.fromString("6a7c8127-f7a1-4ad0-9387-17c7f5e405f0");
        WorkoutCompleted expected = new WorkoutCompleted(55L, 1_250.0, 30, 20, LevelInfo.of(20), false,
                new StreakView(2, 4, LocalDate.of(2026, 11, 23), true, 1, false, null, false),
                List.of(), null, List.of());
        WorkoutSession existing = new WorkoutSession();
        existing.setCompletionResult(objectMapper().writeValueAsString(expected));
        UserRepository users = mock(UserRepository.class);
        when(sessions.findByUserIdAndClientMutationId(7L, mutationId)).thenReturn(Optional.of(existing));

        WorkoutService service = new WorkoutService(sessions, mock(WorkoutSetRepository.class),
                mock(ExerciseRepository.class), mock(RoutineRepository.class), users,
                mock(RankService.class), mock(StreakService.class), mock(XpService.class),
                mock(ChallengeService.class), Clock.systemUTC(), objectMapper());

        WorkoutCompleted actual = service.complete(7L, new CompleteWorkoutRequest(null, null, null, null, null,
                null, List.of(new SetRequest(99L, 1, 10, 100)), null, mutationId));

        org.assertj.core.api.Assertions.assertThat(actual).isEqualTo(expected);
        verifyNoInteractions(users);
    }

    private static JsonMapper objectMapper() {
        return JsonMapper.builder().build();
    }
}
