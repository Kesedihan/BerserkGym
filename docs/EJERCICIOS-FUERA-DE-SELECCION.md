# Ejercicios fuera de la seleccion principal

La revision fijada de `yuhonas/free-exercise-db` contiene **876 ejercicios**. El catalogo de BerserkGym selecciona **118** de esa fuente y agrega la sentadilla péndulo como ejercicio propio; este documento enumera los **758 restantes** que no se importan como parte de esa seleccion.

> "Fuera de seleccion" no significa que el ejercicio sea malo, inutil o que no tenga imagenes. Esta lista conserva los demas movimientos del dataset como referencia; tres ejercicios de la revision no tienen rutas de imagen registradas.

La lista se genera comparando los IDs del dataset con `backend/src/main/resources/data/exercise-catalog.ndjson`. Esta agrupada por categoria de origen; los nombres, musculos y equipo se conservan en ingles para reflejar los datos originales. No incluye ejercicios personalizados ni otras filas preexistentes de una base de datos local.

Fuente: [`yuhonas/free-exercise-db`](https://github.com/yuhonas/free-exercise-db), revision `f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5`. Licencia y atribucion: [EXERCISE-DATA-LICENSE.md](../backend/src/main/resources/data/EXERCISE-DATA-LICENSE.md).

## Resumen por categoria

| Categoria de origen | Cantidad |
|---|---:|
| cardio | 9 |
| olympic weightlifting | 35 |
| plyometrics | 61 |
| powerlifting | 35 |
| strength | 475 |
| stretching | 122 |
| strongman | 21 |

## cardio (9)

| Ejercicio | ID de origen | Musculos principales | Equipo |
|---|---|---|---|
| Bicycling | `Bicycling` | quadriceps | other |
| Jogging, Treadmill | `Jogging_Treadmill` | quadriceps | machine |
| Prowler Sprint | `Prowler_Sprint` | hamstrings | other |
| Recumbent Bike | `Recumbent_Bike` | quadriceps | machine |
| Rope Jumping | `Rope_Jumping` | quadriceps | other |
| Skating | `Skating` | quadriceps | other |
| Step Mill | `Step_Mill` | quadriceps | machine |
| Trail Running/Walking | `Trail_Running_Walking` | quadriceps | Not specified |
| Walking, Treadmill | `Walking_Treadmill` | quadriceps | machine |

## olympic weightlifting (35)

| Ejercicio | ID de origen | Musculos principales | Equipo |
|---|---|---|---|
| Clean | `Clean` | hamstrings | barbell |
| Clean and Jerk | `Clean_and_Jerk` | shoulders | barbell |
| Clean Deadlift | `Clean_Deadlift` | hamstrings | barbell |
| Clean from Blocks | `Clean_from_Blocks` | quadriceps | barbell |
| Clean Pull | `Clean_Pull` | quadriceps | barbell |
| Clean Shrug | `Clean_Shrug` | traps | barbell |
| Frankenstein Squat | `Frankenstein_Squat` | quadriceps | barbell |
| Hang Clean | `Hang_Clean` | quadriceps | barbell |
| Hang Clean - Below the Knees | `Hang_Clean_-_Below_the_Knees` | quadriceps | barbell |
| Hang Snatch | `Hang_Snatch` | hamstrings | barbell |
| Hang Snatch - Below Knees | `Hang_Snatch_-_Below_Knees` | hamstrings | barbell |
| Heaving Snatch Balance | `Heaving_Snatch_Balance` | quadriceps | barbell |
| Jerk Balance | `Jerk_Balance` | shoulders | barbell |
| Jerk Dip Squat | `Jerk_Dip_Squat` | quadriceps | barbell |
| Kneeling Jump Squat | `Kneeling_Jump_Squat` | glutes | barbell |
| Muscle Snatch | `Muscle_Snatch` | hamstrings | barbell |
| Olympic Squat | `Olympic_Squat` | quadriceps | barbell |
| Overhead Squat | `Overhead_Squat` | quadriceps | barbell |
| Power Clean from Blocks | `Power_Clean_from_Blocks` | hamstrings | barbell |
| Power Jerk | `Power_Jerk` | quadriceps | barbell |
| Power Snatch | `Power_Snatch` | hamstrings | barbell |
| Power Snatch from Blocks | `Power_Snatch_from_Blocks` | quadriceps | barbell |
| Push Press | `Push_Press` | shoulders | barbell |
| Push Press - Behind the Neck | `Push_Press_-_Behind_the_Neck` | shoulders | barbell |
| Rack Delivery | `Rack_Delivery` | shoulders | barbell |
| Romanian Deadlift from Deficit | `Romanian_Deadlift_from_Deficit` | hamstrings | barbell |
| Snatch | `Snatch` | quadriceps | barbell |
| Snatch Balance | `Snatch_Balance` | quadriceps | barbell |
| Snatch Deadlift | `Snatch_Deadlift` | hamstrings | barbell |
| Snatch from Blocks | `Snatch_from_Blocks` | quadriceps | barbell |
| Snatch Shrug | `Snatch_Shrug` | traps | barbell |
| Split Clean | `Split_Clean` | quadriceps | barbell |
| Split Jerk | `Split_Jerk` | quadriceps | barbell |
| Split Snatch | `Split_Snatch` | hamstrings | barbell |
| Wide Stance Stiff Legs | `Wide_Stance_Stiff_Legs` | hamstrings | barbell |

## plyometrics (61)

| Ejercicio | ID de origen | Musculos principales | Equipo |
|---|---|---|---|
| Alternate Leg Diagonal Bound | `Alternate_Leg_Diagonal_Bound` | quadriceps | Not specified |
| Backward Medicine Ball Throw | `Backward_Medicine_Ball_Throw` | shoulders | medicine ball |
| Bench Jump | `Bench_Jump` | quadriceps | body only |
| Bench Sprint | `Bench_Sprint` | quadriceps | other |
| Box Jump (Multiple Response) | `Box_Jump_Multiple_Response` | hamstrings | other |
| Box Skip | `Box_Skip` | hamstrings | other |
| Carioca Quick Step | `Carioca_Quick_Step` | adductors | Not specified |
| Catch and Overhead Throw | `Catch_and_Overhead_Throw` | lats | medicine ball |
| Chest Push (multiple response) | `Chest_Push_multiple_response` | chest | medicine ball |
| Chest Push (single response) | `Chest_Push_single_response` | chest | medicine ball |
| Chest Push from 3 point stance | `Chest_Push_from_3_point_stance` | chest | medicine ball |
| Chest Push with Run Release | `Chest_Push_with_Run_Release` | chest | medicine ball |
| Depth Jump Leap | `Depth_Jump_Leap` | quadriceps | other |
| Double Leg Butt Kick | `Double_Leg_Butt_Kick` | quadriceps | body only |
| Drop Push | `Drop_Push` | chest | other |
| Dumbbell Seated Box Jump | `Dumbbell_Seated_Box_Jump` | quadriceps | dumbbell |
| Fast Skipping | `Fast_Skipping` | quadriceps | body only |
| Front Box Jump | `Front_Box_Jump` | hamstrings | other |
| Front Cone Hops (or hurdle hops) | `Front_Cone_Hops_or_hurdle_hops` | quadriceps | other |
| Heavy Bag Thrust | `Heavy_Bag_Thrust` | chest | other |
| Hurdle Hops | `Hurdle_Hops` | hamstrings | other |
| Incline Push-Up Depth Jump | `Incline_Push-Up_Depth_Jump` | chest | other |
| Isometric Chest Squeezes | `Isometric_Chest_Squeezes` | chest | body only |
| Knee Tuck Jump | `Knee_Tuck_Jump` | hamstrings | body only |
| Kneeling Arm Drill | `Kneeling_Arm_Drill` | shoulders | Not specified |
| Lateral Bound | `Lateral_Bound` | adductors | body only |
| Lateral Box Jump | `Lateral_Box_Jump` | adductors | other |
| Lateral Cone Hops | `Lateral_Cone_Hops` | adductors | other |
| Linear 3-Part Start Technique | `Linear_3-Part_Start_Technique` | hamstrings | Not specified |
| Linear Acceleration Wall Drill | `Linear_Acceleration_Wall_Drill` | hamstrings | Not specified |
| Linear Depth Jump | `Linear_Depth_Jump` | quadriceps | other |
| Medicine Ball Chest Pass | `Medicine_Ball_Chest_Pass` | chest | medicine ball |
| Medicine Ball Full Twist | `Medicine_Ball_Full_Twist` | abdominals | medicine ball |
| Medicine Ball Scoop Throw | `Medicine_Ball_Scoop_Throw` | shoulders | medicine ball |
| Mountain Climbers | `Mountain_Climbers` | quadriceps | Not specified |
| Moving Claw Series | `Moving_Claw_Series` | hamstrings | Not specified |
| Overhead Slam | `Overhead_Slam` | lats | medicine ball |
| Plyo Push-up | `Plyo_Push-up` | chest | body only |
| Quick Leap | `Quick_Leap` | quadriceps | other |
| Return Push from Stance | `Return_Push_from_Stance` | shoulders | medicine ball |
| Rocket Jump | `Rocket_Jump` | quadriceps | body only |
| Scissors Jump | `Scissors_Jump` | quadriceps | body only |
| Side Hop-Sprint | `Side_Hop-Sprint` | quadriceps | other |
| Side Standing Long Jump | `Side_Standing_Long_Jump` | quadriceps | Not specified |
| Side to Side Box Shuffle | `Side_to_Side_Box_Shuffle` | quadriceps | other |
| Single Leg Butt Kick | `Single_Leg_Butt_Kick` | quadriceps | body only |
| Single Leg Push-off | `Single_Leg_Push-off` | quadriceps | other |
| Single-Cone Sprint Drill | `Single-Cone_Sprint_Drill` | quadriceps | other |
| Single-Leg Hop Progression | `Single-Leg_Hop_Progression` | quadriceps | other |
| Single-Leg Lateral Hop | `Single-Leg_Lateral_Hop` | quadriceps | other |
| Single-Leg Stride Jump | `Single-Leg_Stride_Jump` | quadriceps | other |
| Sledgehammer Swings | `Sledgehammer_Swings` | abdominals | other |
| Split Jump | `Split_Jump` | quadriceps | body only |
| Standing Long Jump | `Standing_Long_Jump` | quadriceps | body only |
| Standing Two-Arm Overhead Throw | `Standing_Two-Arm_Overhead_Throw` | shoulders | medicine ball |
| Star Jump | `Star_Jump` | quadriceps | body only |
| Stride Jump Crossover | `Stride_Jump_Crossover` | quadriceps | other |
| Supine Chest Throw | `Supine_Chest_Throw` | triceps | medicine ball |
| Supine One-Arm Overhead Throw | `Supine_One-Arm_Overhead_Throw` | abdominals | medicine ball |
| Supine Two-Arm Overhead Throw | `Supine_Two-Arm_Overhead_Throw` | abdominals | medicine ball |
| Vertical Swing | `Vertical_Swing` | hamstrings | dumbbell |

## powerlifting (35)

| Ejercicio | ID de origen | Musculos principales | Equipo |
|---|---|---|---|
| Band Good Morning | `Band_Good_Morning` | hamstrings | bands |
| Band Good Morning (Pull Through) | `Band_Good_Morning_Pull_Through` | hamstrings | bands |
| Barbell Glute Bridge | `Barbell_Glute_Bridge` | glutes | barbell |
| Bench Press - Powerlifting | `Bench_Press_-_Powerlifting` | triceps | barbell |
| Bench Press with Chains | `Bench_Press_with_Chains` | triceps | barbell |
| Board Press | `Board_Press` | triceps | barbell |
| Box Squat | `Box_Squat` | quadriceps | barbell |
| Box Squat with Bands | `Box_Squat_with_Bands` | quadriceps | barbell |
| Chain Handle Extension | `Chain_Handle_Extension` | triceps | other |
| Chain Press | `Chain_Press` | chest | other |
| Deadlift with Bands | `Deadlift_with_Bands` | lower back | barbell |
| Deadlift with Chains | `Deadlift_with_Chains` | lower back | barbell |
| Deficit Deadlift | `Deficit_Deadlift` | lower back | barbell |
| Dumbbell Floor Press | `Dumbbell_Floor_Press` | triceps | dumbbell |
| Floor Press | `Floor_Press` | triceps | barbell |
| Floor Press with Chains | `Floor_Press_with_Chains` | triceps | barbell |
| Glute Ham Raise | `Glute_Ham_Raise` | hamstrings | machine |
| Good Morning off Pins | `Good_Morning_off_Pins` | hamstrings | barbell |
| Hanging Bar Good Morning | `Hanging_Bar_Good_Morning` | hamstrings | barbell |
| Hip Lift with Band | `Hip_Lift_with_Band` | glutes | bands |
| Kneeling Squat | `Kneeling_Squat` | glutes | barbell |
| Pin Presses | `Pin_Presses` | triceps | barbell |
| Rack Pull with Bands | `Rack_Pull_with_Bands` | lower back | barbell |
| Rack Pulls | `Rack_Pulls` | lower back | barbell |
| Reverse Band Bench Press | `Reverse_Band_Bench_Press` | triceps | barbell |
| Reverse Band Box Squat | `Reverse_Band_Box_Squat` | quadriceps | barbell |
| Reverse Band Deadlift | `Reverse_Band_Deadlift` | lower back | barbell |
| Reverse Band Power Squat | `Reverse_Band_Power_Squat` | quadriceps | barbell |
| Reverse Band Sumo Deadlift | `Reverse_Band_Sumo_Deadlift` | hamstrings | barbell |
| Seated Good Mornings | `Seated_Good_Mornings` | lower back | barbell |
| Speed Box Squat | `Speed_Box_Squat` | quadriceps | barbell |
| Squat with Bands | `Squat_with_Bands` | quadriceps | barbell |
| Squat with Chains | `Squat_with_Chains` | quadriceps | barbell |
| Sumo Deadlift with Bands | `Sumo_Deadlift_with_Bands` | hamstrings | barbell |
| Sumo Deadlift with Chains | `Sumo_Deadlift_with_Chains` | hamstrings | barbell |

## strength (475)

| Ejercicio | ID de origen | Musculos principales | Equipo |
|---|---|---|---|
| 3/4 Sit-Up | `3_4_Sit-Up` | abdominals | body only |
| Advanced Kettlebell Windmill | `Advanced_Kettlebell_Windmill` | abdominals | kettlebells |
| Alternate Hammer Curl | `Alternate_Hammer_Curl` | biceps | dumbbell |
| Alternate Heel Touchers | `Alternate_Heel_Touchers` | abdominals | body only |
| Alternate Incline Dumbbell Curl | `Alternate_Incline_Dumbbell_Curl` | biceps | dumbbell |
| Alternating Cable Shoulder Press | `Alternating_Cable_Shoulder_Press` | shoulders | cable |
| Alternating Deltoid Raise | `Alternating_Deltoid_Raise` | shoulders | dumbbell |
| Alternating Floor Press | `Alternating_Floor_Press` | chest | kettlebells |
| Alternating Hang Clean | `Alternating_Hang_Clean` | hamstrings | kettlebells |
| Alternating Kettlebell Press | `Alternating_Kettlebell_Press` | shoulders | kettlebells |
| Alternating Kettlebell Row | `Alternating_Kettlebell_Row` | middle back | kettlebells |
| Alternating Renegade Row | `Alternating_Renegade_Row` | middle back | kettlebells |
| Anti-Gravity Press | `Anti-Gravity_Press` | shoulders | barbell |
| Around The Worlds | `Around_The_Worlds` | chest | dumbbell |
| Back Flyes - With Bands | `Back_Flyes_-_With_Bands` | shoulders | bands |
| Balance Board | `Balance_Board` | calves | other |
| Ball Leg Curl | `Ball_Leg_Curl` | hamstrings | exercise ball |
| Band Assisted Pull-Up | `Band_Assisted_Pull-Up` | lats | other |
| Band Hip Adductions | `Band_Hip_Adductions` | adductors | bands |
| Band Pull Apart | `Band_Pull_Apart` | shoulders | bands |
| Band Skull Crusher | `Band_Skull_Crusher` | triceps | bands |
| Barbell Ab Rollout | `Barbell_Ab_Rollout` | abdominals | barbell |
| Barbell Ab Rollout - On Knees | `Barbell_Ab_Rollout_-_On_Knees` | abdominals | barbell |
| Barbell Curls Lying Against An Incline | `Barbell_Curls_Lying_Against_An_Incline` | biceps | barbell |
| Barbell Full Squat | `Barbell_Full_Squat` | quadriceps | barbell |
| Barbell Guillotine Bench Press | `Barbell_Guillotine_Bench_Press` | chest | barbell |
| Barbell Hack Squat | `Barbell_Hack_Squat` | quadriceps | barbell |
| Barbell Incline Shoulder Raise | `Barbell_Incline_Shoulder_Raise` | shoulders | barbell |
| Barbell Rear Delt Row | `Barbell_Rear_Delt_Row` | shoulders | barbell |
| Barbell Rollout from Bench | `Barbell_Rollout_from_Bench` | abdominals | barbell |
| Barbell Seated Calf Raise | `Barbell_Seated_Calf_Raise` | calves | barbell |
| Barbell Shoulder Press | `Barbell_Shoulder_Press` | shoulders | barbell |
| Barbell Shrug Behind The Back | `Barbell_Shrug_Behind_The_Back` | traps | barbell |
| Barbell Side Bend | `Barbell_Side_Bend` | abdominals | barbell |
| Barbell Side Split Squat | `Barbell_Side_Split_Squat` | quadriceps | barbell |
| Barbell Squat To A Bench | `Barbell_Squat_To_A_Bench` | quadriceps | barbell |
| Barbell Step Ups | `Barbell_Step_Ups` | quadriceps | barbell |
| Barbell Walking Lunge | `Barbell_Walking_Lunge` | quadriceps | barbell |
| Battling Ropes | `Battling_Ropes` | shoulders | other |
| Bench Dips | `Bench_Dips` | triceps | body only |
| Bench Press - With Bands | `Bench_Press_-_With_Bands` | chest | bands |
| Bent Over Low-Pulley Side Lateral | `Bent_Over_Low-Pulley_Side_Lateral` | shoulders | cable |
| Bent Over One-Arm Long Bar Row | `Bent_Over_One-Arm_Long_Bar_Row` | middle back | barbell |
| Bent Over Two-Arm Long Bar Row | `Bent_Over_Two-Arm_Long_Bar_Row` | middle back | barbell |
| Bent Over Two-Dumbbell Row With Palms In | `Bent_Over_Two-Dumbbell_Row_With_Palms_In` | middle back | dumbbell |
| Bent Press | `Bent_Press` | abdominals | kettlebells |
| Bent-Arm Barbell Pullover | `Bent-Arm_Barbell_Pullover` | lats | barbell |
| Bent-Arm Dumbbell Pullover | `Bent-Arm_Dumbbell_Pullover` | chest | dumbbell |
| Bent-Knee Hip Raise | `Bent-Knee_Hip_Raise` | abdominals | body only |
| Body Tricep Press | `Body_Tricep_Press` | triceps | body only |
| Body-Up | `Body-Up` | triceps | body only |
| Bodyweight Flyes | `Bodyweight_Flyes` | chest | e-z curl bar |
| Bodyweight Mid Row | `Bodyweight_Mid_Row` | middle back | other |
| Bodyweight Squat | `Bodyweight_Squat` | quadriceps | body only |
| Bodyweight Walking Lunge | `Bodyweight_Walking_Lunge` | quadriceps | Not specified |
| Bosu Ball Cable Crunch With Side Bends | `Bosu_Ball_Cable_Crunch_With_Side_Bends` | abdominals | cable |
| Bottoms Up | `Bottoms_Up` | abdominals | body only |
| Bottoms-Up Clean From The Hang Position | `Bottoms-Up_Clean_From_The_Hang_Position` | forearms | kettlebells |
| Box Squat with Chains | `Box_Squat_with_Chains` | quadriceps | barbell |
| Bradford/Rocky Presses | `Bradford_Rocky_Presses` | shoulders | barbell |
| Butt Lift (Bridge) | `Butt_Lift_Bridge` | glutes | body only |
| Butt-Ups | `Butt-Ups` | abdominals | body only |
| Cable Chest Press | `Cable_Chest_Press` | chest | cable |
| Cable Deadlifts | `Cable_Deadlifts` | quadriceps | cable |
| Cable Hip Adduction | `Cable_Hip_Adduction` | quadriceps | cable |
| Cable Incline Pushdown | `Cable_Incline_Pushdown` | lats | cable |
| Cable Incline Triceps Extension | `Cable_Incline_Triceps_Extension` | triceps | cable |
| Cable Internal Rotation | `Cable_Internal_Rotation` | shoulders | cable |
| Cable Iron Cross | `Cable_Iron_Cross` | chest | cable |
| Cable Judo Flip | `Cable_Judo_Flip` | abdominals | cable |
| Cable Lying Triceps Extension | `Cable_Lying_Triceps_Extension` | triceps | cable |
| Cable One Arm Tricep Extension | `Cable_One_Arm_Tricep_Extension` | triceps | cable |
| Cable Preacher Curl | `Cable_Preacher_Curl` | biceps | cable |
| Cable Rear Delt Fly | `Cable_Rear_Delt_Fly` | shoulders | cable |
| Cable Reverse Crunch | `Cable_Reverse_Crunch` | abdominals | cable |
| Cable Rope Rear-Delt Rows | `Cable_Rope_Rear-Delt_Rows` | shoulders | cable |
| Cable Russian Twists | `Cable_Russian_Twists` | abdominals | cable |
| Cable Seated Crunch | `Cable_Seated_Crunch` | abdominals | cable |
| Cable Shoulder Press | `Cable_Shoulder_Press` | shoulders | cable |
| Cable Wrist Curl | `Cable_Wrist_Curl` | forearms | cable |
| Calf Press | `Calf_Press` | calves | machine |
| Calf Raise On A Dumbbell | `Calf_Raise_On_A_Dumbbell` | calves | dumbbell |
| Calf Raises - With Bands | `Calf_Raises_-_With_Bands` | calves | bands |
| Calf-Machine Shoulder Shrug | `Calf-Machine_Shoulder_Shrug` | traps | machine |
| Car Drivers | `Car_Drivers` | shoulders | barbell |
| Chair Squat | `Chair_Squat` | quadriceps | machine |
| Clean and Press | `Clean_and_Press` | shoulders | barbell |
| Clock Push-Up | `Clock_Push-Up` | chest | body only |
| Close-Grip Dumbbell Press | `Close-Grip_Dumbbell_Press` | triceps | dumbbell |
| Close-Grip EZ Bar Curl | `Close-Grip_EZ_Bar_Curl` | biceps | barbell |
| Close-Grip EZ-Bar Curl with Band | `Close-Grip_EZ-Bar_Curl_with_Band` | biceps | e-z curl bar |
| Close-Grip EZ-Bar Press | `Close-Grip_EZ-Bar_Press` | triceps | e-z curl bar |
| Close-Grip Push-Up off of a Dumbbell | `Close-Grip_Push-Up_off_of_a_Dumbbell` | triceps | body only |
| Close-Grip Standing Barbell Curl | `Close-Grip_Standing_Barbell_Curl` | biceps | barbell |
| Cocoons | `Cocoons` | abdominals | body only |
| Cross Body Hammer Curl | `Cross_Body_Hammer_Curl` | biceps | dumbbell |
| Cross Over - With Bands | `Cross_Over_-_With_Bands` | chest | bands |
| Cross-Body Crunch | `Cross-Body_Crunch` | abdominals | body only |
| Crunch - Hands Overhead | `Crunch_-_Hands_Overhead` | abdominals | body only |
| Crunch - Legs On Exercise Ball | `Crunch_-_Legs_On_Exercise_Ball` | abdominals | body only |
| Cuban Press | `Cuban_Press` | shoulders | dumbbell |
| Dead Bug | `Dead_Bug` | abdominals | body only |
| Decline Close-Grip Bench To Skull Crusher | `Decline_Close-Grip_Bench_To_Skull_Crusher` | triceps | barbell |
| Decline Dumbbell Triceps Extension | `Decline_Dumbbell_Triceps_Extension` | triceps | dumbbell |
| Decline EZ Bar Triceps Extension | `Decline_EZ_Bar_Triceps_Extension` | triceps | barbell |
| Decline Oblique Crunch | `Decline_Oblique_Crunch` | abdominals | body only |
| Decline Push-Up | `Decline_Push-Up` | chest | Not specified |
| Decline Reverse Crunch | `Decline_Reverse_Crunch` | abdominals | body only |
| Decline Smith Press | `Decline_Smith_Press` | chest | machine |
| Dips - Triceps Version | `Dips_-_Triceps_Version` | triceps | body only |
| Donkey Calf Raises | `Donkey_Calf_Raises` | calves | other |
| Double Kettlebell Alternating Hang Clean | `Double_Kettlebell_Alternating_Hang_Clean` | hamstrings | kettlebells |
| Double Kettlebell Jerk | `Double_Kettlebell_Jerk` | shoulders | kettlebells |
| Double Kettlebell Push Press | `Double_Kettlebell_Push_Press` | shoulders | kettlebells |
| Double Kettlebell Snatch | `Double_Kettlebell_Snatch` | shoulders | kettlebells |
| Double Kettlebell Windmill | `Double_Kettlebell_Windmill` | abdominals | kettlebells |
| Downward Facing Balance | `Downward_Facing_Balance` | glutes | exercise ball |
| Drag Curl | `Drag_Curl` | biceps | barbell |
| Dumbbell Bench Press with Neutral Grip | `Dumbbell_Bench_Press_with_Neutral_Grip` | chest | dumbbell |
| Dumbbell Bicep Curl | `Dumbbell_Bicep_Curl` | biceps | dumbbell |
| Dumbbell Clean | `Dumbbell_Clean` | hamstrings | dumbbell |
| Dumbbell Incline Row | `Dumbbell_Incline_Row` | middle back | dumbbell |
| Dumbbell Incline Shoulder Raise | `Dumbbell_Incline_Shoulder_Raise` | shoulders | dumbbell |
| Dumbbell Lying One-Arm Rear Lateral Raise | `Dumbbell_Lying_One-Arm_Rear_Lateral_Raise` | shoulders | dumbbell |
| Dumbbell Lying Pronation | `Dumbbell_Lying_Pronation` | forearms | dumbbell |
| Dumbbell Lying Rear Lateral Raise | `Dumbbell_Lying_Rear_Lateral_Raise` | shoulders | dumbbell |
| Dumbbell Lying Supination | `Dumbbell_Lying_Supination` | forearms | dumbbell |
| Dumbbell One-Arm Shoulder Press | `Dumbbell_One-Arm_Shoulder_Press` | shoulders | dumbbell |
| Dumbbell One-Arm Triceps Extension | `Dumbbell_One-Arm_Triceps_Extension` | triceps | dumbbell |
| Dumbbell One-Arm Upright Row | `Dumbbell_One-Arm_Upright_Row` | shoulders | dumbbell |
| Dumbbell Prone Incline Curl | `Dumbbell_Prone_Incline_Curl` | biceps | dumbbell |
| Dumbbell Raise | `Dumbbell_Raise` | shoulders | dumbbell |
| Dumbbell Rear Lunge | `Dumbbell_Rear_Lunge` | quadriceps | dumbbell |
| Dumbbell Scaption | `Dumbbell_Scaption` | shoulders | dumbbell |
| Dumbbell Seated One-Leg Calf Raise | `Dumbbell_Seated_One-Leg_Calf_Raise` | calves | dumbbell |
| Dumbbell Shoulder Press | `Dumbbell_Shoulder_Press` | shoulders | dumbbell |
| Dumbbell Side Bend | `Dumbbell_Side_Bend` | abdominals | dumbbell |
| Dumbbell Squat To A Bench | `Dumbbell_Squat_To_A_Bench` | quadriceps | dumbbell |
| Dumbbell Tricep Extension -Pronated Grip | `Dumbbell_Tricep_Extension_-Pronated_Grip` | triceps | dumbbell |
| Elbow to Knee | `Elbow_to_Knee` | abdominals | body only |
| Elevated Back Lunge | `Elevated_Back_Lunge` | quadriceps | barbell |
| Elevated Cable Rows | `Elevated_Cable_Rows` | lats | cable |
| Exercise Ball Crunch | `Exercise_Ball_Crunch` | abdominals | exercise ball |
| Exercise Ball Pull-In | `Exercise_Ball_Pull-In` | abdominals | exercise ball |
| Extended Range One-Arm Kettlebell Floor Press | `Extended_Range_One-Arm_Kettlebell_Floor_Press` | chest | kettlebells |
| External Rotation | `External_Rotation` | shoulders | dumbbell |
| External Rotation with Band | `External_Rotation_with_Band` | shoulders | bands |
| External Rotation with Cable | `External_Rotation_with_Cable` | shoulders | cable |
| Finger Curls | `Finger_Curls` | forearms | barbell |
| Flat Bench Cable Flyes | `Flat_Bench_Cable_Flyes` | chest | cable |
| Flat Bench Leg Pull-In | `Flat_Bench_Leg_Pull-In` | abdominals | body only |
| Flexor Incline Dumbbell Curls | `Flexor_Incline_Dumbbell_Curls` | biceps | dumbbell |
| Floor Glute-Ham Raise | `Floor_Glute-Ham_Raise` | hamstrings | Not specified |
| Flutter Kicks | `Flutter_Kicks` | glutes | body only |
| Freehand Jump Squat | `Freehand_Jump_Squat` | quadriceps | body only |
| Frog Sit-Ups | `Frog_Sit-Ups` | abdominals | body only |
| Front Barbell Squat To A Bench | `Front_Barbell_Squat_To_A_Bench` | quadriceps | barbell |
| Front Cable Raise | `Front_Cable_Raise` | shoulders | cable |
| Front Incline Dumbbell Raise | `Front_Incline_Dumbbell_Raise` | shoulders | dumbbell |
| Front Plate Raise | `Front_Plate_Raise` | shoulders | other |
| Front Raise And Pullover | `Front_Raise_And_Pullover` | chest | barbell |
| Front Squat (Clean Grip) | `Front_Squat_Clean_Grip` | quadriceps | barbell |
| Front Squats With Two Kettlebells | `Front_Squats_With_Two_Kettlebells` | quadriceps | kettlebells |
| Front Two-Dumbbell Raise | `Front_Two-Dumbbell_Raise` | shoulders | dumbbell |
| Full Range-Of-Motion Lat Pulldown | `Full_Range-Of-Motion_Lat_Pulldown` | lats | cable |
| Gironda Sternum Chins | `Gironda_Sternum_Chins` | lats | other |
| Glute Kickback | `Glute_Kickback` | glutes | body only |
| Gorilla Chin/Crunch | `Gorilla_Chin_Crunch` | abdominals | body only |
| Hammer Grip Incline DB Bench Press | `Hammer_Grip_Incline_DB_Bench_Press` | chest | dumbbell |
| Handstand Push-Ups | `Handstand_Push-Ups` | shoulders | body only |
| Hanging Pike | `Hanging_Pike` | abdominals | body only |
| High Cable Curls | `High_Cable_Curls` | biceps | cable |
| Hip Extension with Bands | `Hip_Extension_with_Bands` | glutes | bands |
| Hip Flexion with Band | `Hip_Flexion_with_Band` | quadriceps | bands |
| Hyperextensions With No Hyperextension Bench | `Hyperextensions_With_No_Hyperextension_Bench` | lower back | body only |
| Incline Barbell Triceps Extension | `Incline_Barbell_Triceps_Extension` | triceps | barbell |
| Incline Bench Pull | `Incline_Bench_Pull` | middle back | barbell |
| Incline Cable Chest Press | `Incline_Cable_Chest_Press` | chest | cable |
| Incline Cable Flye | `Incline_Cable_Flye` | chest | cable |
| Incline Dumbbell Bench With Palms Facing In | `Incline_Dumbbell_Bench_With_Palms_Facing_In` | chest | dumbbell |
| Incline Dumbbell Flyes - With A Twist | `Incline_Dumbbell_Flyes_-_With_A_Twist` | chest | dumbbell |
| Incline Hammer Curls | `Incline_Hammer_Curls` | biceps | dumbbell |
| Incline Inner Biceps Curl | `Incline_Inner_Biceps_Curl` | biceps | dumbbell |
| Incline Push-Up | `Incline_Push-Up` | chest | body only |
| Incline Push-Up Close-Grip | `Incline_Push-Up_Close-Grip` | triceps | body only |
| Incline Push-Up Medium | `Incline_Push-Up_Medium` | chest | body only |
| Incline Push-Up Reverse Grip | `Incline_Push-Up_Reverse_Grip` | chest | body only |
| Incline Push-Up Wide | `Incline_Push-Up_Wide` | chest | body only |
| Internal Rotation with Band | `Internal_Rotation_with_Band` | shoulders | bands |
| Inverted Row with Straps | `Inverted_Row_with_Straps` | middle back | other |
| Iron Cross | `Iron_Cross` | shoulders | dumbbell |
| Isometric Neck Exercise - Front And Back | `Isometric_Neck_Exercise_-_Front_And_Back` | neck | body only |
| Isometric Neck Exercise - Sides | `Isometric_Neck_Exercise_-_Sides` | neck | body only |
| Isometric Wipers | `Isometric_Wipers` | chest | body only |
| Jackknife Sit-Up | `Jackknife_Sit-Up` | abdominals | body only |
| Janda Sit-Up | `Janda_Sit-Up` | abdominals | body only |
| Jefferson Squats | `Jefferson_Squats` | quadriceps | barbell |
| JM Press | `JM_Press` | triceps | barbell |
| Kettlebell Arnold Press | `Kettlebell_Arnold_Press` | shoulders | kettlebells |
| Kettlebell Dead Clean | `Kettlebell_Dead_Clean` | hamstrings | kettlebells |
| Kettlebell Figure 8 | `Kettlebell_Figure_8` | abdominals | kettlebells |
| Kettlebell Halo | `Kettlebell_Halo` | shoulders | kettlebells |
| Kettlebell Halo with Overhead Extension | `Kettlebell_Halo_With_Overhead_Extension` | shoulders, triceps | kettlebells |
| Kettlebell Hang Clean | `Kettlebell_Hang_Clean` | hamstrings | kettlebells |
| Kettlebell One-Legged Deadlift | `Kettlebell_One-Legged_Deadlift` | hamstrings | kettlebells |
| Kettlebell Overhead Triceps Extension | `Kettlebell_Overhead_Triceps_Extension` | triceps | kettlebells |
| Kettlebell Pass Between The Legs | `Kettlebell_Pass_Between_The_Legs` | abdominals | kettlebells |
| Kettlebell Pirate Ships | `Kettlebell_Pirate_Ships` | shoulders | kettlebells |
| Kettlebell Pistol Squat | `Kettlebell_Pistol_Squat` | quadriceps | kettlebells |
| Kettlebell Seated Press | `Kettlebell_Seated_Press` | shoulders | kettlebells |
| Kettlebell Seesaw Press | `Kettlebell_Seesaw_Press` | shoulders | kettlebells |
| Kettlebell Sumo High Pull | `Kettlebell_Sumo_High_Pull` | traps | kettlebells |
| Kettlebell Thruster | `Kettlebell_Thruster` | shoulders | kettlebells |
| Kettlebell Turkish Get-Up (Lunge style) | `Kettlebell_Turkish_Get-Up_Lunge_style` | shoulders | kettlebells |
| Kettlebell Turkish Get-Up (Squat style) | `Kettlebell_Turkish_Get-Up_Squat_style` | shoulders | kettlebells |
| Kettlebell Windmill | `Kettlebell_Windmill` | abdominals | kettlebells |
| Kipping Muscle Up | `Kipping_Muscle_Up` | lats | other |
| Kneeling Cable Crunch With Alternating Oblique Twists | `Kneeling_Cable_Crunch_With_Alternating_Oblique_Twists` | abdominals | cable |
| Kneeling Cable Triceps Extension | `Kneeling_Cable_Triceps_Extension` | triceps | cable |
| Kneeling High Pulley Row | `Kneeling_High_Pulley_Row` | lats | cable |
| Kneeling Single-Arm High Pulley Row | `Kneeling_Single-Arm_High_Pulley_Row` | lats | cable |
| Landmine 180's | `Landmine_180s` | abdominals | barbell |
| Landmine Linear Jammer | `Landmine_Linear_Jammer` | shoulders | barbell |
| Lateral Raise - With Bands | `Lateral_Raise_-_With_Bands` | shoulders | bands |
| Leg Lift | `Leg_Lift` | glutes | body only |
| Leg Pull-In | `Leg_Pull-In` | abdominals | body only |
| Leg-Over Floor Press | `Leg-Over_Floor_Press` | chest | kettlebells |
| Leverage Chest Press | `Leverage_Chest_Press` | chest | machine |
| Leverage Deadlift | `Leverage_Deadlift` | quadriceps | machine |
| Leverage Decline Chest Press | `Leverage_Decline_Chest_Press` | chest | machine |
| Leverage High Row | `Leverage_High_Row` | middle back | machine |
| Leverage Incline Chest Press | `Leverage_Incline_Chest_Press` | chest | machine |
| Leverage Shoulder Press | `Leverage_Shoulder_Press` | shoulders | machine |
| Leverage Shrug | `Leverage_Shrug` | traps | machine |
| London Bridges | `London_Bridges` | lats | other |
| Low Cable Crossover | `Low_Cable_Crossover` | chest | cable |
| Low Cable Triceps Extension | `Low_Cable_Triceps_Extension` | triceps | cable |
| Low Pulley Row To Neck | `Low_Pulley_Row_To_Neck` | shoulders | cable |
| Lunge Pass Through | `Lunge_Pass_Through` | hamstrings | kettlebells |
| Lunge Sprint | `Lunge_Sprint` | quadriceps | machine |
| Lying Cable Curl | `Lying_Cable_Curl` | biceps | cable |
| Lying Cambered Barbell Row | `Lying_Cambered_Barbell_Row` | middle back | barbell |
| Lying Close-Grip Bar Curl On High Pulley | `Lying_Close-Grip_Bar_Curl_On_High_Pulley` | biceps | cable |
| Lying Close-Grip Barbell Triceps Extension Behind The Head | `Lying_Close-Grip_Barbell_Triceps_Extension_Behind_The_Head` | triceps | barbell |
| Lying Close-Grip Barbell Triceps Press To Chin | `Lying_Close-Grip_Barbell_Triceps_Press_To_Chin` | triceps | e-z curl bar |
| Lying Dumbbell Tricep Extension | `Lying_Dumbbell_Tricep_Extension` | triceps | dumbbell |
| Lying Face Down Plate Neck Resistance | `Lying_Face_Down_Plate_Neck_Resistance` | neck | other |
| Lying Face Up Plate Neck Resistance | `Lying_Face_Up_Plate_Neck_Resistance` | neck | other |
| Lying High Bench Barbell Curl | `Lying_High_Bench_Barbell_Curl` | biceps | barbell |
| Lying Machine Squat | `Lying_Machine_Squat` | quadriceps | machine |
| Lying One-Arm Lateral Raise | `Lying_One-Arm_Lateral_Raise` | shoulders | dumbbell |
| Lying Rear Delt Raise | `Lying_Rear_Delt_Raise` | shoulders | dumbbell |
| Lying Supine Dumbbell Curl | `Lying_Supine_Dumbbell_Curl` | biceps | dumbbell |
| Lying Triceps Press | `Lying_Triceps_Press` | triceps | e-z curl bar |
| Middle Back Shrug | `Middle_Back_Shrug` | middle back | dumbbell |
| Mixed Grip Chin | `Mixed_Grip_Chin` | middle back | other |
| Monster Walk | `Monster_Walk` | abductors | bands |
| Muscle Up | `Muscle_Up` | lats | other |
| Narrow Stance Hack Squats | `Narrow_Stance_Hack_Squats` | quadriceps | machine |
| Narrow Stance Squats | `Narrow_Stance_Squats` | quadriceps | barbell |
| Natural Glute Ham Raise | `Natural_Glute_Ham_Raise` | hamstrings | body only |
| Neck Press | `Neck_Press` | chest | barbell |
| Oblique Crunches | `Oblique_Crunches` | abdominals | body only |
| Oblique Crunches - On The Floor | `Oblique_Crunches_-_On_The_Floor` | abdominals | body only |
| One Arm Chin-Up | `One_Arm_Chin-Up` | middle back | other |
| One Arm Dumbbell Bench Press | `One_Arm_Dumbbell_Bench_Press` | chest | dumbbell |
| One Arm Dumbbell Preacher Curl | `One_Arm_Dumbbell_Preacher_Curl` | biceps | dumbbell |
| One Arm Floor Press | `One_Arm_Floor_Press` | triceps | barbell |
| One Arm Lat Pulldown | `One_Arm_Lat_Pulldown` | lats | cable |
| One Arm Pronated Dumbbell Triceps Extension | `One_Arm_Pronated_Dumbbell_Triceps_Extension` | triceps | dumbbell |
| One Arm Supinated Dumbbell Triceps Extension | `One_Arm_Supinated_Dumbbell_Triceps_Extension` | triceps | dumbbell |
| One Leg Barbell Squat | `One_Leg_Barbell_Squat` | quadriceps | barbell |
| One-Arm Flat Bench Dumbbell Flye | `One-Arm_Flat_Bench_Dumbbell_Flye` | chest | dumbbell |
| One-Arm High-Pulley Cable Side Bends | `One-Arm_High-Pulley_Cable_Side_Bends` | abdominals | cable |
| One-Arm Incline Lateral Raise | `One-Arm_Incline_Lateral_Raise` | shoulders | dumbbell |
| One-Arm Kettlebell Clean | `One-Arm_Kettlebell_Clean` | hamstrings | kettlebells |
| One-Arm Kettlebell Clean and Jerk | `One-Arm_Kettlebell_Clean_and_Jerk` | shoulders | kettlebells |
| One-Arm Kettlebell Floor Press | `One-Arm_Kettlebell_Floor_Press` | chest | kettlebells |
| One-Arm Kettlebell Jerk | `One-Arm_Kettlebell_Jerk` | shoulders | kettlebells |
| One-Arm Kettlebell Military Press To The Side | `One-Arm_Kettlebell_Military_Press_To_The_Side` | shoulders | kettlebells |
| One-Arm Kettlebell Para Press | `One-Arm_Kettlebell_Para_Press` | shoulders | kettlebells |
| One-Arm Kettlebell Push Press | `One-Arm_Kettlebell_Push_Press` | shoulders | kettlebells |
| One-Arm Kettlebell Row | `One-Arm_Kettlebell_Row` | middle back | kettlebells |
| One-Arm Kettlebell Snatch | `One-Arm_Kettlebell_Snatch` | shoulders | kettlebells |
| One-Arm Kettlebell Split Jerk | `One-Arm_Kettlebell_Split_Jerk` | shoulders | kettlebells |
| One-Arm Kettlebell Split Snatch | `One-Arm_Kettlebell_Split_Snatch` | shoulders | kettlebells |
| One-Arm Kettlebell Swings | `One-Arm_Kettlebell_Swings` | hamstrings | kettlebells |
| One-Arm Long Bar Row | `One-Arm_Long_Bar_Row` | middle back | barbell |
| One-Arm Medicine Ball Slam | `One-Arm_Medicine_Ball_Slam` | abdominals | medicine ball |
| One-Arm Open Palm Kettlebell Clean | `One-Arm_Open_Palm_Kettlebell_Clean` | hamstrings | kettlebells |
| One-Arm Overhead Kettlebell Squats | `One-Arm_Overhead_Kettlebell_Squats` | quadriceps | kettlebells |
| One-Arm Side Deadlift | `One-Arm_Side_Deadlift` | quadriceps | barbell |
| One-Arm Side Laterals | `One-Arm_Side_Laterals` | shoulders | dumbbell |
| One-Legged Cable Kickback | `One-Legged_Cable_Kickback` | glutes | cable |
| Open Palm Kettlebell Clean | `Open_Palm_Kettlebell_Clean` | hamstrings | kettlebells |
| Otis-Up | `Otis-Up` | abdominals | other |
| Overhead Cable Curl | `Overhead_Cable_Curl` | biceps | cable |
| Pallof Press | `Pallof_Press` | abdominals | cable |
| Pallof Press With Rotation | `Pallof_Press_With_Rotation` | abdominals | cable |
| Palms-Down Dumbbell Wrist Curl Over A Bench | `Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench` | forearms | dumbbell |
| Palms-Down Wrist Curl Over A Bench | `Palms-Down_Wrist_Curl_Over_A_Bench` | forearms | barbell |
| Palms-Up Barbell Wrist Curl Over A Bench | `Palms-Up_Barbell_Wrist_Curl_Over_A_Bench` | forearms | barbell |
| Palms-Up Dumbbell Wrist Curl Over A Bench | `Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench` | forearms | dumbbell |
| Parallel Bar Dip | `Parallel_Bar_Dip` | triceps | other |
| Physioball Hip Bridge | `Physioball_Hip_Bridge` | glutes | exercise ball |
| Plate Pinch | `Plate_Pinch` | forearms | other |
| Plate Twist | `Plate_Twist` | abdominals | other |
| Platform Hamstring Slides | `Platform_Hamstring_Slides` | hamstrings | other |
| Plie Dumbbell Squat | `Plie_Dumbbell_Squat` | quadriceps | dumbbell |
| Plyo Kettlebell Pushups | `Plyo_Kettlebell_Pushups` | chest | kettlebells |
| Power Clean | `Power_Clean` | hamstrings | barbell |
| Power Partials | `Power_Partials` | shoulders | dumbbell |
| Preacher Hammer Dumbbell Curl | `Preacher_Hammer_Dumbbell_Curl` | biceps | dumbbell |
| Press Sit-Up | `Press_Sit-Up` | abdominals | barbell |
| Prone Manual Hamstring | `Prone_Manual_Hamstring` | hamstrings | Not specified |
| Pull Through | `Pull_Through` | glutes | cable |
| Push Up to Side Plank | `Push_Up_to_Side_Plank` | chest | body only |
| Push-Up Wide | `Push-Up_Wide` | chest | body only |
| Push-Ups - Close Triceps Position | `Push-Ups_-_Close_Triceps_Position` | triceps | body only |
| Push-Ups With Feet Elevated | `Push-Ups_With_Feet_Elevated` | chest | body only |
| Push-Ups With Feet On An Exercise Ball | `Push-Ups_With_Feet_On_An_Exercise_Ball` | chest | exercise ball |
| Pushups (Close and Wide Hand Positions) | `Pushups_Close_and_Wide_Hand_Positions` | chest | body only |
| Reverse Barbell Curl | `Reverse_Barbell_Curl` | biceps | barbell |
| Reverse Barbell Preacher Curls | `Reverse_Barbell_Preacher_Curls` | biceps | e-z curl bar |
| Reverse Cable Curl | `Reverse_Cable_Curl` | biceps | cable |
| Reverse Crunch | `Reverse_Crunch` | abdominals | body only |
| Reverse Flyes | `Reverse_Flyes` | shoulders | dumbbell |
| Reverse Flyes With External Rotation | `Reverse_Flyes_With_External_Rotation` | shoulders | dumbbell |
| Reverse Grip Bent-Over Rows | `Reverse_Grip_Bent-Over_Rows` | middle back | barbell |
| Reverse Grip Triceps Pushdown | `Reverse_Grip_Triceps_Pushdown` | triceps | cable |
| Reverse Hyperextension | `Reverse_Hyperextension` | hamstrings | machine |
| Reverse Plate Curls | `Reverse_Plate_Curls` | biceps | other |
| Reverse Triceps Bench Press | `Reverse_Triceps_Bench_Press` | triceps | barbell |
| Ring Dips | `Ring_Dips` | triceps | other |
| Rocking Standing Calf Raise | `Rocking_Standing_Calf_Raise` | calves | barbell |
| Rocky Pull-Ups/Pulldowns | `Rocky_Pull-Ups_Pulldowns` | lats | other |
| Rope Climb | `Rope_Climb` | lats | other |
| Scapular Pull-Up | `Scapular_Pull-Up` | traps | Not specified |
| Seated Band Hamstring Curl | `Seated_Band_Hamstring_Curl` | hamstrings | other |
| Seated Barbell Twist | `Seated_Barbell_Twist` | abdominals | barbell |
| Seated Bent-Over One-Arm Dumbbell Triceps Extension | `Seated_Bent-Over_One-Arm_Dumbbell_Triceps_Extension` | triceps | dumbbell |
| Seated Bent-Over Rear Delt Raise | `Seated_Bent-Over_Rear_Delt_Raise` | shoulders | dumbbell |
| Seated Bent-Over Two-Arm Dumbbell Triceps Extension | `Seated_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension` | triceps | dumbbell |
| Seated Cable Shoulder Press | `Seated_Cable_Shoulder_Press` | shoulders | cable |
| Seated Close-Grip Concentration Barbell Curl | `Seated_Close-Grip_Concentration_Barbell_Curl` | biceps | barbell |
| Seated Dumbbell Inner Biceps Curl | `Seated_Dumbbell_Inner_Biceps_Curl` | biceps | dumbbell |
| Seated Dumbbell Palms-Down Wrist Curl | `Seated_Dumbbell_Palms-Down_Wrist_Curl` | forearms | dumbbell |
| Seated Dumbbell Palms-Up Wrist Curl | `Seated_Dumbbell_Palms-Up_Wrist_Curl` | forearms | dumbbell |
| Seated Flat Bench Leg Pull-In | `Seated_Flat_Bench_Leg_Pull-In` | abdominals | body only |
| Seated Head Harness Neck Resistance | `Seated_Head_Harness_Neck_Resistance` | neck | other |
| Seated Leg Tucks | `Seated_Leg_Tucks` | abdominals | body only |
| Seated One-arm Cable Pulley Rows | `Seated_One-arm_Cable_Pulley_Rows` | middle back | cable |
| Seated One-Arm Dumbbell Palms-Down Wrist Curl | `Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl` | forearms | dumbbell |
| Seated One-Arm Dumbbell Palms-Up Wrist Curl | `Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl` | forearms | dumbbell |
| Seated Palm-Up Barbell Wrist Curl | `Seated_Palm-Up_Barbell_Wrist_Curl` | forearms | barbell |
| Seated Palms-Down Barbell Wrist Curl | `Seated_Palms-Down_Barbell_Wrist_Curl` | forearms | barbell |
| Seated Triceps Press | `Seated_Triceps_Press` | triceps | dumbbell |
| Seated Two-Arm Palms-Up Low-Pulley Wrist Curl | `Seated_Two-Arm_Palms-Up_Low-Pulley_Wrist_Curl` | forearms | cable |
| See-Saw Press (Alternating Side Press) | `See-Saw_Press_Alternating_Side_Press` | shoulders | dumbbell |
| Shotgun Row | `Shotgun_Row` | lats | cable |
| Shoulder Press - With Bands | `Shoulder_Press_-_With_Bands` | shoulders | bands |
| Side Bridge | `Side_Bridge` | abdominals | body only |
| Side Jackknife | `Side_Jackknife` | abdominals | body only |
| Side Laterals to Front Raise | `Side_Laterals_to_Front_Raise` | shoulders | dumbbell |
| Side To Side Chins | `Side_To_Side_Chins` | lats | other |
| Single Dumbbell Raise | `Single_Dumbbell_Raise` | shoulders | dumbbell |
| Single Leg Glute Bridge | `Single_Leg_Glute_Bridge` | glutes | body only |
| Single-Arm Cable Crossover | `Single-Arm_Cable_Crossover` | chest | cable |
| Single-Arm Linear Jammer | `Single-Arm_Linear_Jammer` | shoulders | barbell |
| Single-Arm Push-Up | `Single-Arm_Push-Up` | chest | body only |
| Single-Leg High Box Squat | `Single-Leg_High_Box_Squat` | quadriceps | other |
| Sit-Up | `Sit-Up` | abdominals | body only |
| Sled Overhead Backward Walk | `Sled_Overhead_Backward_Walk` | shoulders | other |
| Sled Overhead Triceps Extension | `Sled_Overhead_Triceps_Extension` | triceps | other |
| Sled Reverse Flye | `Sled_Reverse_Flye` | shoulders | other |
| Sled Row | `Sled_Row` | middle back | other |
| Smith Incline Shoulder Raise | `Smith_Incline_Shoulder_Raise` | shoulders | barbell |
| Smith Machine Behind the Back Shrug | `Smith_Machine_Behind_the_Back_Shrug` | traps | machine |
| Smith Machine Bent Over Row | `Smith_Machine_Bent_Over_Row` | middle back | machine |
| Smith Machine Calf Raise | `Smith_Machine_Calf_Raise` | calves | machine |
| Smith Machine Close-Grip Bench Press | `Smith_Machine_Close-Grip_Bench_Press` | triceps | machine |
| Smith Machine Decline Press | `Smith_Machine_Decline_Press` | chest | machine |
| Smith Machine Hang Power Clean | `Smith_Machine_Hang_Power_Clean` | hamstrings | machine |
| Smith Machine Hip Raise | `Smith_Machine_Hip_Raise` | abdominals | machine |
| Smith Machine Leg Press | `Smith_Machine_Leg_Press` | quadriceps | machine |
| Smith Machine One-Arm Upright Row | `Smith_Machine_One-Arm_Upright_Row` | shoulders | machine |
| Smith Machine Pistol Squat | `Smith_Machine_Pistol_Squat` | quadriceps | machine |
| Smith Machine Reverse Calf Raises | `Smith_Machine_Reverse_Calf_Raises` | calves | machine |
| Smith Machine Stiff-Legged Deadlift | `Smith_Machine_Stiff-Legged_Deadlift` | hamstrings | machine |
| Smith Machine Upright Row | `Smith_Machine_Upright_Row` | traps | machine |
| Smith Single-Leg Split Squat | `Smith_Single-Leg_Split_Squat` | quadriceps | machine |
| Snatch Pull | `Snatch_Pull` | hamstrings | barbell |
| Speed Band Overhead Triceps | `Speed_Band_Overhead_Triceps` | triceps | bands |
| Speed Squats | `Speed_Squats` | quadriceps | barbell |
| Spell Caster | `Spell_Caster` | abdominals | dumbbell |
| Spider Crawl | `Spider_Crawl` | abdominals | body only |
| Spider Curl | `Spider_Curl` | biceps | e-z curl bar |
| Split Squat with Dumbbells | `Split_Squat_with_Dumbbells` | quadriceps | dumbbell |
| Squat Jerk | `Squat_Jerk` | quadriceps | barbell |
| Squat with Plate Movers | `Squat_with_Plate_Movers` | quadriceps | barbell |
| Squats - With Bands | `Squats_-_With_Bands` | quadriceps | bands |
| Standing Alternating Dumbbell Press | `Standing_Alternating_Dumbbell_Press` | shoulders | dumbbell |
| Standing Barbell Calf Raise | `Standing_Barbell_Calf_Raise` | calves | barbell |
| Standing Barbell Press Behind Neck | `Standing_Barbell_Press_Behind_Neck` | shoulders | barbell |
| Standing Bent-Over One-Arm Dumbbell Triceps Extension | `Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension` | triceps | dumbbell |
| Standing Bent-Over Two-Arm Dumbbell Triceps Extension | `Standing_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension` | triceps | dumbbell |
| Standing Bradford Press | `Standing_Bradford_Press` | shoulders | barbell |
| Standing Cable Chest Press | `Standing_Cable_Chest_Press` | chest | cable |
| Standing Cable Lift | `Standing_Cable_Lift` | abdominals | cable |
| Standing Cable Wood Chop | `Standing_Cable_Wood_Chop` | abdominals | cable |
| Standing Concentration Curl | `Standing_Concentration_Curl` | biceps | dumbbell |
| Standing Dumbbell Calf Raise | `Standing_Dumbbell_Calf_Raise` | calves | dumbbell |
| Standing Dumbbell Press | `Standing_Dumbbell_Press` | shoulders | dumbbell |
| Standing Dumbbell Reverse Curl | `Standing_Dumbbell_Reverse_Curl` | biceps | dumbbell |
| Standing Dumbbell Straight-Arm Front Delt Raise Above Head | `Standing_Dumbbell_Straight-Arm_Front_Delt_Raise_Above_Head` | shoulders | dumbbell |
| Standing Dumbbell Upright Row | `Standing_Dumbbell_Upright_Row` | traps | dumbbell |
| Standing Front Barbell Raise Over Head | `Standing_Front_Barbell_Raise_Over_Head` | shoulders | barbell |
| Standing Inner-Biceps Curl | `Standing_Inner-Biceps_Curl` | biceps | dumbbell |
| Standing Low-Pulley Deltoid Raise | `Standing_Low-Pulley_Deltoid_Raise` | shoulders | cable |
| Standing Low-Pulley One-Arm Triceps Extension | `Standing_Low-Pulley_One-Arm_Triceps_Extension` | triceps | cable |
| Standing Olympic Plate Hand Squeeze | `Standing_Olympic_Plate_Hand_Squeeze` | forearms | other |
| Standing One-Arm Cable Curl | `Standing_One-Arm_Cable_Curl` | biceps | cable |
| Standing One-Arm Dumbbell Curl Over Incline Bench | `Standing_One-Arm_Dumbbell_Curl_Over_Incline_Bench` | biceps | dumbbell |
| Standing One-Arm Dumbbell Triceps Extension | `Standing_One-Arm_Dumbbell_Triceps_Extension` | triceps | dumbbell |
| Standing Overhead Barbell Triceps Extension | `Standing_Overhead_Barbell_Triceps_Extension` | triceps | barbell |
| Standing Palm-In One-Arm Dumbbell Press | `Standing_Palm-In_One-Arm_Dumbbell_Press` | shoulders | dumbbell |
| Standing Palms-In Dumbbell Press | `Standing_Palms-In_Dumbbell_Press` | shoulders | dumbbell |
| Standing Palms-Up Barbell Behind The Back Wrist Curl | `Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl` | forearms | barbell |
| Standing Rope Crunch | `Standing_Rope_Crunch` | abdominals | cable |
| Standing Towel Triceps Extension | `Standing_Towel_Triceps_Extension` | triceps | body only |
| Step-up with Knee Raise | `Step-up_with_Knee_Raise` | glutes | body only |
| Stiff Leg Barbell Good Morning | `Stiff_Leg_Barbell_Good_Morning` | lower back | barbell |
| Straight Bar Bench Mid Rows | `Straight_Bar_Bench_Mid_Rows` | middle back | barbell |
| Straight Raises on Incline Bench | `Straight_Raises_on_Incline_Bench` | shoulders | barbell |
| Straight-Arm Dumbbell Pullover | `Straight-Arm_Dumbbell_Pullover` | chest | dumbbell |
| Suspended Fallout | `Suspended_Fallout` | abdominals | other |
| Suspended Push-Up | `Suspended_Push-Up` | chest | other |
| Suspended Reverse Crunch | `Suspended_Reverse_Crunch` | abdominals | other |
| Suspended Row | `Suspended_Row` | middle back | other |
| Suspended Split Squat | `Suspended_Split_Squat` | quadriceps | other |
| Svend Press | `Svend_Press` | chest | other |
| Tate Press | `Tate_Press` | triceps | dumbbell |
| Trap Bar Deadlift | `Trap_Bar_Deadlift` | quadriceps | other |
| Triceps Overhead Extension with Rope | `Triceps_Overhead_Extension_with_Rope` | triceps | cable |
| Triceps Pushdown | `Triceps_Pushdown` | triceps | cable |
| Tuck Crunch | `Tuck_Crunch` | abdominals | body only |
| Two-Arm Dumbbell Preacher Curl | `Two-Arm_Dumbbell_Preacher_Curl` | biceps | dumbbell |
| Two-Arm Kettlebell Clean | `Two-Arm_Kettlebell_Clean` | shoulders | kettlebells |
| Two-Arm Kettlebell Jerk | `Two-Arm_Kettlebell_Jerk` | shoulders | kettlebells |
| Two-Arm Kettlebell Military Press | `Two-Arm_Kettlebell_Military_Press` | shoulders | kettlebells |
| Two-Arm Kettlebell Row | `Two-Arm_Kettlebell_Row` | middle back | kettlebells |
| Upright Row - With Bands | `Upright_Row_-_With_Bands` | traps | bands |
| V-Bar Pullup | `V-Bar_Pullup` | lats | body only |
| Weighted Ball Hyperextension | `Weighted_Ball_Hyperextension` | lower back | exercise ball |
| Weighted Ball Side Bend | `Weighted_Ball_Side_Bend` | abdominals | exercise ball |
| Weighted Bench Dip | `Weighted_Bench_Dip` | triceps | other |
| Weighted Crunches | `Weighted_Crunches` | abdominals | medicine ball |
| Weighted Jump Squat | `Weighted_Jump_Squat` | quadriceps | barbell |
| Weighted Pull Ups | `Weighted_Pull_Ups` | lats | other |
| Weighted Sissy Squat | `Weighted_Sissy_Squat` | quadriceps | barbell |
| Weighted Sit-Ups - With Bands | `Weighted_Sit-Ups_-_With_Bands` | abdominals | other |
| Weighted Squat | `Weighted_Squat` | quadriceps | other |
| Wide Stance Barbell Squat | `Wide_Stance_Barbell_Squat` | quadriceps | barbell |
| Wide-Grip Barbell Bench Press | `Wide-Grip_Barbell_Bench_Press` | chest | barbell |
| Wide-Grip Decline Barbell Bench Press | `Wide-Grip_Decline_Barbell_Bench_Press` | chest | barbell |
| Wide-Grip Decline Barbell Pullover | `Wide-Grip_Decline_Barbell_Pullover` | chest | barbell |
| Wide-Grip Pulldown Behind The Neck | `Wide-Grip_Pulldown_Behind_The_Neck` | lats | cable |
| Wide-Grip Rear Pull-Up | `Wide-Grip_Rear_Pull-Up` | lats | body only |
| Wide-Grip Standing Barbell Curl | `Wide-Grip_Standing_Barbell_Curl` | biceps | barbell |
| Wind Sprints | `Wind_Sprints` | abdominals | body only |
| Wrist Roller | `Wrist_Roller` | forearms | other |
| Wrist Rotations with Straight Bar | `Wrist_Rotations_with_Straight_Bar` | forearms | barbell |
| Zercher Squats | `Zercher_Squats` | quadriceps | barbell |
| Zottman Curl | `Zottman_Curl` | biceps | dumbbell |
| Zottman Preacher Curl | `Zottman_Preacher_Curl` | biceps | dumbbell |

## stretching (122)

| Ejercicio | ID de origen | Musculos principales | Equipo |
|---|---|---|---|
| 90/90 Hamstring | `90_90_Hamstring` | hamstrings | body only |
| Adductor | `Adductor` | adductors | foam roll |
| Adductor/Groin | `Adductor_Groin` | adductors | Not specified |
| All Fours Quad Stretch | `All_Fours_Quad_Stretch` | quadriceps | body only |
| Ankle Circles | `Ankle_Circles` | calves | Not specified |
| Ankle On The Knee | `Ankle_On_The_Knee` | glutes | Not specified |
| Anterior Tibialis-SMR | `Anterior_Tibialis-SMR` | calves | other |
| Arm Circles | `Arm_Circles` | shoulders | Not specified |
| Behind Head Chest Stretch | `Behind_Head_Chest_Stretch` | chest | other |
| Brachialis-SMR | `Brachialis-SMR` | biceps | foam roll |
| Calf Stretch Elbows Against Wall | `Calf_Stretch_Elbows_Against_Wall` | calves | Not specified |
| Calf Stretch Hands Against Wall | `Calf_Stretch_Hands_Against_Wall` | calves | Not specified |
| Calves-SMR | `Calves-SMR` | calves | foam roll |
| Cat Stretch | `Cat_Stretch` | lower back | Not specified |
| Chair Leg Extended Stretch | `Chair_Leg_Extended_Stretch` | hamstrings | other |
| Chair Lower Back Stretch | `Chair_Lower_Back_Stretch` | lats | Not specified |
| Chair Upper Body Stretch | `Chair_Upper_Body_Stretch` | shoulders | other |
| Chest And Front Of Shoulder Stretch | `Chest_And_Front_Of_Shoulder_Stretch` | chest | other |
| Chest Stretch on Stability Ball | `Chest_Stretch_on_Stability_Ball` | chest | exercise ball |
| Child's Pose | `Childs_Pose` | lower back | Not specified |
| Chin To Chest Stretch | `Chin_To_Chest_Stretch` | neck | Not specified |
| Crossover Reverse Lunge | `Crossover_Reverse_Lunge` | lower back | Not specified |
| Dancer's Stretch | `Dancers_Stretch` | lower back | Not specified |
| Dynamic Back Stretch | `Dynamic_Back_Stretch` | lats | Not specified |
| Dynamic Chest Stretch | `Dynamic_Chest_Stretch` | chest | Not specified |
| Elbow Circles | `Elbow_Circles` | shoulders | Not specified |
| Elbows Back | `Elbows_Back` | chest | Not specified |
| Foot-SMR | `Foot-SMR` | calves | other |
| Frog Hops | `Frog_Hops` | quadriceps | Not specified |
| Front Leg Raises | `Front_Leg_Raises` | hamstrings | body only |
| Groin and Back Stretch | `Groin_and_Back_Stretch` | adductors | Not specified |
| Groiners | `Groiners` | adductors | body only |
| Hamstring Stretch | `Hamstring_Stretch` | hamstrings | Not specified |
| Hamstring-SMR | `Hamstring-SMR` | hamstrings | foam roll |
| Hip Circles (prone) | `Hip_Circles_prone` | abductors | body only |
| Hug A Ball | `Hug_A_Ball` | lower back | exercise ball |
| Hug Knees To Chest | `Hug_Knees_To_Chest` | lower back | Not specified |
| Iliotibial Tract-SMR | `Iliotibial_Tract-SMR` | abductors | foam roll |
| Inchworm | `Inchworm` | hamstrings | body only |
| Intermediate Groin Stretch | `Intermediate_Groin_Stretch` | hamstrings | other |
| Intermediate Hip Flexor and Quad Stretch | `Intermediate_Hip_Flexor_and_Quad_Stretch` | quadriceps | other |
| Iron Crosses (stretch) | `Iron_Crosses_stretch` | quadriceps | Not specified |
| IT Band and Glute Stretch | `IT_Band_and_Glute_Stretch` | abductors | other |
| Knee Across The Body | `Knee_Across_The_Body` | glutes | Not specified |
| Knee Circles | `Knee_Circles` | calves | body only |
| Kneeling Forearm Stretch | `Kneeling_Forearm_Stretch` | forearms | Not specified |
| Kneeling Hip Flexor | `Kneeling_Hip_Flexor` | quadriceps | Not specified |
| Latissimus Dorsi-SMR | `Latissimus_Dorsi-SMR` | lats | foam roll |
| Leg-Up Hamstring Stretch | `Leg-Up_Hamstring_Stretch` | hamstrings | Not specified |
| Looking At Ceiling | `Looking_At_Ceiling` | quadriceps | Not specified |
| Lower Back Curl | `Lower_Back_Curl` | abdominals | body only |
| Lower Back-SMR | `Lower_Back-SMR` | lower back | foam roll |
| Lying Bent Leg Groin | `Lying_Bent_Leg_Groin` | adductors | other |
| Lying Crossover | `Lying_Crossover` | abductors | body only |
| Lying Glute | `Lying_Glute` | glutes | body only |
| Lying Hamstring | `Lying_Hamstring` | hamstrings | other |
| Lying Prone Quadriceps | `Lying_Prone_Quadriceps` | quadriceps | body only |
| Middle Back Stretch | `Middle_Back_Stretch` | middle back | Not specified |
| Neck-SMR | `Neck-SMR` | neck | other |
| On Your Side Quad Stretch | `On_Your_Side_Quad_Stretch` | quadriceps | Not specified |
| On-Your-Back Quad Stretch | `On-Your-Back_Quad_Stretch` | quadriceps | other |
| One Arm Against Wall | `One_Arm_Against_Wall` | lats | Not specified |
| One Half Locust | `One_Half_Locust` | quadriceps | Not specified |
| One Handed Hang | `One_Handed_Hang` | lats | other |
| One Knee To Chest | `One_Knee_To_Chest` | glutes | Not specified |
| Overhead Lat | `Overhead_Lat` | lats | other |
| Overhead Stretch | `Overhead_Stretch` | abdominals | Not specified |
| Overhead Triceps | `Overhead_Triceps` | triceps | body only |
| Pelvic Tilt Into Bridge | `Pelvic_Tilt_Into_Bridge` | lower back | Not specified |
| Peroneals Stretch | `Peroneals_Stretch` | calves | other |
| Peroneals-SMR | `Peroneals-SMR` | calves | foam roll |
| Piriformis-SMR | `Piriformis-SMR` | glutes | foam roll |
| Posterior Tibialis Stretch | `Posterior_Tibialis_Stretch` | calves | other |
| Pyramid | `Pyramid` | lower back | exercise ball |
| Quad Stretch | `Quad_Stretch` | quadriceps | other |
| Quadriceps-SMR | `Quadriceps-SMR` | quadriceps | foam roll |
| Rear Leg Raises | `Rear_Leg_Raises` | quadriceps | body only |
| Rhomboids-SMR | `Rhomboids-SMR` | middle back | foam roll |
| Round The World Shoulder Stretch | `Round_The_World_Shoulder_Stretch` | shoulders | other |
| Runner's Stretch | `Runners_Stretch` | hamstrings | Not specified |
| Scissor Kick | `Scissor_Kick` | abdominals | body only |
| Seated Biceps | `Seated_Biceps` | biceps | body only |
| Seated Calf Stretch | `Seated_Calf_Stretch` | calves | Not specified |
| Seated Floor Hamstring Stretch | `Seated_Floor_Hamstring_Stretch` | hamstrings | Not specified |
| Seated Front Deltoid | `Seated_Front_Deltoid` | shoulders | body only |
| Seated Glute | `Seated_Glute` | glutes | body only |
| Seated Hamstring | `Seated_Hamstring` | hamstrings | Not specified |
| Seated Hamstring and Calf Stretch | `Seated_Hamstring_and_Calf_Stretch` | hamstrings | other |
| Seated Overhead Stretch | `Seated_Overhead_Stretch` | abdominals | Not specified |
| Shoulder Circles | `Shoulder_Circles` | shoulders | Not specified |
| Shoulder Raise | `Shoulder_Raise` | shoulders | Not specified |
| Shoulder Stretch | `Shoulder_Stretch` | shoulders | Not specified |
| Side Leg Raises | `Side_Leg_Raises` | adductors | body only |
| Side Lying Groin Stretch | `Side_Lying_Groin_Stretch` | adductors | Not specified |
| Side Neck Stretch | `Side_Neck_Stretch` | neck | Not specified |
| Side Wrist Pull | `Side_Wrist_Pull` | shoulders | Not specified |
| Side-Lying Floor Stretch | `Side-Lying_Floor_Stretch` | lats | Not specified |
| Sit Squats | `Sit_Squats` | quadriceps | Not specified |
| Spinal Stretch | `Spinal_Stretch` | middle back | Not specified |
| Standing Biceps Stretch | `Standing_Biceps_Stretch` | biceps | other |
| Standing Elevated Quad Stretch | `Standing_Elevated_Quad_Stretch` | quadriceps | other |
| Standing Gastrocnemius Calf Stretch | `Standing_Gastrocnemius_Calf_Stretch` | calves | Not specified |
| Standing Hamstring and Calf Stretch | `Standing_Hamstring_and_Calf_Stretch` | hamstrings | other |
| Standing Hip Circles | `Standing_Hip_Circles` | abductors | body only |
| Standing Hip Flexors | `Standing_Hip_Flexors` | quadriceps | Not specified |
| Standing Lateral Stretch | `Standing_Lateral_Stretch` | abdominals | Not specified |
| Standing Pelvic Tilt | `Standing_Pelvic_Tilt` | lower back | Not specified |
| Standing Soleus And Achilles Stretch | `Standing_Soleus_And_Achilles_Stretch` | calves | Not specified |
| Standing Toe Touches | `Standing_Toe_Touches` | hamstrings | Not specified |
| Stomach Vacuum | `Stomach_Vacuum` | abdominals | body only |
| Superman | `Superman` | lower back | body only |
| The Straddle | `The_Straddle` | hamstrings | Not specified |
| Toe Touchers | `Toe_Touchers` | abdominals | body only |
| Torso Rotation | `Torso_Rotation` | abdominals | exercise ball |
| Tricep Side Stretch | `Tricep_Side_Stretch` | triceps | Not specified |
| Triceps Stretch | `Triceps_Stretch` | triceps | Not specified |
| Upper Back Stretch | `Upper_Back_Stretch` | middle back | Not specified |
| Upper Back-Leg Grab | `Upper_Back-Leg_Grab` | hamstrings | Not specified |
| Upward Stretch | `Upward_Stretch` | shoulders | Not specified |
| Windmills | `Windmills` | abductors | Not specified |
| World's Greatest Stretch | `Worlds_Greatest_Stretch` | hamstrings | Not specified |
| Wrist Circles | `Wrist_Circles` | forearms | body only |

## strongman (21)

| Ejercicio | ID de origen | Musculos principales | Equipo |
|---|---|---|---|
| Atlas Stone Trainer | `Atlas_Stone_Trainer` | lower back | other |
| Atlas Stones | `Atlas_Stones` | lower back | other |
| Axle Deadlift | `Axle_Deadlift` | lower back | other |
| Backward Drag | `Backward_Drag` | quadriceps | other |
| Bear Crawl Sled Drags | `Bear_Crawl_Sled_Drags` | quadriceps | other |
| Car Deadlift | `Car_Deadlift` | quadriceps | other |
| Circus Bell | `Circus_Bell` | shoulders | other |
| Conan's Wheel | `Conans_Wheel` | quadriceps | other |
| Crucifix | `Crucifix` | shoulders | other |
| Farmer's Walk | `Farmers_Walk` | forearms | other |
| Forward Drag with Press | `Forward_Drag_with_Press` | chest | other |
| Keg Load | `Keg_Load` | lower back | other |
| Log Lift | `Log_Lift` | shoulders | other |
| Power Stairs | `Power_Stairs` | hamstrings | other |
| Rickshaw Carry | `Rickshaw_Carry` | forearms | other |
| Rickshaw Deadlift | `Rickshaw_Deadlift` | quadriceps | other |
| Sandbag Load | `Sandbag_Load` | quadriceps | other |
| Sled Drag - Harness | `Sled_Drag_-_Harness` | quadriceps | other |
| Sled Push | `Sled_Push` | quadriceps | other |
| Tire Flip | `Tire_Flip` | quadriceps | other |
| Yoke Walk | `Yoke_Walk` | quadriceps | other |
