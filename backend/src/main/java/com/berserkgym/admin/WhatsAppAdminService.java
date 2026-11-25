package com.berserkgym.admin;

import com.berserkgym.common.ApiException;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.whatsapp.WhatsAppOutboxService;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WhatsAppAdminService {

    private final UserRepository users;
    private final WhatsAppOutboxService outbox;

    public WhatsAppAdminService(UserRepository users, WhatsAppOutboxService outbox) {
        this.users = users;
        this.outbox = outbox;
    }

    public record BulkSendResult(int queued, int skippedConsent, int invalidPhone, int skippedIneligible) {}

    @Transactional
    public BulkSendResult sendCustomMessage(List<Long> userIds, String text) {
        if (!outbox.isEnabled()) {
            throw ApiException.badRequest("WHATSAPP_DISABLED", "El envío por WhatsApp está deshabilitado.");
        }

        List<Long> uniqueIds = userIds.stream().distinct().toList();
        List<User> recipients = new ArrayList<>();
        users.findAllById(uniqueIds).forEach(recipients::add);
        int skippedIneligible = uniqueIds.size() - recipients.size();
        int queued = 0;
        int skippedConsent = 0;
        int invalidPhone = 0;

        for (User user : recipients) {
            if (!user.hasAthleteAccess()) {
                skippedIneligible++;
                continue;
            }
            String personalizedText = text.trim().replace("{nombre}", user.getNickname());
            switch (outbox.enqueue(user, "ADMIN_CUSTOM", personalizedText)) {
                case QUEUED -> queued++;
                case NO_CONSENT -> skippedConsent++;
                case INVALID_PHONE -> invalidPhone++;
                case DISABLED -> throw ApiException.badRequest(
                        "WHATSAPP_DISABLED", "El envío por WhatsApp está deshabilitado.");
            }
        }

        return new BulkSendResult(queued, skippedConsent, invalidPhone, skippedIneligible);
    }
}
