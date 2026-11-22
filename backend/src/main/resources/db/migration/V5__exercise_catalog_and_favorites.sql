ALTER TABLE exercises
    ADD COLUMN source_id VARCHAR(20),
    ADD COLUMN body_part VARCHAR(80),
    ADD COLUMN target VARCHAR(80),
    ADD COLUMN secondary_muscles TEXT,
    ADD COLUMN instructions_es TEXT,
    ADD COLUMN rankable BOOLEAN NOT NULL DEFAULT TRUE;

CREATE UNIQUE INDEX ux_exercises_source_id ON exercises (source_id);
CREATE INDEX ix_exercises_target ON exercises (target);

CREATE TABLE exercise_favorites (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    exercise_id BIGINT NOT NULL REFERENCES exercises (id) ON DELETE CASCADE,
    saved_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ux_exercise_favorite UNIQUE (user_id, exercise_id)
);
CREATE INDEX ix_exercise_favorites_user ON exercise_favorites (user_id, saved_at DESC);
