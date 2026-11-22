-- =====================================================================
-- BerserkGym · Esquema inicial
-- Convenciones: snake_case, BIGSERIAL como PK, TIMESTAMPTZ (UTC) para
-- instantes y DATE para días "de calendario" del gimnasio.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Usuarios, suscripción y autenticación (Módulos A, B, E)
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id                BIGSERIAL PRIMARY KEY,
    member_code       VARCHAR(20)  UNIQUE,
    full_name         VARCHAR(120) NOT NULL,
    nickname          VARCHAR(40)  NOT NULL,
    phone             VARCHAR(30)  NOT NULL UNIQUE,
    email             VARCHAR(160),
    password_hash     VARCHAR(100) NOT NULL,
    role              VARCHAR(20)  NOT NULL,
    weight_kg         DOUBLE PRECISION,
    height_cm         INTEGER,
    avatar_url        VARCHAR(500),
    xp                INTEGER      NOT NULL DEFAULT 0,
    enabled           BOOLEAN      NOT NULL DEFAULT TRUE,
    plan_name         VARCHAR(80),
    monthly_fee       NUMERIC(10, 2),
    plan_expires_at   DATE,
    last_reminder_at  TIMESTAMPTZ,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX ux_users_nickname ON users (lower(nickname));
CREATE UNIQUE INDEX ux_users_email ON users (lower(email)) WHERE email IS NOT NULL;
CREATE INDEX ix_users_plan_expires ON users (plan_expires_at);

CREATE TABLE refresh_tokens (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash  VARCHAR(100) NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ  NOT NULL,
    revoked     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX ix_refresh_tokens_user ON refresh_tokens (user_id);

CREATE TABLE password_reset_tokens (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    code_hash   VARCHAR(100) NOT NULL,
    expires_at  TIMESTAMPTZ  NOT NULL,
    attempts    INTEGER      NOT NULL DEFAULT 0,
    used        BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX ix_password_reset_user ON password_reset_tokens (user_id);

CREATE TABLE payments (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    amount           NUMERIC(10, 2) NOT NULL,
    method           VARCHAR(20)    NOT NULL,
    reference        VARCHAR(40)    UNIQUE,
    previous_expiry  DATE,
    period_start     DATE           NOT NULL,
    period_end       DATE           NOT NULL,
    registered_by    BIGINT         REFERENCES users (id),
    paid_at          TIMESTAMPTZ    NOT NULL DEFAULT now()
);
CREATE INDEX ix_payments_user ON payments (user_id);
CREATE INDEX ix_payments_paid_at ON payments (paid_at);

CREATE TABLE body_weight_logs (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    weight_kg  DOUBLE PRECISION NOT NULL,
    logged_on  DATE             NOT NULL,
    CONSTRAINT ux_body_weight_day UNIQUE (user_id, logged_on)
);

-- ---------------------------------------------------------------------
-- Accesos y asistencia (RF-05, RF-15, RF-18, CU-01)
-- ---------------------------------------------------------------------
CREATE TABLE access_logs (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    scanned_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    granted       BOOLEAN     NOT NULL,
    reason        VARCHAR(40) NOT NULL,
    method        VARCHAR(10) NOT NULL,
    checkpoint    VARCHAR(60),
    validated_by  BIGINT      REFERENCES users (id)
);
CREATE INDEX ix_access_logs_scanned ON access_logs (scanned_at);
CREATE INDEX ix_access_logs_user ON access_logs (user_id);

-- Un registro por usuario y día con actividad (entreno o acceso). Alimenta rachas y calendario.
CREATE TABLE activity_days (
    id             BIGSERIAL PRIMARY KEY,
    user_id        BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    activity_date  DATE        NOT NULL,
    source         VARCHAR(20) NOT NULL,
    CONSTRAINT ux_activity_day UNIQUE (user_id, activity_date)
);

CREATE TABLE streaks (
    user_id                BIGINT PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    current_streak         INTEGER NOT NULL DEFAULT 0,
    best_streak            INTEGER NOT NULL DEFAULT 0,
    last_active_date       DATE,
    freezes_available      INTEGER NOT NULL DEFAULT 1,
    freeze_recharge_days   INTEGER NOT NULL DEFAULT 0,
    freeze_used_on         DATE
);

-- ---------------------------------------------------------------------
-- Equipos y mantenimiento (RF-07, RF-19)
-- ---------------------------------------------------------------------
CREATE TABLE equipment (
    id          BIGSERIAL PRIMARY KEY,
    code        VARCHAR(30)  NOT NULL UNIQUE,
    name        VARCHAR(100) NOT NULL,
    category    VARCHAR(60)  NOT NULL,
    zone        VARCHAR(80),
    status      VARCHAR(20)  NOT NULL DEFAULT 'AVAILABLE',
    image_url   VARCHAR(500),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE maintenance_records (
    id                  BIGSERIAL PRIMARY KEY,
    equipment_id        BIGINT         NOT NULL REFERENCES equipment (id) ON DELETE CASCADE,
    kind                VARCHAR(20)    NOT NULL,
    target_status       VARCHAR(20)    NOT NULL,
    description         TEXT,
    responsible         VARCHAR(120),
    started_at          TIMESTAMPTZ    NOT NULL DEFAULT now(),
    expected_return_at  TIMESTAMPTZ,
    closed_at           TIMESTAMPTZ,
    estimated_cost      NUMERIC(10, 2),
    actual_cost         NUMERIC(10, 2),
    paid                BOOLEAN        NOT NULL DEFAULT FALSE
);
CREATE INDEX ix_maintenance_equipment ON maintenance_records (equipment_id);

-- ---------------------------------------------------------------------
-- Ejercicios y rutinas (RF-06, RF-07, RF-19)
-- ---------------------------------------------------------------------
CREATE TABLE exercises (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    muscle_group    VARCHAR(20)  NOT NULL,
    mechanic        VARCHAR(20)  NOT NULL,
    equipment_type  VARCHAR(60)  NOT NULL,
    equipment_id    BIGINT       REFERENCES equipment (id) ON DELETE SET NULL,
    alternative_id  BIGINT       REFERENCES exercises (id) ON DELETE SET NULL,
    lift_key        VARCHAR(20),
    description     TEXT,
    image_url       VARCHAR(500),
    active          BOOLEAN      NOT NULL DEFAULT TRUE
);
CREATE INDEX ix_exercises_muscle ON exercises (muscle_group);

CREATE TABLE training_plans (
    id                 BIGSERIAL PRIMARY KEY,
    name               VARCHAR(100) NOT NULL,
    objective          VARCHAR(200),
    athlete_id         BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    coach_id           BIGINT       NOT NULL REFERENCES users (id),
    start_date         DATE         NOT NULL,
    end_date           DATE         NOT NULL,
    sessions_per_week  INTEGER      NOT NULL,
    active             BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX ix_training_plans_athlete ON training_plans (athlete_id);

CREATE TABLE routines (
    id                 BIGSERIAL PRIMARY KEY,
    name               VARCHAR(100) NOT NULL,
    description        VARCHAR(300),
    objective          VARCHAR(200),
    category           VARCHAR(60),
    level              VARCHAR(20)  NOT NULL DEFAULT 'ALL',
    duration_min       INTEGER,
    image_url          VARCHAR(500),
    kind               VARCHAR(20)  NOT NULL,
    visibility         VARCHAR(20)  NOT NULL DEFAULT 'PRIVATE',
    featured           BOOLEAN      NOT NULL DEFAULT FALSE,
    draft              BOOLEAN      NOT NULL DEFAULT FALSE,
    owner_id           BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    assigned_to_id     BIGINT       REFERENCES users (id) ON DELETE CASCADE,
    plan_id            BIGINT       REFERENCES training_plans (id) ON DELETE SET NULL,
    schedule_days      VARCHAR(40),
    coach_note         VARCHAR(500),
    source_routine_id  BIGINT       REFERENCES routines (id) ON DELETE SET NULL,
    save_count         INTEGER      NOT NULL DEFAULT 0,
    last_performed_at  TIMESTAMPTZ,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX ix_routines_owner ON routines (owner_id);
CREATE INDEX ix_routines_assigned ON routines (assigned_to_id);
CREATE INDEX ix_routines_kind ON routines (kind);

CREATE TABLE routine_exercises (
    id           BIGSERIAL PRIMARY KEY,
    routine_id   BIGINT           NOT NULL REFERENCES routines (id) ON DELETE CASCADE,
    exercise_id  BIGINT           NOT NULL REFERENCES exercises (id),
    position     INTEGER          NOT NULL,
    sets         INTEGER          NOT NULL,
    reps         INTEGER          NOT NULL,
    weight_kg    DOUBLE PRECISION,
    rest_sec     INTEGER,
    note         VARCHAR(200)
);
CREATE INDEX ix_routine_exercises_routine ON routine_exercises (routine_id);

-- ---------------------------------------------------------------------
-- Entrenamientos registrados (RF-08, CU-02)
-- ---------------------------------------------------------------------
CREATE TABLE workout_sessions (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    routine_id       BIGINT           REFERENCES routines (id) ON DELETE SET NULL,
    title            VARCHAR(100)     NOT NULL,
    note             VARCHAR(300),
    started_at       TIMESTAMPTZ      NOT NULL,
    finished_at      TIMESTAMPTZ      NOT NULL,
    duration_min     INTEGER          NOT NULL,
    total_volume_kg  DOUBLE PRECISION NOT NULL DEFAULT 0,
    exercise_count   INTEGER          NOT NULL DEFAULT 0,
    pr_exercise_id   BIGINT           REFERENCES exercises (id) ON DELETE SET NULL,
    pr_weight_kg     DOUBLE PRECISION
);
CREATE INDEX ix_workout_sessions_user ON workout_sessions (user_id, finished_at DESC);
CREATE INDEX ix_workout_sessions_finished ON workout_sessions (finished_at DESC);

CREATE TABLE workout_sets (
    id           BIGSERIAL PRIMARY KEY,
    session_id   BIGINT           NOT NULL REFERENCES workout_sessions (id) ON DELETE CASCADE,
    exercise_id  BIGINT           NOT NULL REFERENCES exercises (id),
    set_number   INTEGER          NOT NULL,
    reps         INTEGER          NOT NULL,
    weight_kg    DOUBLE PRECISION NOT NULL
);
CREATE INDEX ix_workout_sets_session ON workout_sets (session_id);
CREATE INDEX ix_workout_sets_exercise ON workout_sets (exercise_id);

-- ---------------------------------------------------------------------
-- Gamificación: rangos por músculo (RF-09)
-- ---------------------------------------------------------------------
CREATE TABLE muscle_progress (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    muscle_group     VARCHAR(20)      NOT NULL,
    total_volume_kg  DOUBLE PRECISION NOT NULL DEFAULT 0,
    best_one_rm      DOUBLE PRECISION NOT NULL DEFAULT 0,
    level            INTEGER          NOT NULL DEFAULT 1,
    updated_at       TIMESTAMPTZ      NOT NULL DEFAULT now(),
    CONSTRAINT ux_muscle_progress UNIQUE (user_id, muscle_group)
);

-- ---------------------------------------------------------------------
-- Comunidad (RF-11)
-- ---------------------------------------------------------------------
CREATE TABLE friendships (
    id            BIGSERIAL PRIMARY KEY,
    requester_id  BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    addressee_id  BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    status        VARCHAR(20) NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    responded_at  TIMESTAMPTZ,
    CONSTRAINT ux_friendship UNIQUE (requester_id, addressee_id),
    CONSTRAINT ck_friendship_self CHECK (requester_id <> addressee_id)
);
CREATE INDEX ix_friendships_addressee ON friendships (addressee_id);

CREATE TABLE workout_likes (
    id          BIGSERIAL PRIMARY KEY,
    session_id  BIGINT      NOT NULL REFERENCES workout_sessions (id) ON DELETE CASCADE,
    user_id     BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ux_workout_like UNIQUE (session_id, user_id)
);

CREATE TABLE workout_comments (
    id          BIGSERIAL PRIMARY KEY,
    session_id  BIGINT       NOT NULL REFERENCES workout_sessions (id) ON DELETE CASCADE,
    user_id     BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    body        VARCHAR(500) NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX ix_workout_comments_session ON workout_comments (session_id);

-- ---------------------------------------------------------------------
-- Retos (RF-12, CU-03)
-- ---------------------------------------------------------------------
CREATE TABLE challenges (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(40)      NOT NULL,
    description   VARCHAR(200),
    goal_type     VARCHAR(30)      NOT NULL,
    target_value  DOUBLE PRECISION NOT NULL,
    start_date    DATE             NOT NULL,
    end_date      DATE             NOT NULL,
    visibility    VARCHAR(20)      NOT NULL,
    official      BOOLEAN          NOT NULL DEFAULT FALSE,
    creator_id    BIGINT           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    exercise_id   BIGINT           REFERENCES exercises (id) ON DELETE SET NULL,
    xp_reward     INTEGER          NOT NULL DEFAULT 0,
    image_url     VARCHAR(500),
    completed_at  TIMESTAMPTZ,
    created_at    TIMESTAMPTZ      NOT NULL DEFAULT now()
);
CREATE INDEX ix_challenges_dates ON challenges (start_date, end_date);

CREATE TABLE challenge_participants (
    id            BIGSERIAL PRIMARY KEY,
    challenge_id  BIGINT           NOT NULL REFERENCES challenges (id) ON DELETE CASCADE,
    user_id       BIGINT           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    progress      DOUBLE PRECISION NOT NULL DEFAULT 0,
    completed     BOOLEAN          NOT NULL DEFAULT FALSE,
    completed_at  TIMESTAMPTZ,
    joined_at     TIMESTAMPTZ      NOT NULL DEFAULT now(),
    CONSTRAINT ux_challenge_participant UNIQUE (challenge_id, user_id)
);
CREATE INDEX ix_challenge_participants_user ON challenge_participants (user_id);

-- ---------------------------------------------------------------------
-- Administración: notas rápidas (RF-16)
-- ---------------------------------------------------------------------
CREATE TABLE quick_notes (
    id          BIGSERIAL PRIMARY KEY,
    title       VARCHAR(80)  NOT NULL,
    body        VARCHAR(500),
    category    VARCHAR(30)  NOT NULL,
    color       VARCHAR(20)  NOT NULL,
    pinned      BOOLEAN      NOT NULL DEFAULT FALSE,
    done        BOOLEAN      NOT NULL DEFAULT FALSE,
    author_id   BIGINT       NOT NULL REFERENCES users (id),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Notificaciones in-app y dispositivos push (RF-17)
-- ---------------------------------------------------------------------
CREATE TABLE notifications (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type        VARCHAR(30)  NOT NULL,
    title       VARCHAR(120) NOT NULL,
    body        VARCHAR(500),
    read        BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX ix_notifications_user ON notifications (user_id, created_at DESC);

CREATE TABLE device_tokens (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token         VARCHAR(400) NOT NULL UNIQUE,
    platform      VARCHAR(10)  NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    last_seen_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX ix_device_tokens_user ON device_tokens (user_id);
