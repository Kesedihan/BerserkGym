CREATE TABLE manual_members (
    id               BIGSERIAL PRIMARY KEY,
    full_name        VARCHAR(120) NOT NULL,
    phone            VARCHAR(30) NOT NULL,
    plan_name        VARCHAR(80) NOT NULL,
    monthly_fee      NUMERIC(10, 2) NOT NULL,
    membership_term  VARCHAR(16) NOT NULL,
    plan_expires_at  DATE NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL,
    updated_at       TIMESTAMPTZ NOT NULL
);
CREATE INDEX ix_manual_members_phone ON manual_members (phone);
CREATE INDEX ix_manual_members_updated ON manual_members (updated_at DESC);
CREATE INDEX ix_manual_members_expiry ON manual_members (plan_expires_at);

CREATE TABLE manual_payments (
    id               BIGSERIAL PRIMARY KEY,
    manual_member_id BIGINT NOT NULL REFERENCES manual_members (id),
    plan_name        VARCHAR(80) NOT NULL,
    amount           NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
    term             VARCHAR(16) NOT NULL,
    method           VARCHAR(20) NOT NULL,
    origin           VARCHAR(20) NOT NULL,
    reference        VARCHAR(40) UNIQUE,
    previous_expiry  DATE,
    period_start     DATE NOT NULL,
    period_end       DATE NOT NULL,
    registered_by    BIGINT REFERENCES users (id) ON DELETE SET NULL,
    paid_at          TIMESTAMPTZ NOT NULL
);
CREATE INDEX ix_manual_payments_member_paid ON manual_payments (manual_member_id, paid_at DESC);
CREATE INDEX ix_manual_payments_paid_at ON manual_payments (paid_at);
