package com.berserkgym.common;

import java.math.BigDecimal;
import java.time.Duration;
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

    public record Jwt(String secret, Duration accessTtl, Duration refreshTtl, Duration qrTtl) {}

    public record Subscription(int expiringThresholdDays, BigDecimal defaultMonthlyFee, String defaultPlanName) {}

    public record Admin(String phone, String password, String fullName, String nickname) {}

    public record Push(String fcmCredentialsPath, String vapidPublicKey, String vapidPrivateKey, String vapidSubject) {}
}
