package com.berserkgym.subscription;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.berserkgym.common.AppProperties;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.notification.NotificationType;
import com.berserkgym.notification.PushDeliveryResult;
import com.berserkgym.user.User;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class SubscriptionReminderTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 10);
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-03-10T12:00:00Z"), ZoneOffset.UTC);

    @Test
    void sendsOnlyFiveDaysBeforeAndAtMostOnceThatDay() {
        NotificationService notifications = mock(NotificationService.class);
        when(notifications.notifyIfPushDelivered(any(), any(), any(), any()))
                .thenReturn(PushDeliveryResult.sent(java.util.List.of()));
        SubscriptionService service = service(notifications);
        User user = user(TODAY.plusDays(5));

        assertThat(service.sendReminder(user)).isTrue();
        assertThat(service.sendReminder(user)).isFalse();

        verify(notifications, times(1)).notifyIfPushDelivered(eq(user), eq(NotificationType.PAYMENT_REMINDER),
                eq("Recordatorio de pago"), org.mockito.ArgumentMatchers.anyString());
    }

    @Test
    void doesNotMarkReminderSentWhenPushIsSkippedOrFails() {
        NotificationService notifications = mock(NotificationService.class);
        when(notifications.notifyIfPushDelivered(any(), any(), any(), any()))
                .thenReturn(PushDeliveryResult.skippedUnconfigured())
                .thenReturn(PushDeliveryResult.sent(java.util.List.of()));
        SubscriptionService service = service(notifications);
        User user = user(TODAY.plusDays(5));

        assertThat(service.sendReminder(user)).isFalse();
        assertThat(user.getLastReminderAt()).isNull();
        assertThat(service.sendReminder(user)).isTrue();
        assertThat(user.getLastReminderAt()).isEqualTo(CLOCK.instant());
    }

    @Test
    void doesNotSendOutsideTheFiveDayWindow() {
        NotificationService notifications = mock(NotificationService.class);
        SubscriptionService service = service(notifications);

        assertThat(service.sendReminder(user(TODAY.plusDays(4)))).isFalse();
        assertThat(service.sendReminder(user(TODAY.plusDays(6)))).isFalse();
        verifyNoInteractions(notifications);
    }

    @Test
    void exposesWhyReminderCannotBeSent() {
        SubscriptionService service = service(mock(NotificationService.class));

        assertThat(service.reminderDisabledReason(user(null)))
                .isEqualTo("El socio no tiene fecha de vencimiento.");
        assertThat(service.reminderDisabledReason(user(TODAY.plusDays(4))))
                .isEqualTo("El recordatorio solo se puede enviar cinco días antes del vencimiento.");

        User alreadyReminded = user(TODAY.plusDays(5));
        alreadyReminded.setLastReminderAt(TODAY.atStartOfDay(ZoneOffset.UTC).toInstant());
        assertThat(service.reminderDisabledReason(alreadyReminded))
                .isEqualTo("El recordatorio ya se envió hoy.");
        assertThat(service.reminderDisabledReason(user(TODAY.plusDays(5)))).isNull();
    }

    private static SubscriptionService service(NotificationService notifications) {
        return new SubscriptionService(
                new AppProperties("UTC", null, null, null,
                        new AppProperties.Subscription(5, new BigDecimal("50000"), "Mensual"), null, null),
                null, notifications, null, null, CLOCK);
    }

    private static User user(LocalDate expiresAt) {
        User user = new User();
        user.setNickname("Nia");
        user.setPlanExpiresAt(expiresAt);
        return user;
    }
}
