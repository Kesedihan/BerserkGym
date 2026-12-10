CREATE TEMP TABLE corrected_bodyweight_sets ON COMMIT DROP AS
SELECT DISTINCT workout_set.id,
       workout_set.session_id,
       workout_set.exercise_id,
       workout_set.weight_kg AS previous_weight_kg,
       workout_session.user_id,
       exercise.muscle_group,
       exercise.rankable
FROM workout_sets AS workout_set
JOIN workout_sessions AS workout_session ON workout_session.id = workout_set.session_id
JOIN exercises AS exercise ON exercise.id = workout_set.exercise_id
JOIN body_weight_logs AS body_weight
  ON body_weight.user_id = workout_session.user_id
 AND body_weight.logged_on = timezone('America/Bogota', workout_session.finished_at)::date
 AND body_weight.weight_kg = workout_set.weight_kg
WHERE lower(btrim(exercise.equipment_type)) IN ('peso corporal', 'body weight');

UPDATE workout_sets AS workout_set
SET weight_kg = 0
FROM corrected_bodyweight_sets AS corrected
WHERE workout_set.id = corrected.id;

UPDATE workout_sessions AS workout_session
SET total_volume_kg = COALESCE((
    SELECT SUM(workout_set.weight_kg * workout_set.reps)
    FROM workout_sets AS workout_set
    WHERE workout_set.session_id = workout_session.id
), 0)
WHERE workout_session.id IN (
    SELECT DISTINCT corrected.session_id
    FROM corrected_bodyweight_sets AS corrected
);

UPDATE workout_sessions AS workout_session
SET pr_exercise_id = NULL,
    pr_weight_kg = NULL
WHERE EXISTS (
    SELECT 1
    FROM corrected_bodyweight_sets AS corrected
    WHERE corrected.session_id = workout_session.id
      AND corrected.exercise_id = workout_session.pr_exercise_id
      AND corrected.previous_weight_kg = workout_session.pr_weight_kg
);

UPDATE challenge_participants AS participant
SET progress = COALESCE((
    SELECT MAX(workout_set.weight_kg)
    FROM workout_sets AS workout_set
    JOIN workout_sessions AS workout_session ON workout_session.id = workout_set.session_id
    JOIN challenges AS challenge ON challenge.id = participant.challenge_id
    WHERE workout_session.user_id = participant.user_id
      AND workout_set.exercise_id = challenge.exercise_id
      AND timezone('America/Bogota', workout_session.finished_at)::date
          BETWEEN challenge.start_date AND challenge.end_date
), 0)
FROM challenges AS challenge
WHERE challenge.id = participant.challenge_id
  AND challenge.goal_type = 'ONE_RM'
  AND participant.user_id IN (
      SELECT DISTINCT corrected.user_id
      FROM corrected_bodyweight_sets AS corrected
  );

CREATE TEMP TABLE corrected_bodyweight_muscles ON COMMIT DROP AS
SELECT DISTINCT corrected.user_id, corrected.muscle_group
FROM corrected_bodyweight_sets AS corrected
WHERE corrected.rankable = TRUE
  AND corrected.muscle_group <> 'CARDIO';

WITH muscle_stats AS (
    SELECT workout_session.user_id,
           exercise.muscle_group,
           SUM(workout_set.weight_kg * workout_set.reps) AS total_volume_kg,
           MAX(
               CASE
                   WHEN workout_set.reps > 0 AND workout_set.weight_kg > 0
                       THEN workout_set.weight_kg * (1 + workout_set.reps / 30.0)
                   ELSE 0
               END
           ) AS best_one_rm
    FROM workout_sets AS workout_set
    JOIN workout_sessions AS workout_session ON workout_session.id = workout_set.session_id
    JOIN exercises AS exercise ON exercise.id = workout_set.exercise_id
    WHERE exercise.rankable = TRUE
      AND exercise.muscle_group <> 'CARDIO'
      AND EXISTS (
          SELECT 1
          FROM corrected_bodyweight_muscles AS affected
          WHERE affected.user_id = workout_session.user_id
            AND affected.muscle_group = exercise.muscle_group
      )
    GROUP BY workout_session.user_id, exercise.muscle_group
),
recalculated AS (
    SELECT affected.user_id,
           affected.muscle_group,
           COALESCE(stats.total_volume_kg, 0) AS total_volume_kg,
           COALESCE(stats.best_one_rm, 0) AS best_one_rm
    FROM corrected_bodyweight_muscles AS affected
    LEFT JOIN muscle_stats AS stats
      ON stats.user_id = affected.user_id
     AND stats.muscle_group = affected.muscle_group
)
INSERT INTO muscle_progress (
    user_id, muscle_group, total_volume_kg, best_one_rm, best_relative_strength, level, updated_at
)
SELECT recalculated.user_id,
       recalculated.muscle_group,
       recalculated.total_volume_kg,
       recalculated.best_one_rm,
       CASE
           WHEN users.weight_kg > 0 THEN recalculated.best_one_rm / users.weight_kg
           ELSE 0
       END,
       CASE
           WHEN recalculated.total_volume_kg >= 400000 THEN 10
           WHEN recalculated.total_volume_kg >= 300000 THEN 9
           WHEN recalculated.total_volume_kg >= 220000 THEN 8
           WHEN recalculated.total_volume_kg >= 150000 THEN 7
           WHEN recalculated.total_volume_kg >= 100000 THEN 6
           WHEN recalculated.total_volume_kg >= 60000 THEN 5
           WHEN recalculated.total_volume_kg >= 35000 THEN 4
           WHEN recalculated.total_volume_kg >= 15000 THEN 3
           WHEN recalculated.total_volume_kg >= 5000 THEN 2
           ELSE 1
       END,
       now()
FROM recalculated
JOIN users ON users.id = recalculated.user_id
ON CONFLICT (user_id, muscle_group) DO UPDATE
SET total_volume_kg = EXCLUDED.total_volume_kg,
    best_one_rm = EXCLUDED.best_one_rm,
    best_relative_strength = EXCLUDED.best_relative_strength,
    level = EXCLUDED.level,
    updated_at = EXCLUDED.updated_at;
