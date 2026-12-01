CREATE TABLE gym_access_settings (
    id                  BIGINT PRIMARY KEY,
    access_mode         VARCHAR(20) NOT NULL DEFAULT 'PERSONAL_USER',
    static_qr_version   INTEGER NOT NULL DEFAULT 1,
    static_qr_updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_gym_access_mode CHECK (access_mode IN ('STATIC_VENUE', 'PERSONAL_USER')),
    CONSTRAINT ck_gym_static_qr_version CHECK (static_qr_version > 0)
);

INSERT INTO gym_access_settings (id, access_mode, static_qr_version, static_qr_updated_at)
VALUES (1, 'PERSONAL_USER', 1, now());

ALTER TABLE access_logs
    ALTER COLUMN method TYPE VARCHAR(16);
