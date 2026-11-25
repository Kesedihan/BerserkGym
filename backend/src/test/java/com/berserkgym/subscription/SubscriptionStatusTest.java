package com.berserkgym.subscription;

import static org.assertj.core.api.Assertions.assertThat;

import com.berserkgym.common.AppProperties;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class SubscriptionStatusTest {

    private final SubscriptionService service = new SubscriptionService(
            new AppProperties("UTC", null, null, null,
                    new AppProperties.Subscription(5, new BigDecimal("50000"), "Mensual"), null, null),
            null, null, null, null, null, null, Clock.systemUTC());

    private static final LocalDate TODAY = LocalDate.of(2026, 10, 20);

    @Test
    void moreThanThresholdIsActive() {
        assertThat(service.status(TODAY.plusDays(6), TODAY)).isEqualTo(SubscriptionStatus.ACTIVE);
    }

    @Test
    void withinThresholdIsExpiringAndStillAllowsAccess() {
        assertThat(service.status(TODAY.plusDays(5), TODAY)).isEqualTo(SubscriptionStatus.EXPIRING);
        assertThat(service.status(TODAY, TODAY)).isEqualTo(SubscriptionStatus.EXPIRING);
        assertThat(SubscriptionStatus.EXPIRING.allowsAccess()).isTrue();
    }

    @Test
    void pastOrMissingDateIsExpired() {
        assertThat(service.status(TODAY.minusDays(1), TODAY)).isEqualTo(SubscriptionStatus.EXPIRED);
        assertThat(service.status(null, TODAY)).isEqualTo(SubscriptionStatus.EXPIRED);
        assertThat(SubscriptionStatus.EXPIRED.allowsAccess()).isFalse();
    }
}
