package com.berserkgym.notification;

import com.berserkgym.common.ApiException;
import com.berserkgym.user.User;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);
    private static final List<String> MOBILE_PLATFORMS = List.of("ANDROID", "IOS");
    private static final int MAX_PUSH_ATTEMPTS = 2;

    private final NotificationRepository notifications;
    private final DeviceTokenRepository devices;
    private final NotificationPreferenceRepository preferences;
    private final PushDeliveryAttemptRepository deliveryAttempts;
    private final PushSender push;
    private final Clock clock;

    public NotificationService(NotificationRepository notifications, DeviceTokenRepository devices,
                               NotificationPreferenceRepository preferences, PushDeliveryAttemptRepository deliveryAttempts,
                               PushSender push, Clock clock) {
        this.notifications = notifications;
        this.devices = devices;
        this.preferences = preferences;
        this.deliveryAttempts = deliveryAttempts;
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

    public record NotificationPreferenceView(NotificationType type, boolean enabled, boolean required) {}

    public record NotificationPreferenceUpdate(NotificationType type, Boolean enabled) {}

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
        return devices.existsByUserIdAndPlatformIn(userId, MOBILE_PLATFORMS);
    }

    @Transactional(readOnly = true)
    public List<NotificationPreferenceView> preferences(Long userId) {
        Map<NotificationType, NotificationPreference> stored = preferences.findByUserId(userId).stream()
                .collect(Collectors.toMap(NotificationPreference::getType, Function.identity()));
        return java.util.Arrays.stream(NotificationType.values())
                .map(type -> {
                    boolean required = type.requiredForPush();
                    NotificationPreference preference = stored.get(type);
                    return new NotificationPreferenceView(type,
                            required || preference == null || preference.isEnabled(), required);
                })
                .toList();
    }

    @Transactional
    public List<NotificationPreferenceView> updatePreferences(Long userId, User user,
                                                               List<NotificationPreferenceUpdate> updates) {
        Map<NotificationType, Boolean> requested = new EnumMap<>(NotificationType.class);
        for (NotificationPreferenceUpdate update : updates) {
            if (update == null || update.type() == null || update.enabled() == null) {
                throw ApiException.badRequest("INVALID_NOTIFICATION_PREFERENCE",
                        "Cada preferencia requiere un tipo y un estado habilitado");
            }
            if (requested.putIfAbsent(update.type(), update.enabled()) != null) {
                throw ApiException.badRequest("DUPLICATE_NOTIFICATION_PREFERENCE",
                        "No repitas el mismo tipo de notificación");
            }
            if (update.type().requiredForPush() && !update.enabled()) {
                throw ApiException.badRequest("REQUIRED_NOTIFICATION",
                        "Los avisos de vencimiento y renovación no se pueden desactivar");
            }
        }

        Map<NotificationType, NotificationPreference> stored = preferences.findByUserId(userId).stream()
                .collect(Collectors.toMap(NotificationPreference::getType, Function.identity()));
        Instant now = clock.instant();
        List<NotificationPreference> changed = new ArrayList<>();
        requested.forEach((type, enabled) -> {
            if (type.requiredForPush()) return;
            NotificationPreference preference = stored.computeIfAbsent(type, ignored -> {
                NotificationPreference created = new NotificationPreference();
                created.setUser(user);
                created.setType(type);
                return created;
            });
            preference.setEnabled(enabled);
            preference.setUpdatedAt(now);
            changed.add(preference);
        });
        preferences.saveAll(changed);
        return preferences(userId);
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
        if (token == null || token.isBlank() || platform == null || !MOBILE_PLATFORMS.contains(platform)) {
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
        if (!isPushEnabledFor(user.getId(), type)) {
            return PushDeliveryResult.disabledByPreference();
        }

        String deliveryId = UUID.randomUUID().toString();
        Map<String, String> data = dataFor(type, actionUrl);
        PushDeliveryResult result = null;
        for (int attempt = 1; attempt <= MAX_PUSH_ATTEMPTS; attempt++) {
            List<DeviceToken> mobileDevices = devices.findByUserIdAndPlatformIn(user.getId(), MOBILE_PLATFORMS);
            if (mobileDevices.isEmpty()) {
                result = PushDeliveryResult.noSubscriptions();
                recordAttempt(deliveryId, user, type, attempt, result);
                break;
            }
            List<String> tokens = mobileDevices.stream().map(DeviceToken::getToken).toList();
            result = sendAndRecord(deliveryId, user, type, tokens, title, body, data, attempt);
            if (result.status() != PushDeliveryResult.Status.FAILED) {
                break;
            }
            log.warn("Push {} falló para usuario {} en intento {}/{}; {}",
                    type, user.getId(), attempt, MAX_PUSH_ATTEMPTS,
                    attempt < MAX_PUSH_ATTEMPTS ? "se reintentará" : "no quedan reintentos");
        }

        return result == null ? PushDeliveryResult.noSubscriptions() : result;
    }

    @Transactional(readOnly = true)
    public boolean isPushEnabledFor(Long userId, NotificationType type) {
        if (type.requiredForPush()) return true;
        return preferences.findByUserIdAndType(userId, type)
                .map(NotificationPreference::isEnabled)
                .orElse(true);
    }

    private PushDeliveryResult sendAndRecord(String deliveryId, User user, NotificationType type,
                                             List<String> tokens, String title, String body,
                                             Map<String, String> data, int attemptNumber) {
        PushDeliveryResult result;
        try {
            result = push.send(tokens, title, body, data);
        } catch (RuntimeException error) {
            log.error("Excepción al enviar push {} a usuario {} (intento {})",
                    type, user.getId(), attemptNumber, error);
            result = PushDeliveryResult.failed(List.of());
        }
        if (!result.invalidIdentifiers().isEmpty()) {
            devices.deleteByTokenIn(result.invalidIdentifiers());
        }
        recordAttempt(deliveryId, user, type, attemptNumber, result);
        return result;
    }

    private void recordAttempt(String deliveryId, User user, NotificationType type, int attemptNumber,
                               PushDeliveryResult result) {
        Instant now = clock.instant();
        PushDeliveryAttempt attempt = new PushDeliveryAttempt();
        attempt.setDeliveryId(deliveryId);
        attempt.setUser(user);
        attempt.setType(type);
        attempt.setAttemptNumber(attemptNumber);
        attempt.setStatus(result.status());
        attempt.setAttemptedAt(now);
        attempt.setCompletedAt(now);
        deliveryAttempts.save(attempt);
    }
}
