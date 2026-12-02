package com.berserkgym.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.berserkgym.auth.AuthDtos.LoginRequest;
import com.berserkgym.common.ApiException;
import com.berserkgym.common.AppProperties;
import com.berserkgym.security.JwtService;
import com.berserkgym.user.BodyWeightLogRepository;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;

class RefreshTokenSessionTest {

    private static final Instant NOW = Instant.parse("2026-12-01T12:00:00Z");
    private static final String NEXT_RAW = "next-refresh-token";

    @Test
    void rememberMeControlsSlidingAndAbsoluteRefreshExpirations() {
        Fixture remembered = fixture();
        User user = user();
        when(remembered.users.findByEmailIgnoreCase("athlete@example.com")).thenReturn(Optional.of(user));

        remembered.service.login(new LoginRequest("athlete@example.com", "secret", true));
        ArgumentCaptor<RefreshToken> saved = ArgumentCaptor.forClass(RefreshToken.class);
        verify(remembered.refreshTokens).save(saved.capture());
        assertThat(saved.getValue().isRememberMe()).isTrue();
        assertThat(saved.getValue().getExpiresAt()).isEqualTo(NOW.plus(Duration.ofDays(60)));
        assertThat(saved.getValue().getAbsoluteExpiresAt()).isEqualTo(NOW.plus(Duration.ofDays(90)));

        Fixture shortSession = fixture();
        when(shortSession.users.findByEmailIgnoreCase("athlete@example.com")).thenReturn(Optional.of(user));
        shortSession.service.login(new LoginRequest("athlete@example.com", "secret", false));
        saved = ArgumentCaptor.forClass(RefreshToken.class);
        verify(shortSession.refreshTokens).save(saved.capture());
        assertThat(saved.getValue().isRememberMe()).isFalse();
        assertThat(saved.getValue().getExpiresAt()).isEqualTo(NOW.plus(Duration.ofHours(24)));
        assertThat(saved.getValue().getAbsoluteExpiresAt()).isEqualTo(NOW.plus(Duration.ofHours(24)));
    }

    @Test
    void loginDefaultsToRememberMeWhenFlagIsNull() {
        Fixture fixture = fixture();
        when(fixture.users.findByEmailIgnoreCase("athlete@example.com")).thenReturn(Optional.of(user()));

        fixture.service.login(new LoginRequest("athlete@example.com", "secret", null));

        ArgumentCaptor<RefreshToken> saved = ArgumentCaptor.forClass(RefreshToken.class);
        verify(fixture.refreshTokens).save(saved.capture());
        assertThat(saved.getValue().isRememberMe()).isTrue();
    }

    @Test
    void rotationWithinGraceReturnsSameDescendantWithoutRevokingFamily() {
        Fixture fixture = fixture();
        UUID family = UUID.randomUUID();
        User user = user();

        RefreshToken rotated = token(user, family, false);
        rotated.setRevoked(true);
        rotated.setRevokedAt(NOW.minusSeconds(2));
        rotated.setGraceExpiresAt(NOW.plusSeconds(10));
        rotated.setGraceRefreshTokenCiphertext("ciphertext");

        RefreshToken descendant = token(user, family, true);
        descendant.setTokenHash(com.berserkgym.auth.Hashing.sha256(NEXT_RAW));

        when(fixture.refreshTokens.findByTokenHashForUpdate(anyString())).thenReturn(Optional.of(rotated));
        when(fixture.refreshTokens.findByTokenHash(com.berserkgym.auth.Hashing.sha256(NEXT_RAW)))
                .thenReturn(Optional.of(descendant));
        when(fixture.cipher.decrypt("ciphertext")).thenReturn(NEXT_RAW);

        AuthDtos.AuthResponse response = fixture.service.refresh("original");

        assertThat(response.refreshToken()).isEqualTo(NEXT_RAW);
        verify(fixture.refreshTokens, org.mockito.Mockito.never()).revokeAllForFamily(any());
    }

    @Test
    void reuseOutsideGraceRevokesTheWholeFamily() {
        Fixture fixture = fixture();
        RefreshToken rotated = token(user(), UUID.randomUUID(), false);
        rotated.setRevoked(true);
        rotated.setRevokedAt(NOW.minusSeconds(20));
        rotated.setGraceExpiresAt(NOW.minusSeconds(8));

        when(fixture.refreshTokens.findByTokenHashForUpdate(anyString())).thenReturn(Optional.of(rotated));

        assertThatThrownBy(() -> fixture.service.refresh("stolen"))
                .isInstanceOf(ApiException.class)
                .extracting("code")
                .isEqualTo("INVALID_REFRESH");
        verify(fixture.refreshTokens).revokeAllForFamily(rotated.getFamilyId());
    }

    @Test
    void refreshCannotExtendPastAbsoluteRememberMeLimit() {
        Fixture fixture = fixture();
        User user = user();
        RefreshToken parent = token(user, UUID.randomUUID(), true);
        parent.setExpiresAt(NOW.plusSeconds(1));
        parent.setAbsoluteExpiresAt(NOW.plus(Duration.ofDays(89)));

        when(fixture.refreshTokens.findByTokenHashForUpdate(anyString())).thenReturn(Optional.of(parent));

        fixture.service.refresh("original");

        ArgumentCaptor<RefreshToken> saved = ArgumentCaptor.forClass(RefreshToken.class);
        verify(fixture.refreshTokens, org.mockito.Mockito.atLeastOnce()).save(saved.capture());
        assertThat(saved.getAllValues()).anySatisfy(token ->
                assertThat(token.getAbsoluteExpiresAt()).isEqualTo(NOW.plus(Duration.ofDays(89))));
    }

    private static RefreshToken token(User user, UUID family, boolean rememberMe) {
        RefreshToken token = new RefreshToken();
        token.setUser(user);
        token.setFamilyId(family);
        token.setRememberMe(rememberMe);
        token.setExpiresAt(NOW.plus(Duration.ofDays(60)));
        token.setAbsoluteExpiresAt(NOW.plus(Duration.ofDays(90)));
        token.setCreatedAt(NOW);
        return token;
    }

    private static User user() {
        User user = new User();
        user.setId(7L);
        user.setEmail("athlete@example.com");
        user.setFullName("Atleta");
        user.setNickname("Atleta");
        user.setEnabled(true);
        user.setPasswordHash("encoded");
        return user;
    }

    private record Fixture(AuthService service, UserRepository users, RefreshTokenRepository refreshTokens,
                           RefreshTokenCipher cipher) {}

    private static Fixture fixture() {
        UserRepository users = mock(UserRepository.class);
        RefreshTokenRepository refreshTokens = mock(RefreshTokenRepository.class);
        PasswordResetTokenRepository resetTokens = mock(PasswordResetTokenRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        JwtService jwt = mock(JwtService.class);
        RefreshTokenCipher cipher = mock(RefreshTokenCipher.class);
        when(encoder.matches(anyString(), anyString())).thenReturn(true);
        when(jwt.accessToken(any(User.class))).thenReturn("access-token");
        when(jwt.accessTtlSeconds()).thenReturn(1_200L);
        when(cipher.encrypt(anyString())).thenReturn("ciphertext");

        AppProperties properties = new AppProperties("America/Bogota", "http://localhost:5173", List.of(),
                new AppProperties.Jwt("dGVzdC1zZWNyZXQtMzItYnl0ZXMtbG9uZw==", Duration.ofMinutes(20),
                        Duration.ofDays(30), Duration.ofMinutes(5)),
                new AppProperties.Subscription(5, BigDecimal.valueOf(50_000), "Mensual"),
                new AppProperties.Admin("+573000000000", "password", "Admin", "admin"),
                new AppProperties.Push(""));
        AuthService service = new AuthService(users, mock(BodyWeightLogRepository.class), refreshTokens,
                resetTokens, encoder, jwt, mock(MessageSender.class), properties,
                Clock.fixed(NOW, ZoneOffset.UTC), cipher);
        return new Fixture(service, users, refreshTokens, cipher);
    }
}
