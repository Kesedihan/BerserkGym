-- =====================================================================
-- Catálogo base: equipos del gimnasio y ejercicios.
-- Los usuarios, rutinas plantilla y datos de demo se crean desde Java
-- (necesitan contraseñas cifradas con BCrypt).
-- =====================================================================

INSERT INTO equipment (code, name, category, zone, status) VALUES
 ('Banco 01',        'Banco plano',             'Barra libre',          'Zona de fuerza',      'AVAILABLE'),
 ('Banco 02',        'Banco de press',          'Barra libre',          'Zona de fuerza',      'AVAILABLE'),
 ('Banco 03',        'Banco ajustable',         'Peso libre',           'Zona de mancuernas',  'AVAILABLE'),
 ('Rack 01',         'Rack de sentadilla',      'Barra libre',          'Zona de fuerza',      'AVAILABLE'),
 ('Rack 02',         'Rack de sentadilla',      'Barra libre',          'Zona de fuerza',      'AVAILABLE'),
 ('Plataforma 01',   'Plataforma de peso muerto','Barra libre',         'Zona de fuerza',      'AVAILABLE'),
 ('Estación 04',     'Polea doble',             'Polea doble',          'Zona de poleas',      'AVAILABLE'),
 ('Estación 05',     'Polea alta / jalón',      'Polea',                'Zona de poleas',      'AVAILABLE'),
 ('Estación 06',     'Remo en polea baja',      'Polea',                'Zona de poleas',      'AVAILABLE'),
 ('Máquina 01',      'Prensa de piernas 45°',   'Máquina guiada',       'Zona de pierna',      'AVAILABLE'),
 ('Máquina 02',      'Extensión de cuádriceps', 'Máquina guiada',       'Zona de pierna',      'AVAILABLE'),
 ('Máquina 03',      'Curl femoral tumbado',    'Máquina guiada',       'Zona de pierna',      'AVAILABLE'),
 ('Máquina 04',      'Elevación de gemelos',    'Máquina guiada',       'Zona de pierna',      'AVAILABLE'),
 ('Máquina 05',      'Hip thrust',              'Máquina guiada',       'Zona de pierna',      'AVAILABLE'),
 ('Máquina 06',      'Press de hombro',         'Máquina convergente',  'Zona de fuerza',      'AVAILABLE'),
 ('Máquina 07',      'Press convergente',       'Máquina convergente',  'Pecho · Zona de fuerza','MAINTENANCE'),
 ('Máquina 08',      'Remo convergente',        'Máquina convergente',  'Zona de fuerza',      'AVAILABLE'),
 ('Máquina 09',      'Contractor de pecho',     'Máquina guiada',       'Zona de fuerza',      'AVAILABLE'),
 ('Multipower 01',   'Máquina Smith',           'Máquina guiada',       'Zona de fuerza',      'AVAILABLE'),
 ('Dominadas 01',    'Barra de dominadas',      'Peso corporal',        'Zona funcional',      'AVAILABLE'),
 ('Paralelas 01',    'Paralelas',               'Peso corporal',        'Zona funcional',      'AVAILABLE'),
 ('Mancuernas',      'Rack de mancuernas 2–50 kg','Peso libre',         'Zona de mancuernas',  'AVAILABLE'),
 ('Cinta 01',        'Cinta de correr',         'Cardio',               'Zona cardio',         'AVAILABLE'),
 ('Remo 01',         'Remoergómetro',           'Cardio',               'Zona cardio',         'AVAILABLE');

INSERT INTO maintenance_records (equipment_id, kind, target_status, description, responsible,
                                 started_at, expected_return_at, estimated_cost, paid)
SELECT id, 'CORRECTIVE', 'MAINTENANCE',
       'Cable de tracción desgastado. Equipo bloqueado hasta sustituir el cable y revisar la tensión.',
       'Javier López · Servicio técnico', now() - interval '2 hours', now() + interval '1 day', 120.00, FALSE
FROM equipment WHERE code = 'Máquina 07';

-- Ejercicios -------------------------------------------------------------
INSERT INTO exercises (name, muscle_group, mechanic, equipment_type, equipment_id, lift_key) VALUES
 -- Pecho
 ('Press de banca',            'CHEST',     'COMPOUND',  'Barra libre',          (SELECT id FROM equipment WHERE code='Banco 02'), 'BENCH'),
 ('Press en máquina',          'CHEST',     'GUIDED',    'Máquina convergente',  (SELECT id FROM equipment WHERE code='Máquina 07'), NULL),
 ('Aperturas en polea',        'CHEST',     'ISOLATION', 'Polea doble',          (SELECT id FROM equipment WHERE code='Estación 04'), NULL),
 ('Press con mancuernas',      'CHEST',     'COMPOUND',  'Peso libre',           (SELECT id FROM equipment WHERE code='Banco 03'), NULL),
 ('Press inclinado con barra', 'CHEST',     'COMPOUND',  'Barra libre',          (SELECT id FROM equipment WHERE code='Banco 01'), NULL),
 ('Contractor de pecho',       'CHEST',     'ISOLATION', 'Máquina guiada',       (SELECT id FROM equipment WHERE code='Máquina 09'), NULL),
 ('Fondos en paralelas',       'CHEST',     'COMPOUND',  'Peso corporal',        (SELECT id FROM equipment WHERE code='Paralelas 01'), NULL),
 -- Espalda
 ('Peso muerto',               'BACK',      'COMPOUND',  'Barra libre',          (SELECT id FROM equipment WHERE code='Plataforma 01'), 'DEADLIFT'),
 ('Dominadas',                 'BACK',      'COMPOUND',  'Peso corporal',        (SELECT id FROM equipment WHERE code='Dominadas 01'), NULL),
 ('Jalón al pecho',            'BACK',      'COMPOUND',  'Polea',                (SELECT id FROM equipment WHERE code='Estación 05'), NULL),
 ('Remo con barra',            'BACK',      'COMPOUND',  'Barra libre',          NULL, NULL),
 ('Remo con mancuerna',        'BACK',      'COMPOUND',  'Peso libre',           (SELECT id FROM equipment WHERE code='Mancuernas'), NULL),
 ('Remo en polea baja',        'BACK',      'COMPOUND',  'Polea',                (SELECT id FROM equipment WHERE code='Estación 06'), NULL),
 ('Remo convergente',          'BACK',      'GUIDED',    'Máquina convergente',  (SELECT id FROM equipment WHERE code='Máquina 08'), NULL),
 -- Hombros
 ('Press militar',             'SHOULDERS', 'COMPOUND',  'Barra libre',          NULL, NULL),
 ('Press de hombro en máquina','SHOULDERS', 'GUIDED',    'Máquina convergente',  (SELECT id FROM equipment WHERE code='Máquina 06'), NULL),
 ('Elevaciones laterales',     'SHOULDERS', 'ISOLATION', 'Peso libre',           (SELECT id FROM equipment WHERE code='Mancuernas'), NULL),
 ('Face pull',                 'SHOULDERS', 'ISOLATION', 'Polea',                (SELECT id FROM equipment WHERE code='Estación 04'), NULL),
 -- Brazos
 ('Curl con barra',            'ARMS',      'ISOLATION', 'Barra libre',          NULL, NULL),
 ('Curl martillo',             'ARMS',      'ISOLATION', 'Peso libre',           (SELECT id FROM equipment WHERE code='Mancuernas'), NULL),
 ('Extensión de tríceps en polea','ARMS',   'ISOLATION', 'Polea',                (SELECT id FROM equipment WHERE code='Estación 05'), NULL),
 ('Press francés',             'ARMS',      'ISOLATION', 'Barra libre',          (SELECT id FROM equipment WHERE code='Banco 01'), NULL),
 -- Core
 ('Plancha',                   'CORE',      'ISOLATION', 'Peso corporal',        NULL, NULL),
 ('Rueda abdominal',           'CORE',      'ISOLATION', 'Peso libre',           NULL, NULL),
 ('Crunch en polea',           'CORE',      'ISOLATION', 'Polea',                (SELECT id FROM equipment WHERE code='Estación 05'), NULL),
 -- Piernas
 ('Sentadilla con barra',      'LEGS',      'COMPOUND',  'Barra libre',          (SELECT id FROM equipment WHERE code='Rack 01'), 'SQUAT'),
 ('Peso muerto rumano',        'LEGS',      'COMPOUND',  'Barra libre',          (SELECT id FROM equipment WHERE code='Plataforma 01'), NULL),
 ('Prensa de piernas',         'LEGS',      'GUIDED',    'Máquina guiada',       (SELECT id FROM equipment WHERE code='Máquina 01'), NULL),
 ('Extensión de cuádriceps',   'LEGS',      'ISOLATION', 'Máquina guiada',       (SELECT id FROM equipment WHERE code='Máquina 02'), NULL),
 ('Curl femoral',              'LEGS',      'ISOLATION', 'Máquina guiada',       (SELECT id FROM equipment WHERE code='Máquina 03'), NULL),
 ('Zancadas con mancuernas',   'LEGS',      'COMPOUND',  'Peso libre',           (SELECT id FROM equipment WHERE code='Mancuernas'), NULL),
 ('Sentadilla en multipower',  'LEGS',      'GUIDED',    'Máquina guiada',       (SELECT id FROM equipment WHERE code='Multipower 01'), NULL),
 -- Glúteos
 ('Hip thrust',                'GLUTES',    'COMPOUND',  'Máquina guiada',       (SELECT id FROM equipment WHERE code='Máquina 05'), NULL),
 ('Patada de glúteo en polea', 'GLUTES',    'ISOLATION', 'Polea',                (SELECT id FROM equipment WHERE code='Estación 04'), NULL),
 -- Gemelos
 ('Elevación de gemelos',      'CALVES',    'ISOLATION', 'Máquina guiada',       (SELECT id FROM equipment WHERE code='Máquina 04'), NULL),
 ('Gemelo en prensa',          'CALVES',    'ISOLATION', 'Máquina guiada',       (SELECT id FROM equipment WHERE code='Máquina 01'), NULL);

-- Alternativas sugeridas cuando una máquina no está disponible
UPDATE exercises SET alternative_id = (SELECT id FROM exercises WHERE name = 'Press con mancuernas')
 WHERE name = 'Press en máquina';
UPDATE exercises SET alternative_id = (SELECT id FROM exercises WHERE name = 'Elevaciones laterales')
 WHERE name = 'Press de hombro en máquina';
UPDATE exercises SET alternative_id = (SELECT id FROM exercises WHERE name = 'Remo con mancuerna')
 WHERE name = 'Remo convergente';
UPDATE exercises SET alternative_id = (SELECT id FROM exercises WHERE name = 'Sentadilla con barra')
 WHERE name IN ('Prensa de piernas', 'Sentadilla en multipower');
UPDATE exercises SET alternative_id = (SELECT id FROM exercises WHERE name = 'Aperturas en polea')
 WHERE name = 'Contractor de pecho';
