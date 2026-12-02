package com.berserkgym.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.Mockito.*;

import com.berserkgym.common.ApiException;
import com.berserkgym.user.User;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class NotificationServiceTest {

    @Test
    void doesNotSaveInAppReminderWhenPushWasOnlySimulated() {
        NotificationRepository notifications = mock(NotificationRepository.class);
        DeviceTokenRepository devices = mock(DeviceTokenRepository.class);
        NotificationPreferenceRepository preferences = mock(NotificationPreferenceRepository.class);
        PushDeliveryAttemptRepository attempts = mock(PushDeliveryAttemptRepository.class);
        PushSender push = mock(PushSender.class);
        User user = user();
        DeviceToken mobile = device("mobile-token");
        when(devices.findByUserIdAndPlatformIn(7L, List.of("ANDROID", "IOS"))).thenReturn(List.of(mobile));
        when(push.send(anyList(), any(), any(), anyMap())).thenReturn(PushDeliveryResult.skippedUnconfigured());
        NotificationService service = service(notifications, devices, preferences, attempts, push);

        PushDeliveryResult result = service.notifyIfPushDelivered(
                user, NotificationType.PAYMENT_REMINDER, "Recordatorio", "Vence pronto");

        assertThat(result.status()).isEqualTo(PushDeliveryResult.Status.SKIPPED_UNCONFIGURED);
        verify(notifications, never()).save(any());
        verify(attempts).save(argThat(attempt -> attempt.getStatus() == PushDeliveryResult.Status.SKIPPED_UNCONFIGURED));
    }

    @Test
    void retriesFailedPushAndRecordsEveryAttemptBeforeSavingDeliveredReminder() {
        NotificationRepository notifications = mock(NotificationRepository.class);
        DeviceTokenRepository devices = mock(DeviceTokenRepository.class);
        NotificationPreferenceRepository preferences = mock(NotificationPreferenceRepository.class);
        PushDeliveryAttemptRepository attempts = mock(PushDeliveryAttemptRepository.class);
        PushSender push = mock(PushSender.class);
        User user = user();
        when(devices.findByUserIdAndPlatformIn(7L, List.of("ANDROID", "IOS")))
                .thenReturn(List.of(device("mobile-token")));
        when(push.send(anyList(), any(), any(), anyMap()))
                .thenReturn(PushDeliveryResult.failed(List.of()), PushDeliveryResult.sent(List.of()));
        NotificationService service = service(notifications, devices, preferences, attempts, push);

        PushDeliveryResult result = service.notifyIfPushDelivered(
                user, NotificationType.PAYMENT_REMINDER, "Recordatorio", "Vence pronto");

        assertThat(result.delivered()).isTrue();
        verify(push, times(2)).send(anyList(), any(), any(), anyMap());
        ArgumentCaptor<PushDeliveryAttempt> captured = ArgumentCaptor.forClass(PushDeliveryAttempt.class);
        verify(attempts, times(2)).save(captured.capture());
        assertThat(captured.getAllValues()).extracting(PushDeliveryAttempt::getStatus)
                .containsExactly(PushDeliveryResult.Status.FAILED, PushDeliveryResult.Status.SENT);
        verify(notifications).save(any(Notification.class));
    }

    @Test
    void userPreferenceCanDisableOptionalPushButNotCriticalPush() {
        NotificationRepository notifications = mock(NotificationRepository.class);
        DeviceTokenRepository devices = mock(DeviceTokenRepository.class);
        NotificationPreferenceRepository preferences = mock(NotificationPreferenceRepository.class);
        PushDeliveryAttemptRepository attempts = mock(PushDeliveryAttemptRepository.class);
        PushSender push = mock(PushSender.class);
        User user = user();
        NotificationPreference disabled = new NotificationPreference();
        disabled.setEnabled(false);
        when(preferences.findByUserIdAndType(7L, NotificationType.PAYMENT_REMINDER))
                .thenReturn(Optional.of(disabled));
        when(preferences.findByUserIdAndType(7L, NotificationType.PLAN_RENEWED))
                .thenReturn(Optional.of(disabled));
        when(devices.findByUserIdAndPlatformIn(7L, List.of("ANDROID", "IOS")))
                .thenReturn(List.of(device("mobile-token")));
        when(push.send(anyList(), any(), any(), anyMap())).thenReturn(PushDeliveryResult.sent(List.of()));
        NotificationService service = service(notifications, devices, preferences, attempts, push);

        PushDeliveryResult optional = service.notifyIfPushDelivered(
                user, NotificationType.PAYMENT_REMINDER, "Recordatorio", "Vence pronto");
        PushDeliveryResult critical = service.notifyIfPushDelivered(
                user, NotificationType.PLAN_RENEWED, "Plan renovado", "Tu plan está activo");

        assertThat(optional.status()).isEqualTo(PushDeliveryResult.Status.DISABLED_BY_PREFERENCE);
        assertThat(critical.delivered()).isTrue();
        verify(push, times(1)).send(anyList(), any(), any(), anyMap());
        verify(notifications, times(1)).save(any(Notification.class));
    }

    @Test
    void rejectsWebDeviceRegistration() {
        NotificationService service = service(mock(NotificationRepository.class), mock(DeviceTokenRepository.class),
                mock(NotificationPreferenceRepository.class), mock(PushDeliveryAttemptRepository.class),
                mock(PushSender.class));

        assertThatThrownBy(() -> service.registerDevice(user(), "web-token", "WEB"))
                .isInstanceOf(ApiException.class);
    }

    private static NotificationService service(NotificationRepository notifications, DeviceTokenRepository devices,
                                               NotificationPreferenceRepository preferences,
                                               PushDeliveryAttemptRepository attempts, PushSender push) {
        return new NotificationService(notifications, devices, preferences, attempts, push,
                Clock.fixed(Instant.parse("2026-03-10T12:00:00Z"), ZoneOffset.UTC));
    }

    private static DeviceToken device(String token) {
        DeviceToken device = new DeviceToken();
        device.setToken(token);
        return device;
    }

    private static User user() {
        User user = new User();
        user.setId(7L);
        return user;
    }
}
