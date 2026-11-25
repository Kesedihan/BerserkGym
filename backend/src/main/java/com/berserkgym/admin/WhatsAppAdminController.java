package com.berserkgym.admin;

import com.berserkgym.whatsapp.WhatsAppReminderTemplateService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class WhatsAppAdminController {

    private final WhatsAppReminderTemplateService reminderTemplate;

    public WhatsAppAdminController(WhatsAppReminderTemplateService reminderTemplate) {
        this.reminderTemplate = reminderTemplate;
    }

    public record ReminderTemplateRequest(@NotBlank @Size(max = 1000) String text) {}

    public record ReminderTemplateDto(String text) {}

    @GetMapping("/whatsapp/reminder-template")
    @Transactional(readOnly = true)
    public ReminderTemplateDto reminderTemplate() {
        return new ReminderTemplateDto(reminderTemplate.getTemplate());
    }

    @PutMapping("/whatsapp/reminder-template")
    public ReminderTemplateDto updateReminderTemplate(@Valid @RequestBody ReminderTemplateRequest req) {
        return new ReminderTemplateDto(reminderTemplate.updateTemplate(req.text()));
    }
}
