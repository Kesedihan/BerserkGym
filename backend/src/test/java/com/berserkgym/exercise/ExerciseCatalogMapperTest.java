package com.berserkgym.exercise;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ExerciseCatalogMapperTest {

    @Test
    void mapsDatasetCategoriesToAppMusclesAndCardioSeparately() {
        assertThat(ExerciseCatalogMapper.muscleGroup("upper arms")).isEqualTo(MuscleGroup.ARMS);
        assertThat(ExerciseCatalogMapper.muscleGroup("waist")).isEqualTo(MuscleGroup.CORE);
        assertThat(ExerciseCatalogMapper.muscleGroup("cardio")).isEqualTo(MuscleGroup.CARDIO);
    }

    @Test
    void localizesEquipmentAndTargetMuscle() {
        assertThat(ExerciseCatalogMapper.equipment("body weight")).isEqualTo("Peso corporal");
        assertThat(ExerciseCatalogMapper.muscle("pectorals")).isEqualTo("pectorales");
    }
}
