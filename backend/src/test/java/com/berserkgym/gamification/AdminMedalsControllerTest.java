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
                mock(MedalDefinitionRepository.class), mock(UserRepository.class));

        assertThat(controller.list())
                .hasSize(12)
                .extracting(AdminMedalsController.MedalDefinitionDto::name)
                .contains("Primer hierro", "Equilibrio", "Retador");
    }

    @Test
    void createsMedalsUsingOnlyBuiltInMetrics() {
        MedalDefinitionRepository definitions = mock(MedalDefinitionRepository.class);
        UserRepository users = mock(UserRepository.class);
        User admin = new User();
        admin.setId(1L);
        when(users.findById(1L)).thenReturn(Optional.of(admin));
        when(definitions.save(any(MedalDefinition.class))).thenAnswer(invocation -> invocation.getArgument(0));
        AdminMedalsController controller = new AdminMedalsController(definitions, users);

        var result = controller.create(new AuthUser(1L, Role.ADMIN),
                new AdminMedalsController.MedalRequest("Constancia", "Entrena este mes.", "calendar",
                        MedalMetric.MONTHLY_WORKOUTS, 10.0, true));

        assertThat(result.metricLabel()).isEqualTo("Entrenos del mes");
        verify(definitions).save(argThat(definition -> definition.getMetric() == MedalMetric.MONTHLY_WORKOUTS));
    }

    @Test
    void deletesCustomMedalsButNeverLooksUpSystemDefinitions() {
        MedalDefinitionRepository definitions = mock(MedalDefinitionRepository.class);
        MedalDefinition medal = new MedalDefinition();
        medal.setId(42L);
        when(definitions.findById(42L)).thenReturn(Optional.of(medal));
        AdminMedalsController controller = new AdminMedalsController(definitions, mock(UserRepository.class));

        controller.delete(42L);

        verify(definitions).delete(medal);
    }

    @Test
    void editsAllCustomMedalFieldsWithoutChangingItsActiveState() {
        MedalDefinitionRepository definitions = mock(MedalDefinitionRepository.class);
        MedalDefinition medal = new MedalDefinition();
        medal.setId(42L);
        medal.setName("Constancia");
        medal.setDescription("Entrena.");
        medal.setIcon("calendar");
        medal.setMetric(MedalMetric.WORKOUTS);
        medal.setTarget(10);
        medal.setActive(false);
        when(definitions.findById(42L)).thenReturn(Optional.of(medal));
        AdminMedalsController controller = new AdminMedalsController(definitions, mock(UserRepository.class));

        var updated = controller.update(42L, new AdminMedalsController.MedalRequest(
                "Disciplina", "Completa veinte entrenos.", "dumbbell", MedalMetric.MONTHLY_WORKOUTS, 20.0, false));

        assertThat(updated.name()).isEqualTo("Disciplina");
        assertThat(updated.metric()).isEqualTo(MedalMetric.MONTHLY_WORKOUTS);
        assertThat(updated.target()).isEqualTo(20);
        assertThat(updated.active()).isFalse();
    }
}
