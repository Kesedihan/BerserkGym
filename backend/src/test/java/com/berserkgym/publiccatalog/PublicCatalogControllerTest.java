package com.berserkgym.publiccatalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.berserkgym.exercise.Exercise;
import com.berserkgym.exercise.ExerciseController;
import com.berserkgym.exercise.ExerciseDto;
import com.berserkgym.exercise.ExerciseRepository;
import com.berserkgym.exercise.ExerciseSummaryProjection;
import com.berserkgym.exercise.ExerciseVideoTranscoder;
import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.exercise.Mechanic;
import com.berserkgym.equipment.EquipmentRepository;
import com.berserkgym.routine.Routine;
import com.berserkgym.routine.RoutineController;
import com.berserkgym.routine.RoutineDtos.RoutineSummary;
import com.berserkgym.routine.RoutineService;
import com.berserkgym.routine.RoutineService.TemplateSource;
import com.berserkgym.social.StoryMediaStorage;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class PublicCatalogControllerTest {

    @Test
    void exercisesReturnAReadableAnonymousDto() {
        ExerciseRepository exercises = mock(ExerciseRepository.class);
        ExerciseSummaryProjection exercise = mock(ExerciseSummaryProjection.class);
        when(exercise.getId()).thenReturn(9L);
        when(exercise.getName()).thenReturn("Press banca");
        when(exercise.getMuscleGroup()).thenReturn(MuscleGroup.CHEST);
        when(exercise.getMechanic()).thenReturn(Mechanic.COMPOUND);
        when(exercise.getEquipmentType()).thenReturn("Barra");
        when(exercises.findActiveSummaries()).thenReturn(List.of(exercise));

        ExerciseController controller = new ExerciseController(exercises,
                mock(EquipmentRepository.class), mock(StoryMediaStorage.class), mock(ExerciseVideoTranscoder.class));

        List<ExerciseDto> result = controller.list(null, null,
                ExerciseController.Availability.ALL, null);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).name()).isEqualTo("Press banca");
    }

    @Test
    void exerciseDetailWithoutPrincipalDoesNotExposePrivateData() {
        ExerciseRepository exercises = mock(ExerciseRepository.class);
        Exercise exercise = new Exercise();
        exercise.setId(9L);
        exercise.setName("Press banca");
        exercise.setMuscleGroup(MuscleGroup.CHEST);
        exercise.setMechanic(Mechanic.COMPOUND);
        exercise.setEquipmentType("Barra");
        exercise.setActive(true);
        when(exercises.findById(9L)).thenReturn(Optional.of(exercise));

        ExerciseController controller = new ExerciseController(exercises,
                mock(EquipmentRepository.class), mock(StoryMediaStorage.class), mock(ExerciseVideoTranscoder.class));

        ExerciseDto result = controller.get(null, 9L);
        assertThat(result.id()).isEqualTo(9L);
        assertThat(result.name()).isEqualTo("Press banca");
    }

    @Test
    void publicTemplatesUseACleanSummaryWithoutUserIdentity() {
        RoutineService service = mock(RoutineService.class);
        RoutineController controller = new RoutineController(service);
        RoutineSummary clean = new RoutineSummary(3L, "Fuerza base", null, null, null,
                null, 45, 6, null, null, null, true, false, null, null,
                0, null, List.of(), 0, null);
        when(service.templates(null, TemplateSource.ALL)).thenReturn(List.of(clean));

        List<RoutineSummary> result = controller.templates(null, TemplateSource.ALL);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).owner()).isNull();
        assertThat(result.get(0).assignedTo()).isNull();
    }
}
