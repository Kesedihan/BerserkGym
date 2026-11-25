package com.berserkgym.whatsapp;

import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.whatsapp.enabled", havingValue = "true")
public class WhatsAppOutboxWorker {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppOutboxWorker.class);

    private final WhatsAppOutboxService outbox;
    private final WhatsAppProperties properties;
    private final WahaClient client;

    public WhatsAppOutboxWorker(WhatsAppOutboxService outbox, WhatsAppProperties properties, WahaClient client) {
        this.outbox = outbox;
        this.properties = properties;
        this.client = client;
    }

    @Scheduled(fixedDelayString = "${app.whatsapp.poll-interval-ms:5000}")
    public void processBatch() {
        List<WhatsAppOutboxService.PendingWhatsAppMessage> batch = outbox.claimPending(properties.batchSize());
        for (int i = 0; i < batch.size(); i++) {
            WhatsAppOutboxService.PendingWhatsAppMessage message = batch.get(i);
            try {
                client.sendChatText(message.chatId(), message.text());
                outbox.markSent(message.id());
            } catch (WahaDeliveryException ex) {
                outbox.recordFailure(message.id(), ex.getErrorCode(), ex.isTransientFailure());
                log.warn("WAHA delivery failed for outbox item {} ({})", message.id(), ex.getErrorCode());
            }
            if (i + 1 < batch.size() && !pauseBetweenMessages()) {
                return;
            }
        }
    }

    private boolean pauseBetweenMessages() {
        try {
            Thread.sleep(Math.max(0, properties.sendDelayMs()));
            return true;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return false;
        }
    }
}
