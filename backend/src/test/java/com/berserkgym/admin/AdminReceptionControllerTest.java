package com.berserkgym.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

class AdminReceptionControllerTest {

    @Test
    void createsReceptionWithoutAthleteOrMembershipAccess() {
        UserRepository users = mock(UserRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        when(encoder.encode("Clave123")).thenReturn("hashed");
        when(users.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            user.setId(12L);
            return user;
        });
        AdminReceptionController controller = new AdminReceptionController(users, encoder,
                Clock.fixed(Instant.parse("2026-03-10T12:00:00Z"), ZoneOffset.UTC));

        var result = controller.createReception(new AdminReceptionController.ReceptionRequest(
                "Ana Recepción", "ana.recepcion", "300 123 4567", null, "Clave123"));

        assertThat(result.memberCode()).isEqualTo("BG-0012");
        assertThat(result.role()).isEqualTo(Role.RECEPTION);
        assertThat(result.athleteAccess()).isFalse();
    }
}
