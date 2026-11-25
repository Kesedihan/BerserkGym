package com.berserkgym.whatsapp;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.berserkgym.user.User;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class WhatsAppReminderTemplateServiceTest {

    @Test
    void rendersTheMemberAndPlanDetailTokens() {
        WhatsAppReminderTemplateRepository repository = mock(WhatsAppReminderTemplateRepository.class);
        WhatsAppReminderTemplate template = new WhatsAppReminderTemplate();
        template.setId(1L);
        template.setTemplate("Hola {nombre}, {detallePlan}.");
        when(repository.findById(1L)).thenReturn(Optional.of(template));

        WhatsAppReminderTemplateService service = new WhatsAppReminderTemplateService(
                repository, Clock.fixed(Instant.EPOCH, ZoneOffset.UTC));
        User user = new User();
        user.setNickname("Alex");

        assertThat(service.render(user, "tu plan vence hoy"))
                .isEqualTo("Hola Alex, tu plan vence hoy.");
    }
}
