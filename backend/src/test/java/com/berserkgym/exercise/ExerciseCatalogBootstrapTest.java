package com.berserkgym.exercise;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

import java.sql.PreparedStatement;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.ApplicationArguments;
import org.springframework.jdbc.core.BatchPreparedStatementSetter;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.json.JsonMapper;

@ExtendWith(MockitoExtension.class)
class ExerciseCatalogBootstrapTest {

    @Mock JdbcTemplate jdbc;

    @Test
    void importsTheSelectedCatalogWithImagesAndPrimaryMuscleMappings() throws Exception {
        when(jdbc.batchUpdate(anyString(), any(BatchPreparedStatementSetter.class))).thenAnswer(invocation -> {
            String sql = invocation.getArgument(0);
            BatchPreparedStatementSetter batch = invocation.getArgument(1);
            PreparedStatement statement = mock(PreparedStatement.class);
            batch.setValues(statement, 0);

            if (sql.startsWith("INSERT")) {
                assertThat(batch.getBatchSize()).isEqualTo(119);
                verify(statement).setString(1, "Barbell_Bench_Press_-_Medium_Grip");
                verify(statement).setString(2, "Press de banca plano con barra");
                verify(statement).setString(3, "CHEST");
                verify(statement).setString(4, "COMPOUND");
                verify(statement).setString(5, "Barra");
                verify(statement).setString(6, "BENCH");
                verify(statement).setString(7, "pecho");
                verify(statement).setString(eq(10), contains("pecho"));
                verify(statement).setString(eq(11), contains("Ajusta"));
                verify(statement).setString(eq(12), contains("/exercises/Barbell_Bench_Press_-_Medium_Grip/0.jpg"));
                verify(statement).setString(eq(13), contains("/exercises/Barbell_Bench_Press_-_Medium_Grip/1.jpg"));
                assertThat(catalogLiftKeys(batch))
                        .containsEntry("Barbell_Bench_Press_-_Medium_Grip", "BENCH")
                        .containsEntry("Barbell_Squat", "SQUAT")
                        .containsEntry("Barbell_Deadlift", "DEADLIFT");
                assertThat(catalogMuscleGroups(batch))
                        .containsEntry("Barbell_Deadlift", "BACK")
                        .containsEntry("Barbell_Hip_Thrust", "GLUTES")
                        .containsEntry("Triceps_Pushdown_-_Rope_Attachment", "TRICEPS");
                assertThat(catalogRankability(batch)).containsEntry("Running_Treadmill", false);
                assertThat(catalogNames(batch))
                        .containsEntry("Barbell_Bench_Press_-_Medium_Grip", "Press de banca plano con barra")
                        .containsEntry("Pendulum_Squat_BerserkGym", "Sentadilla péndulo en máquina")
                        .containsEntry("Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench",
                                "Pájaros inclinados con mancuernas");
                PreparedStatement pendulum = mock(PreparedStatement.class);
                batch.setValues(pendulum, catalogIndex(batch, 1, "Pendulum_Squat_BerserkGym"));
                verify(pendulum).setString(1, "Pendulum_Squat_BerserkGym");
                verify(pendulum).setString(3, "QUADRICEPS");
                verify(pendulum).setString(5, "Máquina");
                verify(pendulum).setString(eq(11), contains("Suelta el seguro"));
                verify(pendulum).setString(12, "/exercises/pendulum-squat-start.svg");
                verify(pendulum).setString(eq(13), contains("/exercises/pendulum-squat-bottom.svg"));
                verify(pendulum).setBoolean(14, true);
            } else if (sql.contains("SET name =")) {
                assertThat(batch.getBatchSize()).isEqualTo(119);
                verify(statement).setString(1, "Press de banca plano con barra");
                verify(statement).setString(eq(2), contains("pecho"));
                verify(statement).setString(eq(3), contains("Ajusta"));
                verify(statement).setString(4, "Barbell_Bench_Press_-_Medium_Grip");
            } else if (sql.contains("SET muscle_group =")) {
                assertThat(batch.getBatchSize()).isEqualTo(119);
                verify(statement).setString(1, "CHEST");
                verify(statement).setBoolean(2, false);
                verify(statement).setString(3, "CHEST");
                verify(statement).setBoolean(4, true);
                verify(statement).setString(5, "Barbell_Bench_Press_-_Medium_Grip");
                verify(statement).setString(6, "CHEST");
                verify(statement).setBoolean(7, false);
                PreparedStatement cardioStatement = mock(PreparedStatement.class);
                batch.setValues(cardioStatement, catalogIndex(batch, 5, "Running_Treadmill"));
                verify(cardioStatement).setString(5, "Running_Treadmill");
                verify(cardioStatement).setBoolean(2, true);
                verify(cardioStatement).setBoolean(7, true);
            } else {
                assertThat(batch.getBatchSize()).isEqualTo(119);
                verify(statement).setString(eq(1), contains("/exercises/Barbell_Bench_Press_-_Medium_Grip/0.jpg"));
                verify(statement).setString(3, "Barbell_Bench_Press_-_Medium_Grip");
            }
            return new int[batch.getBatchSize()];
        });

        new ExerciseCatalogBootstrap(jdbc, JsonMapper.builder().build()).run(mock(ApplicationArguments.class));

        verify(jdbc, times(4)).batchUpdate(anyString(), any(BatchPreparedStatementSetter.class));
        verify(jdbc).update(contains("source_id NOT IN"), any(Object[].class));
        verify(jdbc).update(contains("source_id IN"), any(Object[].class));
    }

    private static int catalogIndex(BatchPreparedStatementSetter batch, int sourceIdParameter,
                                    String expectedSourceId) throws Exception {
        for (int i = 0; i < batch.getBatchSize(); i++) {
            PreparedStatement row = mock(PreparedStatement.class);
            batch.setValues(row, i);
            ArgumentCaptor<String> sourceId = ArgumentCaptor.forClass(String.class);
            verify(row).setString(eq(sourceIdParameter), sourceId.capture());
            if (expectedSourceId.equals(sourceId.getValue())) return i;
        }
        throw new AssertionError("Exercise not found in catalog: " + expectedSourceId);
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
            if (liftKey.getValue() != null) liftKeys.put(sourceId.getValue(), liftKey.getValue());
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

    private static Map<String, Boolean> catalogRankability(BatchPreparedStatementSetter batch) throws Exception {
        Map<String, Boolean> rankability = new HashMap<>();
        for (int i = 0; i < batch.getBatchSize(); i++) {
            PreparedStatement row = mock(PreparedStatement.class);
            batch.setValues(row, i);
            ArgumentCaptor<String> sourceId = ArgumentCaptor.forClass(String.class);
            ArgumentCaptor<Boolean> rankable = ArgumentCaptor.forClass(Boolean.class);
            verify(row).setString(eq(1), sourceId.capture());
            verify(row).setBoolean(eq(14), rankable.capture());
            rankability.put(sourceId.getValue(), rankable.getValue());
        }
        return rankability;
    }
}
