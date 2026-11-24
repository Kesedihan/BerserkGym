package com.berserkgym.exercise;

import static org.assertj.core.api.Assertions.assertThat;

import com.berserkgym.exercise.Exercise.LiftKey;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.json.JsonMapper;

class ExerciseCatalogMapperTest {

    @Test
    void mapsDatasetCategoriesToAppMusclesAndCardioSeparately() {
        assertThat(ExerciseCatalogMapper.muscleGroup("upper arms", "biceps")).isEqualTo(MuscleGroup.BICEPS);
        assertThat(ExerciseCatalogMapper.muscleGroup("upper arms", "triceps")).isEqualTo(MuscleGroup.TRICEPS);
        assertThat(ExerciseCatalogMapper.muscleGroup("lower arms", "forearms")).isEqualTo(MuscleGroup.FOREARMS);
        assertThat(ExerciseCatalogMapper.muscleGroup("waist")).isEqualTo(MuscleGroup.CORE);
        assertThat(ExerciseCatalogMapper.muscleGroup("cardio")).isEqualTo(MuscleGroup.CARDIO);
        assertThat(ExerciseCatalogMapper.muscleGroup("upper legs", "glutes")).isEqualTo(MuscleGroup.GLUTES);
        assertThat(ExerciseCatalogMapper.muscleGroup("upper legs", "glúteos")).isEqualTo(MuscleGroup.GLUTES);
        assertThat(ExerciseCatalogMapper.muscleGroup("upper legs", "gluteus maximus")).isEqualTo(MuscleGroup.GLUTES);
        assertThat(ExerciseCatalogMapper.muscleGroup("upper legs", "hamstrings")).isEqualTo(MuscleGroup.HAMSTRINGS);
        assertThat(ExerciseCatalogMapper.muscleGroup("upper legs", "quads")).isEqualTo(MuscleGroup.QUADRICEPS);
        assertThat(ExerciseCatalogMapper.muscleGroup("upper legs", "adductors")).isEqualTo(MuscleGroup.ADDUCTORS);
        assertThat(ExerciseCatalogMapper.muscleGroup("upper legs", "abductors")).isEqualTo(MuscleGroup.ABDUCTORS);
        assertThat(ExerciseCatalogMapper.muscleGroup("neck", "levator scapulae")).isEqualTo(MuscleGroup.NECK);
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

    @Test
    void mapsEveryCatalogExerciseToAnExplicitMuscleOrCardio() throws Exception {
        JsonMapper mapper = JsonMapper.builder().build();
        int count = 0;
        try (var reader = new BufferedReader(new InputStreamReader(
                new ClassPathResource("data/exercise-catalog.ndjson").getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) continue;
                Map<?, ?> item = mapper.readValue(line, Map.class);
                MuscleGroup group = ExerciseCatalogMapper.muscleGroup(
                        (String) item.get("category"), (String) item.get("target"));
                assertThat(group).isNotIn(MuscleGroup.ARMS, MuscleGroup.LEGS);
                assertThat(group == MuscleGroup.CARDIO || MuscleGroup.rankableGroups().contains(group)).isTrue();
                count++;
            }
        }
        assertThat(count).isEqualTo(1324);
    }
}
