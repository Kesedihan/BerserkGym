package com.berserkgym.exercise;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.sql.PreparedStatement;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.ApplicationArguments;
import org.springframework.jdbc.core.BatchPreparedStatementSetter;
import org.springframework.jdbc.core.JdbcTemplate;

@ExtendWith(MockitoExtension.class)
class ExerciseCatalogBootstrapTest {

    @Mock ExerciseRepository exercises;
    @Mock JdbcTemplate jdbc;

    @Test
    void importsSpanishInstructionsAndMappedCatalogRowsOnFirstStart() throws Exception {
        when(exercises.countBySourceIdIsNotNull()).thenReturn(0L, 1324L);
        when(jdbc.batchUpdate(anyString(), any(BatchPreparedStatementSetter.class))).thenAnswer(invocation -> {
            String sql = invocation.getArgument(0);
            BatchPreparedStatementSetter batch = invocation.getArgument(1);
            PreparedStatement statement = mock(PreparedStatement.class);
            batch.setValues(statement, 0);

            if (sql.startsWith("INSERT")) {
                assertThat(batch.getBatchSize()).isEqualTo(1324);
                verify(statement).setString(1, "0001");
                verify(statement).setString(3, "CORE");
                verify(statement).setString(4, "UNKNOWN");
                verify(statement).setString(5, "Peso corporal");
                verify(statement).setString(6, "abdominales");
                verify(statement).setString(eq(9), contains("Túmbate"));
                verify(statement).setString(eq(10), contains("/exercises/3_4_Sit-Up/0.jpg"));
                verify(statement).setString(eq(11), contains("/exercises/3_4_Sit-Up/1.jpg"));
                verify(statement).setBoolean(12, true);
            } else {
                assertThat(batch.getBatchSize()).isEqualTo(134);
                verify(statement).setString(eq(1), contains("/exercises/3_4_Sit-Up/0.jpg"));
                verify(statement).setString(eq(2), contains("/exercises/3_4_Sit-Up/1.jpg"));
                verify(statement).setString(3, "0001");
            }
            return new int[batch.getBatchSize()];
        });

        new ExerciseCatalogBootstrap(exercises, jdbc, new ObjectMapper()).run(mock(ApplicationArguments.class));

        verify(jdbc, times(2)).batchUpdate(anyString(), any(BatchPreparedStatementSetter.class));
        verify(exercises, times(2)).countBySourceIdIsNotNull();
    }

    @Test
    void fillsMissingRowsWhenCatalogWasOnlyPartiallyImported() throws Exception {
        when(exercises.countBySourceIdIsNotNull()).thenReturn(400L, 1324L);
        when(jdbc.batchUpdate(anyString(), any(BatchPreparedStatementSetter.class)))
                .thenAnswer(invocation -> new int[((BatchPreparedStatementSetter) invocation.getArgument(1)).getBatchSize()]);

        new ExerciseCatalogBootstrap(exercises, jdbc, new ObjectMapper()).run(mock(ApplicationArguments.class));

        verify(jdbc, times(2)).batchUpdate(anyString(), any(BatchPreparedStatementSetter.class));
        verify(exercises, times(2)).countBySourceIdIsNotNull();
    }

    @Test
    void updatesMissingImagesWithoutReimportingAnExistingCatalog() throws Exception {
        when(exercises.countBySourceIdIsNotNull()).thenReturn(1324L);
        when(jdbc.batchUpdate(anyString(), any(BatchPreparedStatementSetter.class))).thenAnswer(invocation -> {
            BatchPreparedStatementSetter batch = invocation.getArgument(1);
            assertThat(batch.getBatchSize()).isEqualTo(134);
            PreparedStatement statement = mock(PreparedStatement.class);
            batch.setValues(statement, 0);
            verify(statement).setString(3, "0001");
            return new int[batch.getBatchSize()];
        });

        new ExerciseCatalogBootstrap(exercises, jdbc, new ObjectMapper()).run(mock(ApplicationArguments.class));

        verify(jdbc).batchUpdate(anyString(), any(BatchPreparedStatementSetter.class));
    }
}
