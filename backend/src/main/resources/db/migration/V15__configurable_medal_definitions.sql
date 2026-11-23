CREATE TABLE medal_definitions (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(60) NOT NULL,
    description VARCHAR(300) NOT NULL,
    icon        VARCHAR(24) NOT NULL,
    metric      VARCHAR(24) NOT NULL CHECK (metric IN (
        'WORKOUTS', 'MONTHLY_WORKOUTS', 'STREAK', 'VOLUME_KG', 'CHALLENGES', 'FRIENDS'
    )),
    target      DOUBLE PRECISION NOT NULL CHECK (target > 0),
    active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_by  BIGINT NOT NULL REFERENCES users (id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ix_medal_definitions_active_id ON medal_definitions (active, id);
