package com.berserkgym.exercise;

import static org.assertj.core.api.Assertions.assertThat;

import com.berserkgym.exercise.Exercise.LiftKey;
import org.junit.jupiter.api.Test;

class ExerciseCatalogMapperTest {

    @Test
    void mapsDatasetCategoriesToAppMusclesAndCardioSeparately() {
        assertThat(ExerciseCatalogMapper.muscleGroup("upper arms", "biceps")).isEqualTo(MuscleGroup.BICEPS);
        assertThat(ExerciseCatalogMapper.muscleGroup("upper arms", "triceps")).isEqualTo(MuscleGroup.TRICEPS);
        assertThat(ExerciseCatalogMapper.muscleGroup("lower arms", "forearms")).isEqualTo(MuscleGroup.FOREARMS);
        assertThat(ExerciseCatalogMapper.muscleGroup("waist")).isEqualTo(MuscleGroup.CORE);
        assertThat(ExerciseCatalogMapper.muscleGroup("cardio")).isEqualTo(MuscleGroup.CARDIO);
        assertThat(ExerciseCatalogMapper.muscleGroup("upper legs", "glutes")).isEqualTo(MuscleGroup.GLUTES);
        assertThat(ExerciseCatalogMapper.muscleGroup("upper legs", "hamstrings")).isEqualTo(MuscleGroup.HAMSTRINGS);
        assertThat(ExerciseCatalogMapper.muscleGroup("upper legs", "quads")).isEqualTo(MuscleGroup.QUADRICEPS);
    }

    @Test
    void localizesEquipmentAndTargetMuscle() {
        assertThat(ExerciseCatalogMapper.equipment("body weight")).isEqualTo("Peso corporal");
        assertThat(ExerciseCatalogMapper.muscle("pectorals")).isEqualTo("pectorales");
    }

    @Test
    void marksOnlyTheThreeBenchmarkExercisesForRelativeStrength() {
        assertThat(ExerciseCatalogMapper.liftKey("0025")).isEqualTo(LiftKey.BENCH);
        assertThat(ExerciseCatalogMapper.liftKey("1436")).isEqualTo(LiftKey.SQUAT);
        assertThat(ExerciseCatalogMapper.liftKey("0032")).isEqualTo(LiftKey.DEADLIFT);
        assertThat(ExerciseCatalogMapper.liftKey("0001")).isNull();
    }
}
