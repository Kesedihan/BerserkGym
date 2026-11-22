-- V2 loaded example inventory and a starter exercise catalog. Remove those seed rows
-- for real deployments; keep any exercises already used by routines or workouts.
DELETE FROM equipment
WHERE id BETWEEN 1 AND 24
  AND code IN (
    'Banco 01', 'Banco 02', 'Banco 03', 'Rack 01', 'Rack 02', 'Plataforma 01',
    'Estación 04', 'Estación 05', 'Estación 06', 'Máquina 01', 'Máquina 02',
    'Máquina 03', 'Máquina 04', 'Máquina 05', 'Máquina 06', 'Máquina 07',
    'Máquina 08', 'Máquina 09', 'Multipower 01', 'Dominadas 01', 'Paralelas 01',
    'Mancuernas', 'Cinta 01', 'Remo 01'
  );

DELETE FROM exercises exercise
WHERE exercise.id BETWEEN 1 AND 38
  AND NOT EXISTS (
    SELECT 1 FROM routine_exercises routine_exercise WHERE routine_exercise.exercise_id = exercise.id
  )
  AND NOT EXISTS (
    SELECT 1 FROM workout_sets workout_set WHERE workout_set.exercise_id = exercise.id
  );
