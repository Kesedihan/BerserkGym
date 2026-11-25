package com.berserkgym.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.event.TransactionPhase;

@Component
public class PasswordResetWhatsAppListener {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetWhatsAppListener.class);

    private final MessageSender messages;

    public PasswordResetWhatsAppListener(MessageSender messages) {
        this.messages = messages;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void send(PasswordResetWhatsAppRequested event) {
        if (messages.sendWhatsApp(event.phone(), event.message())) {
            return;
        }
        if (messages.emailEnabled() && event.fallbackEmail() != null) {
            messages.sendEmail(event.fallbackEmail(), event.fallbackSubject(), event.fallbackText());
        } else {
            log.error("No hay canal de respaldo disponible para entregar la recuperación de contraseña.");
        }
    }
}
