package com.berserkgym.notification;

import com.berserkgym.common.ApiException;
import com.berserkgym.user.User;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private final NotificationRepository notifications;
    private final Clock clock;

    public NotificationService(NotificationRepository notifications, Clock clock) {
        this.notifications = notifications;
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

    /** Guarda una notificación en el centro de notificaciones de la app. */
    @Transactional
    public void notify(User user, NotificationType type, String title, String body) {
        notify(user, type, title, body, null);
    }

    @Transactional
    public void notify(User user, NotificationType type, String title, String body, String actionUrl) {
        saveNotification(user, type, title, body, actionUrl);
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
}
