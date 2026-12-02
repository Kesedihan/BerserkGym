package com.berserkgym.common;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.Base64;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Configuración propia de BerserkGym (prefijo {@code berserk.*} en application.yml). */
@ConfigurationProperties(prefix = "berserk")
public record AppProperties(
        String timezone,
        String frontendUrl,
        List<String> corsAllowedOrigins,
        Jwt jwt,
        Subscription subscription,
        Admin admin,
        Push push) {

    private static final String DEVELOPMENT_JWT_SECRET =
            "NAUaY+LXAUklk1OKnRGnk0NSCtZn4/4Z9zvRmtOkTogiwSvz5pJ/3qOd4EO+n1rORQJqX6mMbKlVRs5RBKla3A==";

    public void validateProductionJwtSecret() {
        String secret = jwt == null ? null : jwt.secret();
        if (secret == null || secret.isBlank() || DEVELOPMENT_JWT_SECRET.equals(secret)) {
            throw new IllegalStateException(
                    "El perfil prod requiere un JWT_SECRET propio; no uses la clave de desarrollo.");
        }

        byte[] decoded;
        try {
            decoded = Base64.getDecoder().decode(secret);
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException("JWT_SECRET debe ser una clave Base64 válida de al menos 32 bytes.", e);
        }
        if (decoded.length < 32) {
            throw new IllegalStateException("JWT_SECRET debe contener al menos 32 bytes (256 bits) después de decodificar Base64.");
        }
    }

    public record Jwt(String secret, Duration accessTtl, Duration refreshTtl, Duration qrTtl) {}

    public record Subscription(int expiringThresholdDays, BigDecimal defaultMonthlyFee, String defaultPlanName) {}

    public record Admin(String phone, String password, String fullName, String nickname) {}

    public record Push(String fcmCredentialsPath) {}
}
