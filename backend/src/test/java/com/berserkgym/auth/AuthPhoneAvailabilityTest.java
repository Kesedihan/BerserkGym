package com.berserkgym.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import com.berserkgym.common.AppProperties;
import com.berserkgym.security.JwtService;
import com.berserkgym.subscription.MembershipPricingRepository;
import com.berserkgym.user.BodyWeightLogRepository;
import com.berserkgym.user.UserRepository;
import java.time.Clock;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthPhoneAvailabilityTest {

    @Mock UserRepository users;
    @Mock BodyWeightLogRepository weightLogs;
    @Mock RefreshTokenRepository refreshTokens;
    @Mock PasswordResetTokenRepository resetTokens;
    @Mock PasswordEncoder encoder;
    @Mock JwtService jwt;
    @Mock MessageSender messages;
    @Mock AppProperties props;
    @Mock MembershipPricingRepository pricing;
    @Mock Clock clock;

    @InjectMocks AuthService auth;

    @Test
    void reportsNationalNumberAsUnavailableWhenE164PhoneExists() {
        when(users.existsByPhone("+573001234567")).thenReturn(true);

        assertThat(auth.phoneAvailable("3001234567")).isFalse();
    }

    @Test
    void reportsNumberAsUnavailableWhenLegacyNationalFormatExists() {
        when(users.existsByPhone("+573001234567")).thenReturn(false);
        when(users.existsByPhone("3001234567")).thenReturn(true);

        assertThat(auth.phoneAvailable("+57 300 123 4567")).isFalse();
    }

    @Test
    void reportsNumberAsAvailableWhenNoStoredFormatExists() {
        assertThat(auth.phoneAvailable("3001234567")).isTrue();
    }
}
