CREATE TABLE medal_metric_definitions (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(60) NOT NULL,
    description   VARCHAR(300) NOT NULL,
    source_metric VARCHAR(24) NOT NULL CHECK (source_metric IN (
        'WORKOUTS', 'MONTHLY_WORKOUTS', 'STREAK', 'VOLUME_KG', 'CHALLENGES', 'FRIENDS',
        'MUSCLE_LEVEL', 'BALANCED_MUSCLES'
    )),
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    created_by    BIGINT NOT NULL REFERENCES users (id),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_medal_metric_definitions_name_ci
    ON medal_metric_definitions (lower(name));

ALTER TABLE medal_definitions
    ADD COLUMN metric_definition_id BIGINT REFERENCES medal_metric_definitions (id) ON DELETE SET NULL;

ALTER TABLE medal_definitions
    DROP CONSTRAINT medal_definitions_metric_check;

ALTER TABLE medal_definitions
    ADD CONSTRAINT medal_definitions_metric_check CHECK (metric IN (
        'WORKOUTS', 'MONTHLY_WORKOUTS', 'STREAK', 'VOLUME_KG', 'CHALLENGES', 'FRIENDS',
        'MUSCLE_LEVEL', 'BALANCED_MUSCLES'
    ));

CREATE INDEX ix_medal_definitions_metric_definition_id
    ON medal_definitions (metric_definition_id);
