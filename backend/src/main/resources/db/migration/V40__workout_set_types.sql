ALTER TABLE workout_sets
    ADD COLUMN set_type VARCHAR(20) NOT NULL DEFAULT 'NORMAL';

CREATE TABLE routine_exercise_sets (
    id                  BIGSERIAL PRIMARY KEY,
    routine_exercise_id BIGINT      NOT NULL REFERENCES routine_exercises (id) ON DELETE CASCADE,
    position            INTEGER     NOT NULL,
    set_type            VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    CONSTRAINT ux_routine_exercise_set_position UNIQUE (routine_exercise_id, position)
);

INSERT INTO routine_exercise_sets (routine_exercise_id, position, set_type)
SELECT re.id, positions.position, 'NORMAL'
FROM routine_exercises re
CROSS JOIN LATERAL generate_series(1, re.sets) AS positions(position);
