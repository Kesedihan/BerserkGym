package com.berserkgym.whatsapp;

import com.berserkgym.user.User;
import java.time.Clock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WhatsAppReminderTemplateService {

    private static final long TEMPLATE_ID = 1L;

    private final WhatsAppReminderTemplateRepository templates;
    private final Clock clock;

    public WhatsAppReminderTemplateService(WhatsAppReminderTemplateRepository templates, Clock clock) {
        this.templates = templates;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public String getTemplate() {
        return findTemplate().getTemplate();
    }

    @Transactional
    public String updateTemplate(String text) {
        WhatsAppReminderTemplate template = findTemplate();
        template.setTemplate(text.trim());
        template.setUpdatedAt(clock.instant());
        return template.getTemplate();
    }

    @Transactional(readOnly = true)
    public String render(User user, String planDetail) {
        return getTemplate()
                .replace("{nombre}", user.getNickname())
                .replace("{detallePlan}", planDetail);
    }

    private WhatsAppReminderTemplate findTemplate() {
        return templates.findById(TEMPLATE_ID)
                .orElseThrow(() -> new IllegalStateException("No está configurada la plantilla de recordatorio por WhatsApp"));
    }
}
