package com.berserkgym.admin;

import com.berserkgym.whatsapp.WhatsAppReminderTemplateService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class WhatsAppAdminController {

    private final WhatsAppAdminService adminMessages;
    private final WhatsAppReminderTemplateService reminderTemplate;

    public WhatsAppAdminController(WhatsAppAdminService adminMessages,
                                   WhatsAppReminderTemplateService reminderTemplate) {
        this.adminMessages = adminMessages;
        this.reminderTemplate = reminderTemplate;
    }

    public record CustomMessageRequest(
            @NotEmpty @Size(max = 100) List<@NotNull @Positive Long> userIds,
            @NotBlank @Size(max = 1000) String text) {}

    public record ReminderTemplateRequest(@NotBlank @Size(max = 1000) String text) {}

    public record ReminderTemplateDto(String text) {}

    @PostMapping("/users/whatsapp")
    public WhatsAppAdminService.BulkSendResult sendCustomMessage(@Valid @RequestBody CustomMessageRequest req) {
        return adminMessages.sendCustomMessage(req.userIds(), req.text());
    }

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
