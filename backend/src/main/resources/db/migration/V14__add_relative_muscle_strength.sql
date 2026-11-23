ALTER TABLE muscle_progress
    ADD COLUMN best_relative_strength DOUBLE PRECISION NOT NULL DEFAULT 0;

UPDATE muscle_progress mp
SET best_relative_strength = mp.best_one_rm / u.weight_kg
FROM users u
WHERE mp.user_id = u.id AND u.weight_kg > 0;
