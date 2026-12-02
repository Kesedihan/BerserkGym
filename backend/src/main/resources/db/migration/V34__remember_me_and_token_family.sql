ALTER TABLE refresh_tokens
    ADD COLUMN remember_me BOOLEAN,
    ADD COLUMN family_id UUID,
    ADD COLUMN absolute_expires_at TIMESTAMPTZ,
    ADD COLUMN revoked_at TIMESTAMPTZ,
    ADD COLUMN grace_refresh_token_ciphertext TEXT,
    ADD COLUMN grace_expires_at TIMESTAMPTZ;

UPDATE refresh_tokens
SET remember_me = TRUE,
    family_id = md5(id::text || created_at::text)::uuid,
    absolute_expires_at = LEAST(expires_at, created_at + INTERVAL '90 days');

ALTER TABLE refresh_tokens
    ALTER COLUMN remember_me SET NOT NULL,
    ALTER COLUMN remember_me SET DEFAULT TRUE,
    ALTER COLUMN family_id SET NOT NULL,
    ALTER COLUMN absolute_expires_at SET NOT NULL;

CREATE INDEX ix_refresh_tokens_family ON refresh_tokens (family_id);
CREATE INDEX ix_refresh_tokens_grace_expiry ON refresh_tokens (grace_expires_at)
    WHERE grace_expires_at IS NOT NULL;
