package com.berserkgym.exercise;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Collections;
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
    private static final int EXPECTED_COUNT = 118;
    private static final String INSERT_SQL = """
            INSERT INTO exercises (source_id, name, muscle_group, mechanic, equipment_type, lift_key, target, body_part,
                                   secondary_muscles, description, instructions_es, image_url, image_urls, rankable, active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)
            ON CONFLICT (source_id) DO NOTHING
            """;
    private static final String UPDATE_IMAGES_SQL = """
            UPDATE exercises SET image_url = COALESCE(image_url, ?), image_urls = COALESCE(image_urls, ?)
            WHERE source_id = ? AND (image_url IS NULL OR image_urls IS NULL)
            """;
    private static final String UPDATE_NAMES_SQL = """
            UPDATE exercises SET name = ?,
                                 description = CASE WHEN description IS NULL OR btrim(description) = ''
                                                    THEN ? ELSE description END,
                                 instructions_es = CASE WHEN instructions_es IS NULL OR btrim(instructions_es) = ''
                                                         THEN ? ELSE instructions_es END
            WHERE source_id = ? AND (name IS DISTINCT FROM ? OR description IS NULL OR btrim(description) = ''
                                     OR instructions_es IS NULL OR btrim(instructions_es) = '')
            """;
    private static final String UPDATE_MUSCLE_GROUPS_SQL = """
            UPDATE exercises
            SET muscle_group = ?, rankable = CASE
                WHEN ? THEN FALSE
                WHEN muscle_group IS DISTINCT FROM ? THEN ?
                ELSE rankable
            END
            WHERE source_id = ? AND (muscle_group IS DISTINCT FROM ? OR (? AND rankable))
            """;

    private final JdbcTemplate jdbc;
    private final JsonMapper objectMapper;

    public ExerciseCatalogBootstrap(JdbcTemplate jdbc, JsonMapper objectMapper) {
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<DatasetExercise> dataset = readDataset();
        deactivateRemovedExercises(dataset);
        importExercises(dataset);
        updateNames(dataset);
        updateMuscleGroups(dataset);
        updateMissingImages(dataset);
        activateSelectedExercises(dataset);
        log.info("Catálogo de ejercicios disponible desde free-exercise-db: {} ejercicios", dataset.size());
    }

    private void importExercises(List<DatasetExercise> dataset) {
        jdbc.batchUpdate(INSERT_SQL, new BatchPreparedStatementSetter() {
            @Override
            public void setValues(PreparedStatement ps, int index) throws SQLException {
                DatasetExercise item = dataset.get(index);
                MuscleGroup group = ExerciseCatalogMapper.muscleGroupForPrimaryMuscle(item.primaryMuscles().getFirst());
                List<String> imageUrls = imageUrls(item);
                ps.setString(1, item.sourceId());
                ps.setString(2, item.nameEs());
                ps.setString(3, group.name());
                ps.setString(4, ExerciseCatalogMapper.mechanic(item.mechanic()).name());
                ps.setString(5, ExerciseCatalogMapper.equipment(item.equipment(), item.sourceId()));
                var liftKey = ExerciseCatalogMapper.liftKey(item.sourceId());
                ps.setString(6, liftKey == null ? null : liftKey.name());
                ps.setString(7, ExerciseCatalogMapper.muscle(item.primaryMuscles().getFirst()));
                ps.setString(8, item.category());
                ps.setString(9, item.secondaryMuscles().stream().map(ExerciseCatalogMapper::muscle).reduce((a, b) -> a + "|" + b).orElse(""));
                ps.setString(10, item.description());
                ps.setString(11, String.join("\n", item.instructions()));
                ps.setString(12, imageUrls.isEmpty() ? null : imageUrls.getFirst());
                ps.setString(13, imageUrls.isEmpty() ? null : String.join("|", imageUrls));
                ps.setBoolean(14, group != MuscleGroup.CARDIO && !isCardioCategory(item.category()));
            }

            @Override
            public int getBatchSize() {
                return dataset.size();
            }
        });
    }

    private void deactivateRemovedExercises(List<DatasetExercise> dataset) {
        Object[] sourceIds = dataset.stream().map(DatasetExercise::sourceId).toArray();
        String placeholders = String.join(",", Collections.nCopies(sourceIds.length, "?"));
        jdbc.update("UPDATE exercises SET active = FALSE WHERE source_id IS NOT NULL AND source_id NOT IN ("
                + placeholders + ")", sourceIds);
    }

    private void activateSelectedExercises(List<DatasetExercise> dataset) {
        Object[] sourceIds = dataset.stream().map(DatasetExercise::sourceId).toArray();
        String placeholders = String.join(",", Collections.nCopies(sourceIds.length, "?"));
        jdbc.update("UPDATE exercises SET active = TRUE WHERE source_id IN (" + placeholders + ")", sourceIds);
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
                ps.setString(2, item.description());
                ps.setString(3, String.join("\n", item.instructions()));
                ps.setString(4, item.sourceId());
                ps.setString(5, item.nameEs());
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
                String group = ExerciseCatalogMapper.muscleGroupForPrimaryMuscle(item.primaryMuscles().getFirst()).name();
                ps.setString(1, group);
                ps.setBoolean(2, isCardioCategory(item.category()));
                ps.setString(3, group);
                ps.setBoolean(4, !MuscleGroup.CARDIO.name().equals(group));
                ps.setString(5, item.sourceId());
                ps.setString(6, group);
                ps.setBoolean(7, isCardioCategory(item.category()));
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

    private static boolean isCardioCategory(String category) {
        return "cardio".equalsIgnoreCase(category);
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
        if (dataset.stream().anyMatch(item -> item.nameEs() == null || item.nameEs().isBlank()
                || item.description() == null || item.description().isBlank()
                || item.instructions() == null || item.instructions().size() < 3
                || item.instructions().stream().anyMatch(String::isBlank)
                || item.primaryMuscles() == null || item.primaryMuscles().isEmpty()
                || item.imageUrls() == null || item.imageUrls().size() != 2)) {
            throw new IllegalStateException("El catálogo contiene ejercicios incompletos");
        }
        if (dataset.stream().map(DatasetExercise::sourceId).distinct().count() != EXPECTED_COUNT) {
            throw new IllegalStateException("El catálogo contiene identificadores duplicados");
        }
        return dataset;
    }

    private record DatasetExercise(String sourceId, String name, String nameEs, String category, String equipment,
                                   String mechanic, List<String> primaryMuscles, List<String> secondaryMuscles,
                                   String description, List<String> instructions, List<String> imageUrls) {}
}
