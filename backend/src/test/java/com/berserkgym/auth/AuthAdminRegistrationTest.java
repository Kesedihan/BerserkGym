package com.berserkgym.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.berserkgym.auth.AuthDtos.RegisterRequest;
import com.berserkgym.common.AppProperties;
import com.berserkgym.security.JwtService;
import com.berserkgym.user.BodyWeightLog;
import com.berserkgym.user.BodyWeightLogRepository;
import com.berserkgym.user.Role;
import com.berserkgym.user.StrengthReferenceSex;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;

class AuthAdminRegistrationTest {

    @Test
    void createsAthleteWithoutStartingAnAthleteSession() {
        UserRepository users = mock(UserRepository.class);
        BodyWeightLogRepository weightLogs = mock(BodyWeightLogRepository.class);
        RefreshTokenRepository refreshTokens = mock(RefreshTokenRepository.class);
        JwtService jwt = mock(JwtService.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        Clock clock = Clock.fixed(Instant.parse("2026-12-02T12:00:00Z"), ZoneOffset.UTC);
        AuthService auth = new AuthService(users, weightLogs, refreshTokens,
                mock(PasswordResetTokenRepository.class), encoder, jwt,
                mock(MessageSender.class), mock(AppProperties.class), clock, mock(RefreshTokenCipher.class));
        RegisterRequest request = new RegisterRequest(
                "Ana Pérez", "ana.perez", "300 123 4567", "ana@example.com", "StrongPass1",
                65.0, 170, LocalDate.of(1999, 4, 1), StrengthReferenceSex.F, true);
        when(encoder.encode("StrongPass1")).thenReturn("hashed-password");
        when(users.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(42L);
            return saved;
        });

        var result = auth.registerForAdmin(request);

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(users).save(userCaptor.capture());
        User created = userCaptor.getValue();
        assertThat(result.id()).isEqualTo(42L);
        assertThat(result.memberCode()).isEqualTo("BG-0042");
        assertThat(created.getRole()).isEqualTo(Role.USER);
        assertThat(created.isAthleteAccess()).isTrue();
        assertThat(created.getPhone()).isEqualTo("+573001234567");
        assertThat(created.getEmail()).isEqualTo("ana@example.com");
        assertThat(created.getPasswordHash()).isEqualTo("hashed-password");
        assertThat(created.getBirthYear()).isEqualTo(1999);
        assertThat(created.getWeightKg()).isEqualTo(65.0);
        assertThat(created.getHeightCm()).isEqualTo(170);
        assertThat(created.getStrengthReferenceSex()).isEqualTo(StrengthReferenceSex.F);
        assertThat(created.isWhatsappOptIn()).isTrue();
        ArgumentCaptor<BodyWeightLog> weightCaptor = ArgumentCaptor.forClass(BodyWeightLog.class);
        verify(weightLogs).save(weightCaptor.capture());
        assertThat(weightCaptor.getValue().getWeightKg()).isEqualTo(65.0);
        assertThat(weightCaptor.getValue().getLoggedOn()).isEqualTo(LocalDate.of(2026, 12, 2));
        verifyNoInteractions(refreshTokens, jwt);
    }
}
