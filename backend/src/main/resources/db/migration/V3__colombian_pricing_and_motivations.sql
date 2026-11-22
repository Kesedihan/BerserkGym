-- Los importes anteriores estaban expresados en EUR. Factor aprobado: 40 EUR -> 50.000 COP.
ALTER TABLE users ALTER COLUMN monthly_fee TYPE NUMERIC(14, 2);
ALTER TABLE payments ALTER COLUMN amount TYPE NUMERIC(14, 2);
ALTER TABLE maintenance_records ALTER COLUMN estimated_cost TYPE NUMERIC(14, 2);
ALTER TABLE maintenance_records ALTER COLUMN actual_cost TYPE NUMERIC(14, 2);

UPDATE users SET monthly_fee = monthly_fee * 1250 WHERE monthly_fee IS NOT NULL;
UPDATE payments SET amount = amount * 1250;
UPDATE maintenance_records SET estimated_cost = estimated_cost * 1250 WHERE estimated_cost IS NOT NULL;
UPDATE maintenance_records SET actual_cost = actual_cost * 1250 WHERE actual_cost IS NOT NULL;

CREATE TABLE membership_pricing (
    id              BIGINT PRIMARY KEY CHECK (id = 1),
    daily_fee       NUMERIC(14, 2) NOT NULL CHECK (daily_fee >= 0),
    weekly_fee      NUMERIC(14, 2) NOT NULL CHECK (weekly_fee >= 0),
    fortnightly_fee NUMERIC(14, 2) NOT NULL CHECK (fortnightly_fee >= 0),
    monthly_fee     NUMERIC(14, 2) NOT NULL CHECK (monthly_fee >= 0)
);

INSERT INTO membership_pricing (id, daily_fee, weekly_fee, fortnightly_fee, monthly_fee)
VALUES (1, 4000, 15000, 30000, 50000);

CREATE TABLE motivational_messages (
    id      BIGSERIAL PRIMARY KEY,
    text    VARCHAR(240) NOT NULL,
    active  BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO motivational_messages (text) VALUES
    ('No se trata de ser el mejor. Se trata de ser mejor que ayer.'),
    ('La constancia es tu verdadero poder.'),
    ('Cada repetición cuenta. Cada día suma.'),
    ('No naciste para rendirte.'),
    ('La disciplina vence al talento cuando el talento no entrena.'),
    ('Hoy es un buen día para romper tu récord.'),
    ('Tu única competencia es quien eras ayer.'),
    ('El dolor de hoy es la fuerza de mañana.'),
    ('Entrena con propósito. Haz de cada día una victoria.'),
    ('Las excusas no levantan peso.');
