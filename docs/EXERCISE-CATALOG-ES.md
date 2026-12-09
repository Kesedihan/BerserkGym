# Catálogo consolidado de ejercicios

El catálogo activo contiene **119 ejercicios**: 118 movimientos de la lista consolidada y la sentadilla péndulo en máquina, agregada como ejercicio propio porque no existe en la fuente fijada. Cada ejercicio tiene nombre en español, músculos principales, imágenes, descripción e instrucciones. Las descripciones y los pasos se sincronizan en cada arranque del backend, incluidos los registros que ya existan en la base de datos. Los ejercicios fuente que ya no están seleccionados se desactivan para preservar rutinas e historiales.

Los metadatos e imágenes de los 118 ejercicios de origen están fijados a la revisión `f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5` de `yuhonas/free-exercise-db`. Todos sus IDs existen en esa revisión salvo `Bent_Over_Dumbbell_Rear_Delt_Raise`; para ese movimiento se usa el equivalente disponible `Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench`, manteniendo el nombre en español solicitado. La sentadilla péndulo usa el ID local `Pendulum_Squat_BerserkGym` y esquemas propios. El grupo muscular se deriva del músculo principal del dataset o se define para el ejercicio propio.

## Resumen

| Grupo | Ejercicios |
|---|---:|
| 1. Pecho (Chest) | 16 |
| 2. Espalda (Back) | 17 |
| 3. Piernas y Glúteos (Legs & Glutes) | 30 |
| 4. Hombros y Trapecio (Shoulders & Traps) | 18 |
| 5. Bíceps (Biceps) | 12 |
| 6. Tríceps (Triceps) | 9 |
| 7. Abdomen y Core (Abdominals) | 12 |
| 8. Cardio de Gimnasio (Cardio) | 5 |

## Ejercicios

### 1. Pecho (Chest) (16)

| # | Nombre en español | Nombre de origen | ID de origen | Músculo principal |
|---:|---|---|---|---|
| 1 | Press de banca plano con barra | Barbell Bench Press - Medium Grip | `Barbell_Bench_Press_-_Medium_Grip` | pecho |
| 2 | Press de banca inclinado con barra | Barbell Incline Bench Press - Medium Grip | `Barbell_Incline_Bench_Press_-_Medium_Grip` | pecho |
| 3 | Press de banca declinado con barra | Decline Barbell Bench Press | `Decline_Barbell_Bench_Press` | pecho |
| 4 | Press plano con mancuernas | Dumbbell Bench Press | `Dumbbell_Bench_Press` | pecho |
| 5 | Press inclinado con mancuernas | Incline Dumbbell Press | `Incline_Dumbbell_Press` | pecho |
| 6 | Press declinado con mancuernas | Decline Dumbbell Bench Press | `Decline_Dumbbell_Bench_Press` | pecho |
| 7 | Aperturas planas con mancuernas | Dumbbell Flyes | `Dumbbell_Flyes` | pecho |
| 8 | Aperturas inclinadas con mancuernas | Incline Dumbbell Flyes | `Incline_Dumbbell_Flyes` | pecho |
| 9 | Aperturas declinadas con mancuernas | Decline Dumbbell Flyes | `Decline_Dumbbell_Flyes` | pecho |
| 10 | Press plano en máquina Smith | Smith Machine Bench Press | `Smith_Machine_Bench_Press` | pecho |
| 11 | Press inclinado en máquina Smith | Smith Machine Incline Bench Press | `Smith_Machine_Incline_Bench_Press` | pecho |
| 12 | Press de pecho en máquina | Machine Bench Press | `Machine_Bench_Press` | pecho |
| 13 | Peck Deck / Máquina contractora | Butterfly | `Butterfly` | pecho |
| 14 | Cruce de poleas | Cable Crossover | `Cable_Crossover` | pecho |
| 15 | Fondos en paralelas para pecho | Dips - Chest Version | `Dips_-_Chest_Version` | pecho |
| 16 | Flexiones de pecho | Pushups | `Pushups` | pecho |

### 2. Espalda (Back) (17)

| # | Nombre en español | Nombre de origen | ID de origen | Músculo principal |
|---:|---|---|---|---|
| 17 | Jalón al pecho agarre ancho | Wide-Grip Lat Pulldown | `Wide-Grip_Lat_Pulldown` | dorsales |
| 18 | Jalón al pecho agarre cerrado | Close-Grip Front Lat Pulldown | `Close-Grip_Front_Lat_Pulldown` | dorsales |
| 19 | Jalón al pecho agarre supino | Underhand Cable Pulldowns | `Underhand_Cable_Pulldowns` | dorsales |
| 20 | Jalón al pecho con agarre triángulo (V-Bar) | V-Bar Pulldown | `V-Bar_Pulldown` | dorsales |
| 21 | Remo sentado en polea baja | Seated Cable Rows | `Seated_Cable_Rows` | espalda media |
| 22 | Pull-over en polea con brazos rectos | Straight-Arm Pulldown | `Straight-Arm_Pulldown` | dorsales |
| 23 | Pull-over en polea con cuerda | Rope Straight-Arm Pulldown | `Rope_Straight-Arm_Pulldown` | dorsales |
| 24 | Remo inclinado con barra | Bent Over Barbell Row | `Bent_Over_Barbell_Row` | espalda media |
| 25 | Remo en barra T con agarre | T-Bar Row with Handle | `T-Bar_Row_with_Handle` | espalda media |
| 26 | Remo en máquina T apoyado | Lying T-Bar Row | `Lying_T-Bar_Row` | espalda media |
| 27 | Remo unilateral en máquina de palanca | Leverage Iso Row | `Leverage_Iso_Row` | dorsales |
| 28 | Remo unilateral con mancuerna | One-Arm Dumbbell Row | `One-Arm_Dumbbell_Row` | espalda media |
| 29 | Remo inclinado con dos mancuernas | Bent Over Two-Dumbbell Row | `Bent_Over_Two-Dumbbell_Row` | espalda media |
| 30 | Dominadas (agarre prono) | Pullups | `Pullups` | dorsales |
| 31 | Dominadas supinas (Chin-ups) | Chin-Up | `Chin-Up` | dorsales |
| 32 | Remo invertido (Australian Pull-up) | Inverted Row | `Inverted_Row` | espalda media |
| 33 | Hiperextensiones lumbares | Hyperextensions (Back Extensions) | `Hyperextensions_Back_Extensions` | zona lumbar |

### 3. Piernas y Glúteos (Legs & Glutes) (30)

| # | Nombre en español | Nombre de origen | ID de origen | Músculo principal |
|---:|---|---|---|---|
| 34 | Sentadilla trasera con barra | Barbell Squat | `Barbell_Squat` | cuádriceps |
| 35 | Sentadilla frontal con barra | Front Barbell Squat | `Front_Barbell_Squat` | cuádriceps |
| 36 | Sentadilla en máquina Smith | Smith Machine Squat | `Smith_Machine_Squat` | cuádriceps |
| 37 | Sentadilla Hack en máquina | Hack Squat | `Hack_Squat` | cuádriceps |
| 38 | Sentadilla Goblet con mancuerna | Goblet Squat | `Goblet_Squat` | cuádriceps |
| 39 | Sentadilla con mancuernas | Dumbbell Squat | `Dumbbell_Squat` | cuádriceps |
| 40 | Prensa de piernas inclinada | Leg Press | `Leg_Press` | cuádriceps |
| 41 | Prensa de piernas pies juntos | Narrow Stance Leg Press | `Narrow_Stance_Leg_Press` | cuádriceps |
| 42 | Extensión de cuádriceps en máquina | Leg Extensions | `Leg_Extensions` | cuádriceps |
| 43 | Extensión de cuádriceps unilateral | Single-Leg Leg Extension | `Single-Leg_Leg_Extension` | cuádriceps |
| 44 | Curl femoral acostado | Lying Leg Curls | `Lying_Leg_Curls` | isquiotibiales |
| 45 | Curl femoral sentado | Seated Leg Curl | `Seated_Leg_Curl` | isquiotibiales |
| 46 | Curl femoral de pie | Standing Leg Curl | `Standing_Leg_Curl` | isquiotibiales |
| 47 | Peso muerto convencional con barra | Barbell Deadlift | `Barbell_Deadlift` | zona lumbar |
| 48 | Peso muerto sumo con barra | Sumo Deadlift | `Sumo_Deadlift` | isquiotibiales |
| 49 | Peso muerto rumano con barra | Romanian Deadlift | `Romanian_Deadlift` | isquiotibiales |
| 50 | Peso muerto piernas rígidas con barra | Stiff-Legged Barbell Deadlift | `Stiff-Legged_Barbell_Deadlift` | isquiotibiales |
| 51 | Peso muerto piernas rígidas con mancuernas | Stiff-Legged Dumbbell Deadlift | `Stiff-Legged_Dumbbell_Deadlift` | isquiotibiales |
| 52 | Buenos días con barra | Good Morning | `Good_Morning` | isquiotibiales |
| 53 | Zancadas / Tijeras con barra | Barbell Lunge | `Barbell_Lunge` | cuádriceps |
| 54 | Zancadas / Tijeras con mancuernas | Dumbbell Lunges | `Dumbbell_Lunges` | cuádriceps |
| 55 | Sentadilla búlgara (Split Squat) | Split Squats | `Split_Squats` | isquiotibiales |
| 56 | Subidas al cajón con mancuernas | Dumbbell Step Ups | `Dumbbell_Step_Ups` | cuádriceps |
| 57 | Hip Thrust / Empuje de cadera con barra | Barbell Hip Thrust | `Barbell_Hip_Thrust` | glúteos |
| 58 | Abducción de cadera en máquina | Thigh Abductor | `Thigh_Abductor` | abductores |
| 59 | Aducción de cadera en máquina | Thigh Adductor | `Thigh_Adductor` | aductores |
| 60 | Elevación de talones de pie | Standing Calf Raises | `Standing_Calf_Raises` | gemelos |
| 61 | Elevación de talones sentado | Seated Calf Raise | `Seated_Calf_Raise` | gemelos |
| 62 | Elevación de talones en prensa | Calf Press On The Leg Press Machine | `Calf_Press_On_The_Leg_Press_Machine` | gemelos |
| 119 | Sentadilla péndulo en máquina | Pendulum Squat | `Pendulum_Squat_BerserkGym` | cuádriceps |

### 4. Hombros y Trapecio (Shoulders & Traps) (18)

| # | Nombre en español | Nombre de origen | ID de origen | Músculo principal |
|---:|---|---|---|---|
| 63 | Press militar de pie con barra | Standing Military Press | `Standing_Military_Press` | hombros |
| 64 | Press militar sentado con barra | Seated Barbell Military Press | `Seated_Barbell_Military_Press` | hombros |
| 65 | Press de hombros en máquina Smith | Smith Machine Overhead Shoulder Press | `Smith_Machine_Overhead_Shoulder_Press` | hombros |
| 66 | Press de hombros en máquina | Machine Shoulder (Military) Press | `Machine_Shoulder_Military_Press` | hombros |
| 67 | Press de hombros sentado con mancuernas | Seated Dumbbell Press | `Seated_Dumbbell_Press` | hombros |
| 68 | Press Arnold con mancuernas | Arnold Dumbbell Press | `Arnold_Dumbbell_Press` | hombros |
| 69 | Elevaciones laterales de pie con mancuernas | Side Lateral Raise | `Side_Lateral_Raise` | hombros |
| 70 | Elevaciones laterales sentado con mancuernas | Seated Side Lateral Raise | `Seated_Side_Lateral_Raise` | hombros |
| 71 | Elevaciones laterales a una mano en polea | Cable Seated Lateral Raise | `Cable_Seated_Lateral_Raise` | hombros |
| 72 | Elevaciones frontales con mancuernas | Front Dumbbell Raise | `Front_Dumbbell_Raise` | hombros |
| 73 | Remo al mentón con barra | Upright Barbell Row | `Upright_Barbell_Row` | hombros |
| 74 | Remo al mentón en polea baja | Upright Cable Row | `Upright_Cable_Row` | trapecio |
| 75 | Pájaros inclinados con mancuernas | Bent Over Dumbbell Rear Delt Raise | `Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench` | hombros |
| 76 | Deltoides posterior en máquina (Reverse Fly) | Reverse Machine Flyes | `Reverse_Machine_Flyes` | hombros |
| 77 | Face Pull en polea alta | Face Pull | `Face_Pull` | hombros |
| 78 | Encogimientos de trapecio con barra | Barbell Shrug | `Barbell_Shrug` | trapecio |
| 79 | Encogimientos de trapecio con mancuernas | Dumbbell Shrug | `Dumbbell_Shrug` | trapecio |
| 80 | Encogimientos de trapecio en polea | Cable Shrugs | `Cable_Shrugs` | trapecio |

### 5. Bíceps (Biceps) (12)

| # | Nombre en español | Nombre de origen | ID de origen | Músculo principal |
|---:|---|---|---|---|
| 81 | Curl de bíceps con barra recta | Barbell Curl | `Barbell_Curl` | bíceps |
| 82 | Curl de bíceps con barra Z | EZ-Bar Curl | `EZ-Bar_Curl` | bíceps |
| 83 | Curl alterno de pie con mancuernas | Dumbbell Alternate Bicep Curl | `Dumbbell_Alternate_Bicep_Curl` | bíceps |
| 84 | Curl sentado con mancuernas | Seated Dumbbell Curl | `Seated_Dumbbell_Curl` | bíceps |
| 85 | Curl martillo con mancuernas | Hammer Curls | `Hammer_Curls` | bíceps |
| 86 | Curl martillo en polea con cuerda | Cable Hammer Curls - Rope Attachment | `Cable_Hammer_Curls_-_Rope_Attachment` | bíceps |
| 87 | Curl en banco predicador (Scott) | Preacher Curl | `Preacher_Curl` | bíceps |
| 88 | Curl predicador en máquina | Machine Preacher Curls | `Machine_Preacher_Curls` | bíceps |
| 89 | Curl de bíceps en máquina | Machine Bicep Curl | `Machine_Bicep_Curl` | bíceps |
| 90 | Curl de bíceps en banco inclinado | Incline Dumbbell Curl | `Incline_Dumbbell_Curl` | bíceps |
| 91 | Curl concentrado con mancuerna | Concentration Curls | `Concentration_Curls` | bíceps |
| 92 | Curl de bíceps en polea baja | Standing Biceps Cable Curl | `Standing_Biceps_Cable_Curl` | bíceps |

### 6. Tríceps (Triceps) (9)

| # | Nombre en español | Nombre de origen | ID de origen | Músculo principal |
|---:|---|---|---|---|
| 93 | Extensión de tríceps en polea con cuerda | Triceps Pushdown - Rope Attachment | `Triceps_Pushdown_-_Rope_Attachment` | tríceps |
| 94 | Extensión de tríceps en polea con barra V/recta | Triceps Pushdown - V-Bar Attachment | `Triceps_Pushdown_-_V-Bar_Attachment` | tríceps |
| 95 | Press francés acostado con barra Z | EZ-Bar Skullcrusher | `EZ-Bar_Skullcrusher` | tríceps |
| 96 | Copa / Extensión tras nuca con mancuerna | Standing Dumbbell Triceps Extension | `Standing_Dumbbell_Triceps_Extension` | tríceps |
| 97 | Extensión tras nuca en polea con cuerda | Cable Rope Overhead Triceps Extension | `Cable_Rope_Overhead_Triceps_Extension` | tríceps |
| 98 | Patada de tríceps con mancuerna | Tricep Dumbbell Kickback | `Tricep_Dumbbell_Kickback` | tríceps |
| 99 | Press de banca con agarre cerrado | Close-Grip Barbell Bench Press | `Close-Grip_Barbell_Bench_Press` | tríceps |
| 100 | Extensión de tríceps en máquina | Machine Triceps Extension | `Machine_Triceps_Extension` | tríceps |
| 101 | Fondos de tríceps en máquina o bancos | Dip Machine | `Dip_Machine` | tríceps |

### 7. Abdomen y Core (Abdominals) (12)

| # | Nombre en español | Nombre de origen | ID de origen | Músculo principal |
|---:|---|---|---|---|
| 102 | Crunch abdominal en colchoneta | Crunches | `Crunches` | abdominales |
| 103 | Crunch abdominal en banco declinado | Decline Crunch | `Decline_Crunch` | abdominales |
| 104 | Crunch en polea alta (de rodillas) | Cable Crunch | `Cable_Crunch` | abdominales |
| 105 | Crunch en polea alta con cuerda | Rope Crunch | `Rope_Crunch` | abdominales |
| 106 | Crunch en máquina abdominal | Ab Crunch Machine | `Ab_Crunch_Machine` | abdominales |
| 107 | Elevación de piernas colgado | Hanging Leg Raise | `Hanging_Leg_Raise` | abdominales |
| 108 | Elevación de rodillas en silla romana | Knee/Hip Raise On Parallel Bars | `Knee_Hip_Raise_On_Parallel_Bars` | abdominales |
| 109 | Elevación de piernas acostado en banco | Flat Bench Lying Leg Raise | `Flat_Bench_Lying_Leg_Raise` | abdominales |
| 110 | Abdominales bicicleta | Air Bike | `Air_Bike` | abdominales |
| 111 | Giros rusos (Russian Twist) | Russian Twist | `Russian_Twist` | abdominales |
| 112 | Plancha abdominal isométrica | Plank | `Plank` | abdominales |
| 113 | Rueda abdominal | Ab Roller | `Ab_Roller` | abdominales |

### 8. Cardio de Gimnasio (Cardio) (5)

| # | Nombre en español | Nombre de origen | ID de origen | Músculo principal |
|---:|---|---|---|---|
| 114 | Caminadora / Cinta de correr | Running, Treadmill | `Running_Treadmill` | cuádriceps |
| 115 | Bicicleta estática vertical | Bicycling, Stationary | `Bicycling_Stationary` | cuádriceps |
| 116 | Máquina elíptica | Elliptical Trainer | `Elliptical_Trainer` | cuádriceps |
| 117 | Máquina de remo (Remoergómetro) | Rowing, Stationary | `Rowing_Stationary` | cuádriceps |
| 118 | Escaladora sin fin (Stairmaster) | Stairmaster | `Stairmaster` | cuádriceps |

Consulta [EXERCISE-DATA-LICENSE.md](../backend/src/main/resources/data/EXERCISE-DATA-LICENSE.md) para el origen y la licencia. La lista completa de los ejercicios de la revision que quedaron fuera esta en [EJERCICIOS-FUERA-DE-SELECCION.md](EJERCICIOS-FUERA-DE-SELECCION.md).
