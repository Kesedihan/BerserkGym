ALTER TABLE users
    ADD COLUMN birth_year INTEGER,
    ADD COLUMN strength_reference_sex VARCHAR(1);

ALTER TABLE users
    ADD CONSTRAINT ck_users_birth_year CHECK (birth_year IS NULL OR birth_year BETWEEN 1900 AND 2100),
    ADD CONSTRAINT ck_users_strength_reference_sex CHECK (strength_reference_sex IS NULL OR strength_reference_sex IN ('M', 'F'));

UPDATE exercises
SET lift_key = CASE source_id
    WHEN '0025' THEN 'BENCH'
    WHEN '1436' THEN 'SQUAT'
    WHEN '0032' THEN 'DEADLIFT'
END
WHERE source_id IN ('0025', '1436', '0032');
