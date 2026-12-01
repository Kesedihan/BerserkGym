package com.berserkgym.notification;

import com.berserkgym.common.ApiException;
import com.berserkgym.user.User;
import java.time.Clock;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private final NotificationRepository notifications;
    private final DeviceTokenRepository devices;
    private final PushSender push;
    private final WebPushSender webPush;
    private final Clock clock;

    public NotificationService(NotificationRepository notifications, DeviceTokenRepository devices, PushSender push,
                               WebPushSender webPush, Clock clock) {
        this.notifications = notifications;
        this.devices = devices;
        this.push = push;
        this.webPush = webPush;
        this.clock = clock;
    }

    public record NotificationDto(Long id, NotificationType type, String title, String body, String actionUrl,
                                  boolean read, Instant createdAt) {
        static NotificationDto of(Notification n) {
            return new NotificationDto(n.getId(), n.getType(), n.getTitle(), n.getBody(), n.getActionUrl(),
                    n.isRead(), n.getCreatedAt());
        }
    }

    public record NotificationList(long unread, List<NotificationDto> items) {}

    /** Guarda la notificación in-app (campana) y, si {@code sendPush}, la envía a los dispositivos del usuario. */
    @Transactional
    public PushDeliveryResult notify(User user, NotificationType type, String title, String body, boolean sendPush) {
        return notify(user, type, title, body, sendPush, null);
    }

    @Transactional
    public PushDeliveryResult notify(User user, NotificationType type, String title, String body, boolean sendPush,
                                     String actionUrl) {
        saveNotification(user, type, title, body, actionUrl);
        return sendPush ? dispatchPush(user, type, title, body, actionUrl) : PushDeliveryResult.notRequested();
    }

    @Transactional
    public PushDeliveryResult notifyIfPushDelivered(User user, NotificationType type, String title, String body) {
        PushDeliveryResult result = dispatchPush(user, type, title, body, null);
        if (result.delivered()) {
            saveNotification(user, type, title, body, null);
        }
        return result;
    }

    public boolean hasPushEnabled(Long userId) {
        return devices.existsByUserId(userId);
    }

    @Transactional(readOnly = true)
    public NotificationList list(Long userId, int limit) {
        var items = notifications.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(0, Math.min(limit, 100)))
                .stream().map(NotificationDto::of).toList();
        return new NotificationList(notifications.countByUserIdAndReadFalse(userId), items);
    }

    @Transactional
    public void markRead(Long userId, Long id) {
        Notification n = notifications.findById(id).filter(x -> x.getUser().getId().equals(userId))
                .orElseThrow(() -> ApiException.notFound("Notificación"));
        n.setRead(true);
    }

    @Transactional
    public void markAllRead(Long userId) {
        notifications.markAllRead(userId);
    }

    @Transactional
    public void clear(Long userId) {
        notifications.deleteAllByUserId(userId);
    }

    @Transactional
    public void registerDevice(User user, String token, String platform) {
        if (token == null || token.isBlank() || !List.of("ANDROID", "IOS").contains(platform)) {
            throw ApiException.badRequest("INVALID_DEVICE", "Token móvil o plataforma no válidos");
        }
        DeviceToken d = devices.findByToken(token).orElseGet(DeviceToken::new);
        d.setUser(user);
        d.setToken(token);
        d.setPlatform(platform);
        d.setWebPushEndpoint(null);
        d.setWebPushP256dh(null);
        d.setWebPushAuth(null);
        d.setLastSeenAt(clock.instant());
        devices.save(d);
    }

    @Transactional
    public void registerWebPush(User user, String endpoint, String p256dh, String auth) {
        if (endpoint == null || p256dh == null || auth == null
                || endpoint.isBlank() || p256dh.isBlank() || auth.isBlank()
                || !endpoint.startsWith("https://")) {
            throw ApiException.badRequest("INVALID_WEB_PUSH_SUBSCRIPTION", "La suscripción Web Push no es válida");
        }
        DeviceToken d = devices.findByWebPushEndpoint(endpoint).orElseGet(DeviceToken::new);
        d.setUser(user);
        d.setToken(null);
        d.setPlatform("WEB");
        d.setWebPushEndpoint(endpoint);
        d.setWebPushP256dh(p256dh);
        d.setWebPushAuth(auth);
        d.setLastSeenAt(clock.instant());
        devices.save(d);
    }

    @Transactional
    public void unregisterDevice(Long userId, String token) {
        devices.deleteByUserIdAndToken(userId, token);
    }

    @Transactional
    public void unregisterWebPush(Long userId, String endpoint) {
        devices.deleteByUserIdAndWebPushEndpoint(userId, endpoint);
    }

    private static Map<String, String> dataFor(NotificationType type, String actionUrl) {
        Map<String, String> data = new HashMap<>();
        data.put("type", type.name());
        data.put("actionUrl", actionUrl == null ? "/" : actionUrl);
        return data;
    }

    private void saveNotification(User user, NotificationType type, String title, String body, String actionUrl) {
        Notification n = new Notification();
        n.setUser(user);
        n.setType(type);
        n.setTitle(title);
        n.setBody(body);
        n.setActionUrl(actionUrl);
        n.setCreatedAt(clock.instant());
        notifications.save(n);
    }

    private PushDeliveryResult dispatchPush(User user, NotificationType type, String title, String body,
                                             String actionUrl) {
        List<DeviceToken> mobileDevices = devices.findByUserIdAndPlatformIn(user.getId(), List.of("ANDROID", "IOS"));
        List<DeviceToken> webSubscriptions = devices.findByUserIdAndPlatformIn(user.getId(), List.of("WEB"));
        if (mobileDevices.isEmpty() && webSubscriptions.isEmpty()) {
            return PushDeliveryResult.noSubscriptions();
        }

        Map<String, String> data = dataFor(type, actionUrl);
        List<PushDeliveryResult> results = new java.util.ArrayList<>(2);
        if (!mobileDevices.isEmpty()) {
            List<String> tokens = mobileDevices.stream().map(DeviceToken::getToken).toList();
            PushDeliveryResult result = push.send(tokens, title, body, data);
            if (!result.invalidIdentifiers().isEmpty()) {
                devices.deleteByTokenIn(result.invalidIdentifiers());
            }
            results.add(result);
        }
        if (!webSubscriptions.isEmpty()) {
            PushDeliveryResult result = webPush.send(webSubscriptions, title, body, data);
            if (!result.invalidIdentifiers().isEmpty()) {
                devices.deleteByWebPushEndpointIn(result.invalidIdentifiers());
            }
            results.add(result);
        }

        List<String> invalid = results.stream().flatMap(result -> result.invalidIdentifiers().stream()).toList();
        if (results.stream().anyMatch(PushDeliveryResult::delivered)) {
            return PushDeliveryResult.sent(invalid);
        }
        if (results.stream().anyMatch(result -> result.status() == PushDeliveryResult.Status.FAILED)) {
            return PushDeliveryResult.failed(invalid);
        }
        return results.stream().anyMatch(result -> result.status() == PushDeliveryResult.Status.SKIPPED_UNCONFIGURED)
                ? PushDeliveryResult.skippedUnconfigured()
                : PushDeliveryResult.noSubscriptions();
    }
}
