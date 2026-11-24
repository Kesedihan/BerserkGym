ALTER TABLE users
    ADD COLUMN athlete_access BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN membership_term VARCHAR(16);

ALTER TABLE payments
    ADD COLUMN term VARCHAR(16);

UPDATE payments
SET term = CASE
    WHEN period_end - period_start = 0 THEN 'DAY'
    WHEN period_end - period_start = 6 THEN 'WEEK'
    WHEN period_end - period_start = 14 THEN 'FORTNIGHT'
    ELSE 'MONTH'
END;

ALTER TABLE payments
    ALTER COLUMN term SET NOT NULL;

ALTER TABLE membership_pricing
    ADD COLUMN daily_plan_name VARCHAR(80) NOT NULL DEFAULT 'Día · Acceso total',
    ADD COLUMN weekly_plan_name VARCHAR(80) NOT NULL DEFAULT 'Semana · Acceso total',
    ADD COLUMN fortnightly_plan_name VARCHAR(80) NOT NULL DEFAULT 'Quincena · Acceso total',
    ADD COLUMN monthly_plan_name VARCHAR(80) NOT NULL DEFAULT 'Mensual · Acceso total';

WITH latest_payment AS (
    SELECT DISTINCT ON (user_id)
        user_id,
        term,
        amount
    FROM payments
    ORDER BY user_id, paid_at DESC, id DESC
)
UPDATE users AS u
SET membership_term = payment.term,
    monthly_fee = payment.amount,
    plan_name = CASE
        WHEN u.plan_name IS NULL OR lower(u.plan_name) LIKE '%mensual%'
            THEN CASE payment.term
                WHEN 'DAY' THEN 'Día · Acceso total'
                WHEN 'WEEK' THEN 'Semana · Acceso total'
                WHEN 'FORTNIGHT' THEN 'Quincena · Acceso total'
                ELSE 'Mensual · Acceso total'
            END
        ELSE u.plan_name
    END
FROM latest_payment AS payment
WHERE u.id = payment.user_id;

UPDATE users
SET plan_name = NULL,
    monthly_fee = NULL,
    membership_term = NULL
WHERE plan_expires_at IS NULL
  AND NOT EXISTS (SELECT 1 FROM payments WHERE payments.user_id = users.id);
