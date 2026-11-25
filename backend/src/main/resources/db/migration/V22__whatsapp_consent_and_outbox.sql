ALTER TABLE users
    ADD COLUMN whatsapp_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN whatsapp_opt_in_at TIMESTAMPTZ;

CREATE TABLE whatsapp_outbox (
    id                BIGSERIAL PRIMARY KEY,
    user_id           BIGINT REFERENCES users (id) ON DELETE SET NULL,
    phone             VARCHAR(30) NOT NULL,
    chat_id           VARCHAR(100),
    message           TEXT,
    event_type        VARCHAR(64) NOT NULL,
    status            VARCHAR(16) NOT NULL DEFAULT 'PENDING',
    retry_count       INTEGER NOT NULL DEFAULT 0,
    last_error        VARCHAR(120),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    sent_at           TIMESTAMPTZ,
    next_attempt_at   TIMESTAMPTZ,
    locked_until      TIMESTAMPTZ,
    CONSTRAINT ck_whatsapp_outbox_status CHECK (status IN ('PENDING', 'SENT', 'FAILED')),
    CONSTRAINT ck_whatsapp_outbox_retry_count CHECK (retry_count >= 0)
);

CREATE INDEX ix_whatsapp_outbox_pending
    ON whatsapp_outbox (next_attempt_at, created_at, id)
    WHERE status = 'PENDING';
