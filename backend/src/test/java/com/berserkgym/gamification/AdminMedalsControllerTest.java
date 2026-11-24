package com.berserkgym.gamification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

import com.berserkgym.security.AuthUser;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class AdminMedalsControllerTest {

    @Test
    void listsSystemMedalsEvenWhenNoCustomMedalsExist() {
        AdminMedalsController controller = new AdminMedalsController(
                mock(MedalDefinitionRepository.class), mock(MedalMetricDefinitionRepository.class), mock(UserRepository.class));

        assertThat(controller.list())
                .hasSize(12)
                .extracting(AdminMedalsController.MedalDefinitionDto::name)
                .contains("Primer hierro", "Equilibrio", "Retador");
    }

    @Test
    void associatesCustomMetricWithTheNewMedal() {
        MedalDefinitionRepository definitions = mock(MedalDefinitionRepository.class);
        MedalMetricDefinitionRepository metrics = mock(MedalMetricDefinitionRepository.class);
        UserRepository users = mock(UserRepository.class);
        User admin = new User();
        admin.setId(1L);
        when(users.findById(1L)).thenReturn(Optional.of(admin));
        MedalMetricDefinition metric = new MedalMetricDefinition();
        metric.setId(8L);
        metric.setName("Asistencia constante");
        metric.setSourceMetric(MedalMetric.MONTHLY_WORKOUTS);
        metric.setActive(true);
        when(metrics.findById(8L)).thenReturn(Optional.of(metric));
        when(definitions.save(any(MedalDefinition.class))).thenAnswer(invocation -> invocation.getArgument(0));
        AdminMedalsController controller = new AdminMedalsController(definitions, metrics, users);

        var result = controller.create(new AuthUser(1L, Role.ADMIN),
                new AdminMedalsController.MedalRequest("Constancia", "Entrena este mes.", "calendar",
                        MedalMetric.MONTHLY_WORKOUTS, 8L, 10.0, true));

        assertThat(result.metricDefinitionId()).isEqualTo(8L);
        assertThat(result.metricLabel()).isEqualTo("Asistencia constante");
        verify(definitions).save(argThat(definition -> definition.getMetricDefinition() == metric));
    }
}
