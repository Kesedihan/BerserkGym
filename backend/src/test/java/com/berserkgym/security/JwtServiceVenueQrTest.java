package com.berserkgym.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.berserkgym.common.AppProperties;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.List;
import org.junit.jupiter.api.Test;

class JwtServiceVenueQrTest {

    private static final String SECRET = Base64.getEncoder().encodeToString(
            "0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8));

    @Test
    void venueQrIsDeterministicAndHasNoTimeExpiration() {
        Instant issuedAt = Instant.parse("2026-01-01T10:00:00Z");
        JwtService issuer = new JwtService(properties(), Clock.fixed(issuedAt, ZoneOffset.UTC));
        String first = issuer.venueQrToken(1L, 7, issuedAt);
        String same = issuer.venueQrToken(1L, 7, issuedAt);
        String regenerated = issuer.venueQrToken(1L, 8, issuedAt);

        JwtService verifier = new JwtService(properties(),
                Clock.fixed(Instant.parse("2046-01-01T10:00:00Z"), ZoneOffset.UTC));

        assertThat(first).isEqualTo(same);
        assertThat(regenerated).isNotEqualTo(first);
        assertThat(verifier.parseVenueQr(first))
                .contains(new JwtService.VenueQrClaims(1L, 7));
    }

    private static AppProperties properties() {
        return new AppProperties("America/Bogota", "http://localhost:5173", List.of(),
                new AppProperties.Jwt(SECRET, Duration.ofHours(1), Duration.ofDays(30), Duration.ofMinutes(5)),
                new AppProperties.Subscription(5, BigDecimal.valueOf(50_000), "Mensual"),
                new AppProperties.Admin("+573000000000", "password", "Admin", "admin"),
                new AppProperties.Push("", "", "", ""));
    }
}
