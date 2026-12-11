ALTER TABLE streaks ADD COLUMN rest_week_start DATE;

UPDATE streaks
SET freezes_available = CASE
        WHEN freezes_available = 0
         AND freeze_used_on IS NOT NULL
         AND date_trunc('week', freeze_used_on::timestamp)
             = date_trunc('week', last_active_date::timestamp)
            THEN 1
        ELSE 2
    END,
    rest_week_start = date_trunc('week', last_active_date::timestamp)::date;
ALTER TABLE streaks RENAME COLUMN freezes_available TO rest_days_available;
ALTER TABLE streaks ALTER COLUMN rest_days_available SET DEFAULT 2;
ALTER TABLE streaks DROP COLUMN freeze_used_on;
ALTER TABLE streaks DROP COLUMN freeze_recharge_days;

ALTER TABLE streaks
    ADD CONSTRAINT streaks_rest_days_available_check
        CHECK (rest_days_available BETWEEN 0 AND 2);
