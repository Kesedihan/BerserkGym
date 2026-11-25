package com.berserkgym.whatsapp;

import com.berserkgym.auth.AuthService;
import com.berserkgym.user.User;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WhatsAppOutboxService {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppOutboxService.class);
    private static final Duration CLAIM_LEASE = Duration.ofMinutes(2);
    private static final int MAX_RETRIES = 3;
    private static final int MAX_BATCH_SIZE = 5;

    public enum EnqueueResult { QUEUED, DISABLED, NO_CONSENT, INVALID_PHONE }

    private final WhatsAppOutboxRepository messages;
    private final WhatsAppProperties properties;
    private final Clock clock;

    public WhatsAppOutboxService(WhatsAppOutboxRepository messages, WhatsAppProperties properties, Clock clock) {
        this.messages = messages;
        this.properties = properties;
        this.clock = clock;
    }

    @Transactional
    public EnqueueResult enqueue(User user, String eventType, String text) {
        if (!properties.enabled() || !user.isWhatsappOptIn()) {
            return properties.enabled() ? EnqueueResult.NO_CONSENT : EnqueueResult.DISABLED;
        }
        WhatsAppOutboxMessage message = new WhatsAppOutboxMessage();
        message.setUserId(user.getId());
        String phone = AuthService.normalizePhone(user.getPhone());
        message.setPhone(phone);
        message.setEventType(eventType);
        message.setCreatedAt(clock.instant());
        try {
            String chatId = WahaClient.chatIdFromPhone(phone);
            message.setChatId(chatId);
            message.setMessage(text);
            message.setStatus(WhatsAppOutboxStatus.PENDING);
        } catch (IllegalArgumentException ex) {
            message.setStatus(WhatsAppOutboxStatus.FAILED);
            message.setLastError("INVALID_COLOMBIAN_MOBILE");
            log.warn("WhatsApp outbox rejected an invalid Colombian mobile for event {}", eventType);
            messages.save(message);
            return EnqueueResult.INVALID_PHONE;
        }
        messages.save(message);
        return EnqueueResult.QUEUED;
    }

    public boolean isEnabled() {
        return properties.enabled();
    }

    @Transactional
    public List<PendingWhatsAppMessage> claimPending(int batchSize) {
        Instant now = clock.instant();
        List<WhatsAppOutboxMessage> claimed = messages.lockPending(now, Math.max(1, Math.min(batchSize, MAX_BATCH_SIZE)));
        claimed.forEach(message -> message.setLockedUntil(now.plus(CLAIM_LEASE)));
        return claimed.stream()
                .map(message -> new PendingWhatsAppMessage(message.getId(), message.getPhone(), message.getChatId(),
                        message.getMessage(), message.getRetryCount(), message.getEventType()))
                .toList();
    }

    @Transactional
    public void markSent(Long id) {
        messages.findById(id).ifPresent(message -> {
            message.setStatus(WhatsAppOutboxStatus.SENT);
            message.setSentAt(clock.instant());
            message.setLastError(null);
            message.setLockedUntil(null);
            message.setMessage(null);
        });
    }

    @Transactional
    public void recordFailure(Long id, String errorCode, boolean transientFailure) {
        messages.findById(id).ifPresent(message -> {
            message.setLastError(errorCode);
            message.setLockedUntil(null);
            if (transientFailure && message.getRetryCount() < MAX_RETRIES) {
                int retries = message.getRetryCount() + 1;
                message.setRetryCount(retries);
                message.setNextAttemptAt(clock.instant().plusSeconds(15L * (1L << (retries - 1))));
            } else {
                message.setStatus(WhatsAppOutboxStatus.FAILED);
                message.setMessage(null);
            }
        });
    }

    public record PendingWhatsAppMessage(Long id, String phone, String chatId, String text,
                                         int retryCount, String eventType) {}
}
