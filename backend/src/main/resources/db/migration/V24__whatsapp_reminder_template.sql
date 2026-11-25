CREATE TABLE whatsapp_reminder_template (
    id        BIGINT PRIMARY KEY CHECK (id = 1),
    template  VARCHAR(1000) NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO whatsapp_reminder_template (id, template)
VALUES (1, 'Hola {nombre}, {detallePlan}. Escríbenos si necesitas ayuda.');
