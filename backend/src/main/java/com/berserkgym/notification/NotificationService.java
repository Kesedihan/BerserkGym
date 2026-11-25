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
    private final Clock clock;

    public NotificationService(NotificationRepository notifications, DeviceTokenRepository devices, PushSender push, Clock clock) {
        this.notifications = notifications;
        this.devices = devices;
        this.push = push;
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
    public void notify(User user, NotificationType type, String title, String body, boolean sendPush) {
        notify(user, type, title, body, sendPush, null);
    }

    @Transactional
    public void notify(User user, NotificationType type, String title, String body, boolean sendPush, String actionUrl) {
        Notification n = new Notification();
        n.setUser(user);
        n.setType(type);
        n.setTitle(title);
        n.setBody(body);
        n.setActionUrl(actionUrl);
        n.setCreatedAt(clock.instant());
        notifications.save(n);
        if (sendPush) {
            List<String> tokens = devices.findByUserId(user.getId()).stream().map(DeviceToken::getToken).toList();
            if (!tokens.isEmpty()) {
                Map<String, String> data = new HashMap<>();
                data.put("type", type.name());
                if (actionUrl != null) {
                    data.put("actionUrl", actionUrl);
                }
                List<String> invalid = push.send(tokens, title, body, data);
                if (!invalid.isEmpty()) {
                    devices.deleteByTokenIn(invalid);
                }
            }
        }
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
    public void registerDevice(User user, String token, String platform) {
        DeviceToken d = devices.findByToken(token).orElseGet(DeviceToken::new);
        d.setUser(user);
        d.setToken(token);
        d.setPlatform(platform);
        d.setLastSeenAt(clock.instant());
        devices.save(d);
    }

    @Transactional
    public void unregisterDevice(String token) {
        devices.deleteByTokenIn(List.of(token));
    }
}
