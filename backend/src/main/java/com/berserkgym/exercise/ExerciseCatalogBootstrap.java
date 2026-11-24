package com.berserkgym.exercise;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.BatchPreparedStatementSetter;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

@Component
@Order(2)
public class ExerciseCatalogBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ExerciseCatalogBootstrap.class);
    private static final int EXPECTED_COUNT = 1324;
    private static final String INSERT_SQL = """
            INSERT INTO exercises (source_id, name, muscle_group, mechanic, equipment_type, lift_key, target, body_part,
                                   secondary_muscles, instructions_es, image_url, image_urls, rankable, active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)
            ON CONFLICT (source_id) DO NOTHING
            """;
    private static final String UPDATE_IMAGES_SQL = """
            UPDATE exercises SET image_url = COALESCE(image_url, ?), image_urls = COALESCE(image_urls, ?)
            WHERE source_id = ? AND (image_url IS NULL OR image_urls IS NULL)
            """;
    private static final String UPDATE_NAMES_SQL = """
            UPDATE exercises SET name = ?
            WHERE source_id = ? AND name IS DISTINCT FROM ?
            """;
    private static final String UPDATE_MUSCLE_GROUPS_SQL = """
            UPDATE exercises
            SET muscle_group = ?, rankable = CASE WHEN muscle_group IS DISTINCT FROM ? THEN ? ELSE rankable END
            WHERE source_id = ? AND muscle_group IS DISTINCT FROM ?
            """;

    private final ExerciseRepository exercises;
    private final JdbcTemplate jdbc;
    private final JsonMapper objectMapper;

    public ExerciseCatalogBootstrap(ExerciseRepository exercises, JdbcTemplate jdbc, JsonMapper objectMapper) {
        this.exercises = exercises;
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        long imported = exercises.countBySourceIdIsNotNull();
        List<DatasetExercise> dataset = readDataset();
        if (imported < EXPECTED_COUNT) {
            importExercises(dataset);
            long total = exercises.countBySourceIdIsNotNull();
            if (total < EXPECTED_COUNT) {
                throw new IllegalStateException("El catálogo quedó incompleto: " + total + " de " + EXPECTED_COUNT);
            }
            log.info("Catálogo de ejercicios disponible desde exercises-dataset: {} ejercicios", total);
        } else {
            log.info("Catálogo externo ya presente: {} ejercicios", imported);
        }
        updateNames(dataset);
        updateMuscleGroups(dataset);
        updateMissingImages(dataset);
    }

    private void importExercises(List<DatasetExercise> dataset) {
        jdbc.batchUpdate(INSERT_SQL, new BatchPreparedStatementSetter() {
            @Override
            public void setValues(PreparedStatement ps, int index) throws SQLException {
                DatasetExercise item = dataset.get(index);
                MuscleGroup group = ExerciseCatalogMapper.muscleGroup(item.category(), item.target());
                List<String> imageUrls = imageUrls(item);
                ps.setString(1, item.sourceId());
                ps.setString(2, item.nameEs());
                ps.setString(3, group.name());
                ps.setString(4, Mechanic.UNKNOWN.name());
                ps.setString(5, ExerciseCatalogMapper.equipment(item.equipment()));
                var liftKey = ExerciseCatalogMapper.liftKey(item.sourceId());
                ps.setString(6, liftKey == null ? null : liftKey.name());
                ps.setString(7, ExerciseCatalogMapper.muscle(item.target()));
                ps.setString(8, item.category());
                ps.setString(9, item.secondaryMuscles().stream().map(ExerciseCatalogMapper::muscle).reduce((a, b) -> a + "|" + b).orElse(""));
                ps.setString(10, String.join("\n", item.instructions()));
                ps.setString(11, imageUrls.isEmpty() ? null : imageUrls.getFirst());
                ps.setString(12, imageUrls.isEmpty() ? null : String.join("|", imageUrls));
                ps.setBoolean(13, group != MuscleGroup.CARDIO);
            }

            @Override
            public int getBatchSize() {
                return dataset.size();
            }
        });
    }

    private void updateMissingImages(List<DatasetExercise> dataset) {
        List<DatasetExercise> withImages = dataset.stream().filter(item -> !imageUrls(item).isEmpty()).toList();
        if (withImages.isEmpty()) return;

        jdbc.batchUpdate(UPDATE_IMAGES_SQL, new BatchPreparedStatementSetter() {
            @Override
            public void setValues(PreparedStatement ps, int index) throws SQLException {
                DatasetExercise item = withImages.get(index);
                List<String> imageUrls = imageUrls(item);
                ps.setString(1, imageUrls.getFirst());
                ps.setString(2, String.join("|", imageUrls));
                ps.setString(3, item.sourceId());
            }

            @Override
            public int getBatchSize() {
                return withImages.size();
            }
        });
    }

    private void updateNames(List<DatasetExercise> dataset) {
        jdbc.batchUpdate(UPDATE_NAMES_SQL, new BatchPreparedStatementSetter() {
            @Override
            public void setValues(PreparedStatement ps, int index) throws SQLException {
                DatasetExercise item = dataset.get(index);
                ps.setString(1, item.nameEs());
                ps.setString(2, item.sourceId());
                ps.setString(3, item.nameEs());
            }

            @Override
            public int getBatchSize() {
                return dataset.size();
            }
        });
    }

    private void updateMuscleGroups(List<DatasetExercise> dataset) {
        jdbc.batchUpdate(UPDATE_MUSCLE_GROUPS_SQL, new BatchPreparedStatementSetter() {
            @Override
            public void setValues(PreparedStatement ps, int index) throws SQLException {
                DatasetExercise item = dataset.get(index);
                String group = ExerciseCatalogMapper.muscleGroup(item.category(), item.target()).name();
                ps.setString(1, group);
                ps.setString(2, group);
                ps.setBoolean(3, !MuscleGroup.CARDIO.name().equals(group));
                ps.setString(4, item.sourceId());
                ps.setString(5, group);
            }

            @Override
            public int getBatchSize() {
                return dataset.size();
            }
        });
    }

    private static List<String> imageUrls(DatasetExercise item) {
        return item.imageUrls() == null ? List.of() : item.imageUrls();
    }

    private List<DatasetExercise> readDataset() {
        var resource = new ClassPathResource("data/exercise-catalog.ndjson");
        List<DatasetExercise> dataset = new ArrayList<>(EXPECTED_COUNT);
        try (var reader = new BufferedReader(new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                if (!line.isBlank()) dataset.add(objectMapper.readValue(line, DatasetExercise.class));
            }
        } catch (IOException e) {
            throw new IllegalStateException("No se pudo leer el catálogo de ejercicios incluido en la aplicación", e);
        }
        if (dataset.size() != EXPECTED_COUNT) {
            throw new IllegalStateException("El catálogo de ejercicios está incompleto: "
                    + dataset.size() + " de " + EXPECTED_COUNT);
        }
        if (dataset.stream().anyMatch(item -> item.nameEs() == null || item.nameEs().isBlank())) {
            throw new IllegalStateException("El catálogo contiene ejercicios sin nombre en español");
        }
        return dataset;
    }

    private record DatasetExercise(String sourceId, String name, String nameEs, String category, String equipment, String target,
                                   List<String> secondaryMuscles, List<String> instructions, List<String> imageUrls) {}
}
