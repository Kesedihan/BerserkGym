package com.berserkgym.exercise;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

import java.sql.PreparedStatement;
import java.util.HashMap;
import java.util.Map;
import org.mockito.ArgumentCaptor;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.ApplicationArguments;
import org.springframework.jdbc.core.BatchPreparedStatementSetter;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.json.JsonMapper;

@ExtendWith(MockitoExtension.class)
class ExerciseCatalogBootstrapTest {

    @Mock ExerciseRepository exercises;
    @Mock JdbcTemplate jdbc;

    @Test
    void importsSpanishNamesAndInstructionsWithMappedCatalogRowsOnFirstStart() throws Exception {
        when(exercises.countBySourceIdIsNotNull()).thenReturn(0L, 1324L);
        when(jdbc.batchUpdate(anyString(), any(BatchPreparedStatementSetter.class))).thenAnswer(invocation -> {
            String sql = invocation.getArgument(0);
            BatchPreparedStatementSetter batch = invocation.getArgument(1);
            PreparedStatement statement = mock(PreparedStatement.class);
            batch.setValues(statement, 0);

            if (sql.startsWith("INSERT")) {
                assertThat(batch.getBatchSize()).isEqualTo(1324);
                assertThat(sql).contains("lift_key");
                verify(statement).setString(1, "0001");
                verify(statement).setString(2, "Abdominales 3/4");
                verify(statement).setString(3, "CORE");
                verify(statement).setString(4, "UNKNOWN");
                verify(statement).setString(5, "Peso corporal");
                verify(statement).setString(6, null);
                verify(statement).setString(7, "abdominales");
                verify(statement).setString(eq(10), contains("Túmbate"));
                verify(statement).setString(eq(11), contains("/exercises/3_4_Sit-Up/0.jpg"));
                verify(statement).setString(eq(12), contains("/exercises/3_4_Sit-Up/1.jpg"));
                verify(statement).setBoolean(13, true);
                assertThat(catalogLiftKeys(batch)).containsEntry("0025", "BENCH")
                        .containsEntry("1436", "SQUAT").containsEntry("0032", "DEADLIFT");
                assertThat(catalogMuscleGroups(batch)).containsEntry("0032", "GLUTES")
                        .containsEntry("0058", "GLUTES").containsEntry("0116", "HAMSTRINGS");
                assertThat(catalogNames(batch))
                        .containsEntry("0025", "Press banca con barra")
                        .containsEntry("0282", "Abdominales en banco declinado")
                        .containsEntry("3236", "Hip Thrust con banda elástica de rodillas")
                        .containsEntry("3297", "Back Lever");
                assertThat(catalogNames(batch).values()).anyMatch(name -> name.length() > 100 && name.length() <= 150);
            } else if (sql.contains("SET name =")) {
                assertThat(batch.getBatchSize()).isEqualTo(1324);
                verify(statement).setString(1, "Abdominales 3/4");
                verify(statement).setString(2, "0001");
                verify(statement).setString(3, "Abdominales 3/4");
            } else if (sql.contains("SET muscle_group =")) {
                assertThat(batch.getBatchSize()).isEqualTo(1324);
                verify(statement).setString(1, "CORE");
                verify(statement).setString(2, "CORE");
                verify(statement).setBoolean(3, true);
                verify(statement).setString(4, "0001");
                verify(statement).setString(5, "CORE");
            } else {
                assertThat(batch.getBatchSize()).isEqualTo(134);
                verify(statement).setString(eq(1), contains("/exercises/3_4_Sit-Up/0.jpg"));
                verify(statement).setString(eq(2), contains("/exercises/3_4_Sit-Up/1.jpg"));
                verify(statement).setString(3, "0001");
            }
            return new int[batch.getBatchSize()];
        });

        new ExerciseCatalogBootstrap(exercises, jdbc, JsonMapper.builder().build()).run(mock(ApplicationArguments.class));

        verify(jdbc, times(4)).batchUpdate(anyString(), any(BatchPreparedStatementSetter.class));
        verify(exercises, times(2)).countBySourceIdIsNotNull();
    }

    private static Map<String, String> catalogLiftKeys(BatchPreparedStatementSetter batch) throws Exception {
        Map<String, String> liftKeys = new HashMap<>();
        for (int i = 0; i < batch.getBatchSize(); i++) {
            PreparedStatement row = mock(PreparedStatement.class);
            batch.setValues(row, i);
            ArgumentCaptor<String> sourceId = ArgumentCaptor.forClass(String.class);
            ArgumentCaptor<String> liftKey = ArgumentCaptor.forClass(String.class);
            verify(row).setString(eq(1), sourceId.capture());
            verify(row).setString(eq(6), liftKey.capture());
            if (liftKey.getValue() != null) {
                liftKeys.put(sourceId.getValue(), liftKey.getValue());
            }
        }
        return liftKeys;
    }

    private static Map<String, String> catalogMuscleGroups(BatchPreparedStatementSetter batch) throws Exception {
        Map<String, String> groups = new HashMap<>();
        for (int i = 0; i < batch.getBatchSize(); i++) {
            PreparedStatement row = mock(PreparedStatement.class);
            batch.setValues(row, i);
            ArgumentCaptor<String> sourceId = ArgumentCaptor.forClass(String.class);
            ArgumentCaptor<String> group = ArgumentCaptor.forClass(String.class);
            verify(row).setString(eq(1), sourceId.capture());
            verify(row).setString(eq(3), group.capture());
            groups.put(sourceId.getValue(), group.getValue());
        }
        return groups;
    }

    private static Map<String, String> catalogNames(BatchPreparedStatementSetter batch) throws Exception {
        Map<String, String> names = new HashMap<>();
        for (int i = 0; i < batch.getBatchSize(); i++) {
            PreparedStatement row = mock(PreparedStatement.class);
            batch.setValues(row, i);
            ArgumentCaptor<String> sourceId = ArgumentCaptor.forClass(String.class);
            ArgumentCaptor<String> name = ArgumentCaptor.forClass(String.class);
            verify(row).setString(eq(1), sourceId.capture());
            verify(row).setString(eq(2), name.capture());
            names.put(sourceId.getValue(), name.getValue());
        }
        return names;
    }

    @Test
    void fillsMissingRowsWhenCatalogWasOnlyPartiallyImported() throws Exception {
        when(exercises.countBySourceIdIsNotNull()).thenReturn(400L, 1324L);
        when(jdbc.batchUpdate(anyString(), any(BatchPreparedStatementSetter.class)))
                .thenAnswer(invocation -> new int[((BatchPreparedStatementSetter) invocation.getArgument(1)).getBatchSize()]);

        new ExerciseCatalogBootstrap(exercises, jdbc, JsonMapper.builder().build()).run(mock(ApplicationArguments.class));

        verify(jdbc, times(4)).batchUpdate(anyString(), any(BatchPreparedStatementSetter.class));
        verify(exercises, times(2)).countBySourceIdIsNotNull();
    }

    @Test
    void updatesMissingImagesWithoutReimportingAnExistingCatalog() throws Exception {
        when(exercises.countBySourceIdIsNotNull()).thenReturn(1324L);
        when(jdbc.batchUpdate(anyString(), any(BatchPreparedStatementSetter.class))).thenAnswer(invocation -> {
            String sql = invocation.getArgument(0);
            BatchPreparedStatementSetter batch = invocation.getArgument(1);
            PreparedStatement statement = mock(PreparedStatement.class);
            batch.setValues(statement, 0);
            if (sql.contains("SET name =")) {
                assertThat(batch.getBatchSize()).isEqualTo(1324);
                verify(statement).setString(1, "Abdominales 3/4");
                verify(statement).setString(2, "0001");
                verify(statement).setString(3, "Abdominales 3/4");
            } else if (sql.contains("SET muscle_group =")) {
                assertThat(batch.getBatchSize()).isEqualTo(1324);
                verify(statement).setString(1, "CORE");
                verify(statement).setString(2, "CORE");
                verify(statement).setBoolean(3, true);
                verify(statement).setString(4, "0001");
                verify(statement).setString(5, "CORE");
            } else {
                assertThat(batch.getBatchSize()).isEqualTo(134);
                verify(statement).setString(3, "0001");
            }
            return new int[batch.getBatchSize()];
        });

        new ExerciseCatalogBootstrap(exercises, jdbc, JsonMapper.builder().build()).run(mock(ApplicationArguments.class));

        verify(jdbc, times(3)).batchUpdate(anyString(), any(BatchPreparedStatementSetter.class));
    }
}
