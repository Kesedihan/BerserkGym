UPDATE challenge_participants cp
SET progress = COALESCE((
    SELECT MAX(ws.weight_kg)
    FROM workout_sets ws
    JOIN workout_sessions s ON s.id = ws.session_id
    JOIN challenges c ON c.id = cp.challenge_id
    WHERE s.user_id = cp.user_id
      AND ws.exercise_id = c.exercise_id
      AND timezone('America/Bogota', s.finished_at)::date BETWEEN c.start_date AND c.end_date
), 0)
FROM challenges c
WHERE c.id = cp.challenge_id
  AND c.goal_type = 'ONE_RM';
