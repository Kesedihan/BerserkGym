package com.berserkgym.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.whatsapp.WhatsAppOutboxService;
import java.util.List;
import org.junit.jupiter.api.Test;

class WhatsAppAdminServiceTest {

    @Test
    void queuesOnlyEligibleRecipientsAndReportsThoseSkipped() {
        UserRepository users = mock(UserRepository.class);
        WhatsAppOutboxService outbox = mock(WhatsAppOutboxService.class);
        User consenting = user(1L, Role.USER, true);
        User optedOut = user(2L, Role.USER, false);
        User staff = user(3L, Role.ADMIN, true);
        consenting.setNickname("Alex");
        optedOut.setNickname("Sam");
        List<Long> ids = List.of(1L, 2L, 3L, 4L);
        when(users.findAllById(ids)).thenReturn(List.of(consenting, optedOut, staff));
        when(outbox.isEnabled()).thenReturn(true);
        when(outbox.enqueue(consenting, "ADMIN_CUSTOM", "Hola Alex"))
                .thenReturn(WhatsAppOutboxService.EnqueueResult.QUEUED);
        when(outbox.enqueue(optedOut, "ADMIN_CUSTOM", "Hola Sam"))
                .thenReturn(WhatsAppOutboxService.EnqueueResult.NO_CONSENT);

        WhatsAppAdminService service = new WhatsAppAdminService(users, outbox);
        var result = service.sendCustomMessage(ids, " Hola {nombre} ");

        assertThat(result.queued()).isEqualTo(1);
        assertThat(result.skippedConsent()).isEqualTo(1);
        assertThat(result.invalidPhone()).isZero();
        assertThat(result.skippedIneligible()).isEqualTo(2);
    }

    private static User user(long id, Role role, boolean optedIn) {
        User user = new User();
        user.setId(id);
        user.setRole(role);
        user.setWhatsappOptIn(optedIn);
        return user;
    }
}
