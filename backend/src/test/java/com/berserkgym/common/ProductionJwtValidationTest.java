package com.berserkgym.common;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.List;
import org.junit.jupiter.api.Test;

class ProductionJwtValidationTest {

    @Test
    void rejectsMissingDevelopmentAndShortSecretsInProd() {
        AppProperties missing = properties(null);
        assertThatThrownBy(missing::validateProductionJwtSecret)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("prod");

        AppProperties shortSecret = properties(Base64.getEncoder().encodeToString(
                "short-secret".getBytes(StandardCharsets.UTF_8)));
        assertThatThrownBy(shortSecret::validateProductionJwtSecret)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("32 bytes");

        AppProperties development = properties(
                "NAUaY+LXAUklk1OKnRGnk0NSCtZn4/4Z9zvRmtOkTogiwSvz5pJ/3qOd4EO+n1rORQJqX6mMbKlVRs5RBKla3A==");
        assertThatThrownBy(development::validateProductionJwtSecret)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("desarrollo");
    }

    @Test
    void acceptsA32ByteBase64Secret() {
        String secret = Base64.getEncoder().encodeToString(
                "0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8));
        assertThatCode(() -> properties(secret).validateProductionJwtSecret()).doesNotThrowAnyException();
    }

    private static AppProperties properties(String secret) {
        return new AppProperties("America/Bogota", "http://localhost", List.of(),
                new AppProperties.Jwt(secret, Duration.ofMinutes(20), Duration.ofDays(60), Duration.ofMinutes(5)),
                new AppProperties.Subscription(5, BigDecimal.valueOf(50_000), "Mensual"),
                new AppProperties.Admin("+573000000000", "password", "Admin", "admin"),
                new AppProperties.Push(""));
    }
}
