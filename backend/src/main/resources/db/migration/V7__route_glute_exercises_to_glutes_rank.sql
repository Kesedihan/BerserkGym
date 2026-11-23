UPDATE exercises
SET muscle_group = 'GLUTES'
WHERE source_id IS NOT NULL
  AND body_part = 'upper legs'
  AND muscle_group = 'LEGS'
  AND target = 'glúteos';

UPDATE muscle_progress AS mp
SET total_volume_kg = 0,
    best_one_rm = 0,
    level = 1,
    updated_at = now()
WHERE mp.muscle_group IN ('LEGS', 'GLUTES')
  AND EXISTS (
      SELECT 1
      FROM workout_sessions AS workout_session
      JOIN workout_sets AS workout_set ON workout_set.session_id = workout_session.id
      JOIN exercises AS exercise ON exercise.id = workout_set.exercise_id
      WHERE workout_session.user_id = mp.user_id
        AND exercise.source_id IS NOT NULL
        AND exercise.muscle_group = 'GLUTES'
        AND exercise.target = 'glúteos'
        AND exercise.rankable = TRUE
  );

WITH affected_users AS (
    SELECT DISTINCT workout_session.user_id
    FROM workout_sessions AS workout_session
    JOIN workout_sets AS workout_set ON workout_set.session_id = workout_session.id
    JOIN exercises AS exercise ON exercise.id = workout_set.exercise_id
    WHERE exercise.source_id IS NOT NULL
      AND exercise.muscle_group = 'GLUTES'
      AND exercise.target = 'glúteos'
      AND exercise.rankable = TRUE
),
muscle_totals AS (
    SELECT workout_session.user_id,
           exercise.muscle_group,
           SUM(workout_set.weight_kg * workout_set.reps) AS total_volume_kg,
           MAX(
               CASE
                   WHEN workout_set.reps <= 0 OR workout_set.weight_kg <= 0 THEN 0
                   WHEN workout_set.reps = 1 THEN workout_set.weight_kg
                   ELSE workout_set.weight_kg * (1 + workout_set.reps / 30.0)
               END
           ) AS best_one_rm
    FROM workout_sessions AS workout_session
    JOIN affected_users ON affected_users.user_id = workout_session.user_id
    JOIN workout_sets AS workout_set ON workout_set.session_id = workout_session.id
    JOIN exercises AS exercise ON exercise.id = workout_set.exercise_id
    WHERE exercise.muscle_group IN ('LEGS', 'GLUTES')
      AND exercise.rankable = TRUE
    GROUP BY workout_session.user_id, exercise.muscle_group
)
INSERT INTO muscle_progress (user_id, muscle_group, total_volume_kg, best_one_rm, level, updated_at)
SELECT user_id,
       muscle_group,
       total_volume_kg,
       best_one_rm,
       CASE
           WHEN total_volume_kg >= 400000 THEN 10
           WHEN total_volume_kg >= 300000 THEN 9
           WHEN total_volume_kg >= 220000 THEN 8
           WHEN total_volume_kg >= 150000 THEN 7
           WHEN total_volume_kg >= 100000 THEN 6
           WHEN total_volume_kg >= 60000 THEN 5
           WHEN total_volume_kg >= 35000 THEN 4
           WHEN total_volume_kg >= 15000 THEN 3
           WHEN total_volume_kg >= 5000 THEN 2
           ELSE 1
       END,
       now()
FROM muscle_totals
WHERE TRUE
ON CONFLICT (user_id, muscle_group) DO UPDATE
SET total_volume_kg = EXCLUDED.total_volume_kg,
    best_one_rm = EXCLUDED.best_one_rm,
    level = EXCLUDED.level,
    updated_at = EXCLUDED.updated_at;
