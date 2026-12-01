ALTER TABLE workout_sessions
    ADD COLUMN client_mutation_id UUID,
    ADD COLUMN completion_result TEXT;

CREATE UNIQUE INDEX uq_workout_sessions_user_client_mutation
    ON workout_sessions (user_id, client_mutation_id)
    WHERE client_mutation_id IS NOT NULL;
