ALTER TABLE equipment
    ALTER COLUMN image_url TYPE TEXT;

ALTER TABLE exercises
    ALTER COLUMN image_url TYPE TEXT;

ALTER TABLE workout_sessions
    ADD COLUMN photos TEXT;

ALTER TABLE challenges
    ALTER COLUMN target_value DROP NOT NULL;

UPDATE challenges
SET target_value = NULL
WHERE goal_type = 'ONE_RM';
