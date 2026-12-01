package com.berserkgym.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.berserkgym.user.User;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;

class NotificationServiceTest {

    @Test
    void doesNotSaveInAppReminderWhenPushWasOnlySimulated() {
        NotificationRepository notifications = mock(NotificationRepository.class);
        DeviceTokenRepository devices = mock(DeviceTokenRepository.class);
        PushSender push = mock(PushSender.class);
        WebPushSender webPush = mock(WebPushSender.class);
        User user = user();
        DeviceToken mobile = new DeviceToken();
        mobile.setToken("mobile-token");
        when(devices.findByUserIdAndPlatformIn(7L, List.of("ANDROID", "IOS"))).thenReturn(List.of(mobile));
        when(devices.findByUserIdAndPlatformIn(7L, List.of("WEB"))).thenReturn(List.of());
        when(push.send(anyList(), any(), any(), anyMap())).thenReturn(PushDeliveryResult.skippedUnconfigured());
        NotificationService service = service(notifications, devices, push, webPush);

        PushDeliveryResult result = service.notifyIfPushDelivered(
                user, NotificationType.PAYMENT_REMINDER, "Recordatorio", "Vence pronto");

        assertThat(result.status()).isEqualTo(PushDeliveryResult.Status.SKIPPED_UNCONFIGURED);
        verify(notifications, never()).save(any());
    }

    @Test
    void savesDeliveredNotificationAndRemovesInvalidMobileAndWebSubscriptions() {
        NotificationRepository notifications = mock(NotificationRepository.class);
        DeviceTokenRepository devices = mock(DeviceTokenRepository.class);
        PushSender push = mock(PushSender.class);
        WebPushSender webPush = mock(WebPushSender.class);
        User user = user();
        DeviceToken mobile = new DeviceToken();
        mobile.setToken("expired-mobile");
        DeviceToken web = new DeviceToken();
        web.setWebPushEndpoint("https://push.example/expired");
        when(devices.findByUserIdAndPlatformIn(7L, List.of("ANDROID", "IOS"))).thenReturn(List.of(mobile));
        when(devices.findByUserIdAndPlatformIn(7L, List.of("WEB"))).thenReturn(List.of(web));
        when(push.send(anyList(), any(), any(), anyMap()))
                .thenReturn(PushDeliveryResult.sent(List.of("expired-mobile")));
        when(webPush.send(anyList(), any(), any(), anyMap()))
                .thenReturn(PushDeliveryResult.failed(List.of("https://push.example/expired")));
        NotificationService service = service(notifications, devices, push, webPush);

        PushDeliveryResult result = service.notifyIfPushDelivered(
                user, NotificationType.PAYMENT_REMINDER, "Recordatorio", "Vence pronto");

        assertThat(result.delivered()).isTrue();
        verify(notifications).save(any(Notification.class));
        verify(devices).deleteByTokenIn(List.of("expired-mobile"));
        verify(devices).deleteByWebPushEndpointIn(List.of("https://push.example/expired"));
    }

    private static NotificationService service(NotificationRepository notifications, DeviceTokenRepository devices,
                                               PushSender push, WebPushSender webPush) {
        return new NotificationService(notifications, devices, push, webPush,
                Clock.fixed(Instant.parse("2026-03-10T12:00:00Z"), ZoneOffset.UTC));
    }

    private static User user() {
        User user = new User();
        user.setId(7L);
        return user;
    }
}
