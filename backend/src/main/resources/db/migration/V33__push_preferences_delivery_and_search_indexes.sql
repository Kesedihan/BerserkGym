DELETE FROM device_tokens
WHERE platform = 'WEB';

CREATE TABLE notification_preferences (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type        VARCHAR(40) NOT NULL,
    enabled     BOOLEAN     NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL,
    CONSTRAINT ux_notification_preferences_user_type UNIQUE (user_id, type)
);

CREATE TABLE push_delivery_attempts (
    id             BIGSERIAL PRIMARY KEY,
    delivery_id    VARCHAR(36) NOT NULL,
    user_id        BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type           VARCHAR(40) NOT NULL,
    attempt_number INTEGER     NOT NULL,
    status         VARCHAR(32) NOT NULL,
    attempted_at   TIMESTAMPTZ NOT NULL,
    completed_at   TIMESTAMPTZ NOT NULL,
    CONSTRAINT ux_push_delivery_attempts_delivery_number UNIQUE (delivery_id, attempt_number)
);
CREATE INDEX ix_push_delivery_attempts_user_time
    ON push_delivery_attempts (user_id, attempted_at DESC);

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE OR REPLACE FUNCTION unaccent_immutable(text)
RETURNS text
LANGUAGE SQL
IMMUTABLE
STRICT
PARALLEL SAFE
AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $$;

CREATE INDEX ix_users_full_name_search
    ON users USING gin (lower(unaccent_immutable(full_name)) gin_trgm_ops);
CREATE INDEX ix_users_nickname_search
    ON users USING gin (lower(unaccent_immutable(nickname)) gin_trgm_ops);
CREATE INDEX ix_users_member_code_search
    ON users USING gin (lower(unaccent_immutable(member_code)) gin_trgm_ops);
CREATE INDEX ix_users_phone_search
    ON users USING gin (phone gin_trgm_ops);
