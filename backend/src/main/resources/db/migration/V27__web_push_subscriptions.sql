ALTER TABLE device_tokens
    ALTER COLUMN token DROP NOT NULL,
    ADD COLUMN web_push_endpoint TEXT,
    ADD COLUMN web_push_p256dh VARCHAR(200),
    ADD COLUMN web_push_auth VARCHAR(100);

CREATE UNIQUE INDEX ux_device_tokens_web_push_endpoint
    ON device_tokens (web_push_endpoint)
    WHERE web_push_endpoint IS NOT NULL;
