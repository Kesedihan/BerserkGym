ALTER TABLE notifications
    ADD COLUMN action_url TEXT;

CREATE TABLE membership_expiry_reminders (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at    DATE        NOT NULL,
    reminder_type VARCHAR(16) NOT NULL CHECK (reminder_type IN ('FIVE_DAYS', 'DUE_TODAY')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_membership_expiry_reminder UNIQUE (user_id, expires_at, reminder_type)
);

DROP TABLE IF EXISTS whatsapp_outbox;

UPDATE whatsapp_reminder_template
SET template = 'Hola {nombre}, te recordamos que {detallePlan}. Renueva tu plan en BerserkGym y sigue entrenando con nosotros. ¡Te esperamos!'
WHERE id = 1
  AND template = 'Hola {nombre}, {detallePlan}. Escríbenos si necesitas ayuda.';
