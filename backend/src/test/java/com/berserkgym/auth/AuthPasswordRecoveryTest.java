package com.berserkgym.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.berserkgym.common.ApiException;
import com.berserkgym.common.AppProperties;
import com.berserkgym.security.JwtService;
import com.berserkgym.user.BodyWeightLogRepository;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthPasswordRecoveryTest {

    @Mock UserRepository users;
    @Mock BodyWeightLogRepository weightLogs;
    @Mock RefreshTokenRepository refreshTokens;
    @Mock PasswordResetTokenRepository resetTokens;
    @Mock PasswordEncoder encoder;
    @Mock JwtService jwt;
    @Mock MessageSender messages;
    @Mock AppProperties props;
    @Mock Clock clock;

    @InjectMocks AuthService auth;

    @Test
    void recoverySendsResetLinkToTheAccountEmail() {
        User user = new User();
        user.setId(45L);
        user.setEmail("nia@example.com");
        when(messages.emailEnabled()).thenReturn(true);
        when(users.findByEmailIgnoreCase("nia@example.com")).thenReturn(Optional.of(user));
        when(clock.instant()).thenReturn(Instant.parse("2026-12-01T12:00:00Z"));
        when(props.frontendUrl()).thenReturn("https://berserkgym.example");

        auth.forgotPassword("nia@example.com");

        org.mockito.ArgumentCaptor<String> message = org.mockito.ArgumentCaptor.forClass(String.class);
        org.mockito.ArgumentCaptor<String> html = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(messages).sendEmail(org.mockito.ArgumentMatchers.eq("nia@example.com"),
                org.mockito.ArgumentMatchers.eq("Recupera tu cuenta de BerserkGym"), message.capture(), html.capture());
        assertThat(message.getValue()).contains("https://berserkgym.example/reset-password?id=nia%40example.com&code=");
        assertThat(message.getValue()).contains("(válido 15 min)");
        assertThat(html.getValue())
                .contains("BerserkGym", "logoBerserk.jpeg", "Crear nueva contraseña")
                .contains("https://berserkgym.example/reset-password?id=nia%40example.com&amp;code=");
    }

    @Test
    void recoveryDoesNotLookUpPhoneNumbers() {
        when(messages.emailEnabled()).thenReturn(true);

        auth.forgotPassword("+573001234567");

        verify(users, never()).findByPhone(org.mockito.ArgumentMatchers.anyString());
        verifyNoInteractions(resetTokens);
        verify(messages, never()).sendEmail(org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.anyString());
    }

    @Test
    void recoveryReportsMissingEmailConfiguration() {
        when(messages.emailEnabled()).thenReturn(false);

        assertThatThrownBy(() -> auth.forgotPassword("nia@example.com"))
                .isInstanceOf(ApiException.class)
                .satisfies(error -> assertThat(((ApiException) error).getStatus()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));

        verifyNoInteractions(users, resetTokens);
    }
}
