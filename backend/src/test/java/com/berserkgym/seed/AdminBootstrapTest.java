package com.berserkgym.seed;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.berserkgym.common.AppProperties;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;

class AdminBootstrapTest {

    @Test
    void createsAdminWithNormalizedRecoveryEmail() {
        UserRepository users = mock(UserRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        AppProperties properties = mock(AppProperties.class);
        AppProperties.Admin adminProperties = new AppProperties.Admin(
                "+573000000000", "secret", "Admin", "admin", " Admin.Recovery@Example.com ");
        when(users.existsByRole(Role.ADMIN)).thenReturn(false);
        when(users.existsByEmailIgnoreCase("admin.recovery@example.com")).thenReturn(false);
        when(properties.admin()).thenReturn(adminProperties);
        when(encoder.encode("secret")).thenReturn("encoded-secret");
        when(users.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            user.setId(7L);
            return user;
        });

        AdminBootstrap bootstrap = new AdminBootstrap(users, encoder, properties,
                Clock.fixed(Instant.parse("2026-12-04T15:00:00Z"), ZoneOffset.UTC));
        bootstrap.run(new DefaultApplicationArguments(new String[0]));

        var saved = org.mockito.ArgumentCaptor.forClass(User.class);
        verify(users, org.mockito.Mockito.times(2)).save(saved.capture());
        User created = saved.getAllValues().getFirst();
        assertThat(created.getPhone()).isEqualTo("+573000000000");
        assertThat(created.getEmail()).isEqualTo("admin.recovery@example.com");
        assertThat(created.getPasswordHash()).isEqualTo("encoded-secret");
    }

    @Test
    void refusesToCreateAdminWithEmailAlreadyInUse() {
        UserRepository users = mock(UserRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        AppProperties properties = mock(AppProperties.class);
        when(users.existsByRole(Role.ADMIN)).thenReturn(false);
        when(users.existsByEmailIgnoreCase("admin@example.com")).thenReturn(true);
        when(properties.admin()).thenReturn(
                new AppProperties.Admin("+573000000000", "secret", "Admin", "admin", "admin@example.com"));

        AdminBootstrap bootstrap = new AdminBootstrap(users, encoder, properties, Clock.systemUTC());

        assertThatThrownBy(() -> bootstrap.run(new DefaultApplicationArguments(new String[0])))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADMIN_EMAIL");
        verify(users, never()).save(any(User.class));
    }

    @Test
    void doesNotChangeExistingAdmin() {
        UserRepository users = mock(UserRepository.class);
        AppProperties properties = mock(AppProperties.class);
        when(users.existsByRole(Role.ADMIN)).thenReturn(true);

        AdminBootstrap bootstrap = new AdminBootstrap(users, mock(PasswordEncoder.class), properties, Clock.systemUTC());
        bootstrap.run(new DefaultApplicationArguments(new String[0]));

        verify(users, never()).save(any(User.class));
        verify(properties, never()).admin();
    }
}
