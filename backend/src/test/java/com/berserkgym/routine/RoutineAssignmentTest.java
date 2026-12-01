package com.berserkgym.routine;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

import com.berserkgym.exercise.Exercise;
import com.berserkgym.exercise.ExerciseRepository;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.notification.NotificationType;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.workout.WorkoutSessionRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class RoutineAssignmentTest {

    @Test
    void assignsAnExistingRoutineToAnotherAthleteAndPreservesItsExercises() {
        RoutineRepository routines = mock(RoutineRepository.class);
        UserRepository users = mock(UserRepository.class);
        NotificationService notifications = mock(NotificationService.class);
        RoutineService service = new RoutineService(
                routines, mock(TrainingPlanRepository.class), mock(ExerciseRepository.class), users,
                mock(WorkoutSessionRepository.class), notifications,
                Clock.fixed(Instant.parse("2026-12-01T12:00:00Z"), ZoneOffset.UTC));

        User coach = user(2L, Role.TRAINER, "Entrenador");
        User athlete = user(9L, Role.USER, "Atleta");
        Exercise exercise = new Exercise();
        exercise.setId(5L);
        exercise.setName("Press banca");
        Routine source = new Routine();
        source.setId(3L);
        source.setName("Base de Guerrero");
        source.setKind(RoutineKind.TEMPLATE);
        source.setOwner(coach);
        source.setDraft(false);
        RoutineExercise sourceExercise = new RoutineExercise();
        sourceExercise.setExercise(exercise);
        sourceExercise.setSets(4);
        sourceExercise.setReps(8);
        source.replaceExercises(List.of(sourceExercise));
        when(routines.findById(3L)).thenReturn(Optional.of(source));
        when(routines.save(any(Routine.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(users.getReferenceById(2L)).thenReturn(coach);
        when(users.findById(9L)).thenReturn(Optional.of(athlete));

        var result = service.assignExisting(2L, 3L,
                new RoutineDtos.RoutineAssignmentRequest(9L, null, List.of(), "Técnica primero."));

        assertThat(result.routine().name()).isEqualTo("Base de Guerrero");
        assertThat(result.routine().kind()).isEqualTo(RoutineKind.ASSIGNED);
        assertThat(result.routine().assignedTo().id()).isEqualTo(9L);
        assertThat(result.exercises()).hasSize(1);
        assertThat(result.exercises().get(0).exercise().name()).isEqualTo("Press banca");
        verify(routines).save(argThat(assignment -> assignment.getSourceRoutine() == source
                && assignment.getExercises().isEmpty()));
        verify(notifications).notify(eq(athlete), eq(NotificationType.ROUTINE_ASSIGNED),
                anyString(), anyString(), eq(true));
    }

    @Test
    void rejectsDraftRoutinesBeforeAssigningThem() {
        RoutineRepository routines = mock(RoutineRepository.class);
        Routine draft = new Routine();
        draft.setDraft(true);
        when(routines.findById(3L)).thenReturn(Optional.of(draft));
        RoutineService service = new RoutineService(
                routines, mock(TrainingPlanRepository.class), mock(ExerciseRepository.class), mock(UserRepository.class),
                mock(WorkoutSessionRepository.class), mock(NotificationService.class),
                Clock.fixed(Instant.parse("2026-12-01T12:00:00Z"), ZoneOffset.UTC));

        org.assertj.core.api.Assertions.assertThatThrownBy(() -> service.assignExisting(2L, 3L,
                new RoutineDtos.RoutineAssignmentRequest(9L, null, List.of(), null)))
                .isInstanceOf(com.berserkgym.common.ApiException.class)
                .hasMessageContaining("Publica la rutina");
    }

    private static User user(Long id, Role role, String name) {
        User user = new User();
        user.setId(id);
        user.setRole(role);
        user.setFullName(name);
        user.setNickname(name);
        return user;
    }
}
