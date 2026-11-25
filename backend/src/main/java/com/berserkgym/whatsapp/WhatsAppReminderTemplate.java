package com.berserkgym.whatsapp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "whatsapp_reminder_template")
@Getter
@Setter
@NoArgsConstructor
public class WhatsAppReminderTemplate {

    @Id
    private Long id;

    @Column(nullable = false, length = 1000)
    private String template;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
