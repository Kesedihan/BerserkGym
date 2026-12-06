package com.berserkgym.exercise;

import static org.assertj.core.api.Assertions.assertThat;

import com.berserkgym.exercise.Exercise.LiftKey;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.json.JsonMapper;

class ExerciseCatalogMapperTest {

    @Test
    void mapsPrimaryMusclesToSpecificRankGroups() {
        assertThat(ExerciseCatalogMapper.muscleGroupForPrimaryMuscle("chest")).isEqualTo(MuscleGroup.CHEST);
        assertThat(ExerciseCatalogMapper.muscleGroupForPrimaryMuscle("lower back")).isEqualTo(MuscleGroup.BACK);
        assertThat(ExerciseCatalogMapper.muscleGroupForPrimaryMuscle("middle back")).isEqualTo(MuscleGroup.BACK);
        assertThat(ExerciseCatalogMapper.muscleGroupForPrimaryMuscle("traps")).isEqualTo(MuscleGroup.SHOULDERS);
        assertThat(ExerciseCatalogMapper.muscleGroupForPrimaryMuscle("glutes")).isEqualTo(MuscleGroup.GLUTES);
        assertThat(ExerciseCatalogMapper.muscleGroupForPrimaryMuscle("hamstrings")).isEqualTo(MuscleGroup.HAMSTRINGS);
        assertThat(ExerciseCatalogMapper.muscleGroupForPrimaryMuscle("quadriceps")).isEqualTo(MuscleGroup.QUADRICEPS);
        assertThat(ExerciseCatalogMapper.muscleGroupForPrimaryMuscle("adductors")).isEqualTo(MuscleGroup.ADDUCTORS);
        assertThat(ExerciseCatalogMapper.muscleGroupForPrimaryMuscle("abductors")).isEqualTo(MuscleGroup.ABDUCTORS);
        assertThat(ExerciseCatalogMapper.muscleGroupForPrimaryMuscle("abdominals")).isEqualTo(MuscleGroup.CORE);
    }

    @Test
    void localizesEquipmentMechanicsAndMuscleNames() {
        assertThat(ExerciseCatalogMapper.equipment("body only", "Pushups")).isEqualTo("Peso corporal");
        assertThat(ExerciseCatalogMapper.equipment("other", "Ab_Roller")).isEqualTo("Rueda abdominal");
        assertThat(ExerciseCatalogMapper.equipment("e-z curl bar", "EZ-Bar_Curl")).isEqualTo("Barra Z");
        assertThat(ExerciseCatalogMapper.mechanic("compound")).isEqualTo(Mechanic.COMPOUND);
        assertThat(ExerciseCatalogMapper.mechanic("isolation")).isEqualTo(Mechanic.ISOLATION);
        assertThat(ExerciseCatalogMapper.mechanic(null)).isEqualTo(Mechanic.UNKNOWN);
        assertThat(ExerciseCatalogMapper.muscle("pectorals")).isEqualTo("pectorales");
        assertThat(ExerciseCatalogMapper.muscle("lower back")).isEqualTo("zona lumbar");
    }

    @Test
    void marksOnlyTheThreeCatalogLiftsForRelativeStrength() {
        assertThat(ExerciseCatalogMapper.liftKey("Barbell_Bench_Press_-_Medium_Grip")).isEqualTo(LiftKey.BENCH);
        assertThat(ExerciseCatalogMapper.liftKey("Barbell_Squat")).isEqualTo(LiftKey.SQUAT);
        assertThat(ExerciseCatalogMapper.liftKey("Barbell_Deadlift")).isEqualTo(LiftKey.DEADLIFT);
        assertThat(ExerciseCatalogMapper.liftKey("Pushups")).isNull();
    }

    @Test
    void curatedDatasetHas118UniqueExercisesWithTwoImagesAndARecognizedPrimaryMuscle() throws Exception {
        JsonMapper mapper = JsonMapper.builder().build();
        Set<String> sourceIds = new HashSet<>();
        int count = 0;
        try (var reader = new BufferedReader(new InputStreamReader(
                new ClassPathResource("data/exercise-catalog.ndjson").getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) continue;
                Map<?, ?> item = mapper.readValue(line, Map.class);
                String sourceId = (String) item.get("sourceId");
                assertThat(sourceIds.add(sourceId)).isTrue();
                assertThat(((java.util.List<?>) item.get("imageUrls"))).hasSize(2);
                assertThat((String) item.get("description")).isNotBlank();
                assertThat((java.util.List<?>) item.get("instructions")).hasSizeGreaterThanOrEqualTo(3);
                assertThat(item.get("equipment")).isNotNull();
                java.util.List<?> primaryMuscles = (java.util.List<?>) item.get("primaryMuscles");
                assertThat(primaryMuscles).isNotEmpty();
                MuscleGroup group = ExerciseCatalogMapper.muscleGroupForPrimaryMuscle((String) primaryMuscles.getFirst());
                assertThat(group).isNotIn(MuscleGroup.ARMS, MuscleGroup.LEGS, MuscleGroup.CARDIO);
                assertThat(sourceId.length()).isLessThanOrEqualTo(100);
                count++;
            }
        }
        assertThat(count).isEqualTo(118);
    }
}
