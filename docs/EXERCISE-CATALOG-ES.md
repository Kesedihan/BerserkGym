# Catálogo de ejercicios: nombres en español

Lista de revisión de los 1,324 ejercicios incluidos en `backend/src/main/resources/data/exercise-catalog.ndjson`.
La columna **Nombre propuesto** es el texto que muestra la aplicación; el nombre original se incluye solo como referencia.
Se conservaron los identificadores para no romper rutinas ni registros existentes. Esta lista es una copia de revisión:
los cambios definitivos deben aplicarse también en el campo `nameEs` del NDJSON.

## Asociación muscular usada por los rangos

El catálogo asigna cada ejercicio al músculo principal indicado por su objetivo, no solo por la categoría amplia del ejercicio.
Así, Hip Thrust (0058 y 3236) y Peso muerto con barra (0032) se registran en glúteos; el peso muerto con pierna recta (0116),
cuyo objetivo principal son los isquiotibiales, se registra en ese grupo. Aductores, abductores y cuello tienen grupos de
rango específicos; los 1.324 ejercicios se validan para evitar asociaciones genéricas a brazos o piernas. Al iniciar el
backend, los grupos de los ejercicios del catálogo se sincronizan con estas asociaciones para corregir registros importados
anteriormente. Cardio permanece fuera de los rangos musculares.

## Pecho (163)

| ID | Nombre propuesto | Nombre original |
|---|---|---|
| 1285 | Apertura a un brazo con mancuerna en banco | dumbbell one arm bench fly |
| 1288 | Apertura a un brazo con mancuerna sobre pelota de estabilidad | dumbbell one arm fly on exercise ball |
| 1263 | Apertura a un brazo en polea sobre pelota de estabilidad | cable one arm fly on exercise ball |
| 1292 | Apertura a una pierna sobre pelota de estabilidad con mancuerna | dumbbell one leg fly on exercise ball |
| 3234 | Apertura alto con mancuernas | hyght dumbbell fly |
| 0179 | Apertura baja en polea | cable low fly |
| 0307 | Apertura con giro y declinado con mancuernas | dumbbell decline twist fly |
| 0308 | Apertura con mancuernas | dumbbell fly |
| 1277 | Apertura con mancuernas sobre una pelota de ejercicios | dumbbell fly on exercise ball |
| 0302 | Apertura de declinado con mancuernas | dumbbell decline fly |
| 1286 | Apertura de pecho a un brazo sobre pelota de estabilidad con mancuerna | dumbbell one arm chest fly on exercise ball |
| 0227 | Apertura de pie en polea | cable standing fly |
| 0458 | Apertura de piso (con barra) | floor fly (with barbell) |
| 1262 | Apertura declinada de pecho a un brazo en polea | cable one arm decline chest fly |
| 0158 | Apertura declinada en polea | cable decline fly |
| 1264 | Apertura inclinada a un brazo en polea sobre pelota de estabilidad | cable one arm incline fly on exercise ball |
| 1278 | Apertura inclinada con mancuernas sobre una pelota de ejercicios | dumbbell incline fly on exercise ball |
| 0171 | Apertura inclinada en polea | cable incline fly |
| 0170 | Apertura inclinada en polea sobre pelota de estabilidad | cable incline fly (on stability ball) |
| 0319 | Apertura inclinado con mancuernas | dumbbell incline fly |
| 0188 | Apertura media en polea | cable middle fly |
| 0331 | Apertura torcidas inclinadas con mancuernas | dumbbell incline twisted flyes |
| 0185 | Apertura tumbado en polea | cable lying fly |
| 0596 | Aperturas sentado en máquina | lever seated fly |
| 1297 | Compresión isométrica del pecho | isometric chest squeeze |
| 1270 | Cruces de cables en la parte superior del pecho | cable upper chest crossovers |
| 1269 | Cruces de polea de pie con brazos extendidos | cable standing up straight crossovers |
| 0316 | Cría inclinada con mancuernas | dumbbell incline breeding |
| 1276 | Declinado con mancuernas con un brazo | dumbbell decline one arm fly |
| 0759 | Elevaciones de hombros inclinadas con Smith | smith incline shoulder raises |
| 0050 | Elevación de hombros inclinada con barra | barbell incline shoulder raise |
| 0328 | Elevación de hombros inclinada con mancuernas | dumbbell incline shoulder raise |
| 0040 | Elevación frontal con barra y pullover | barbell front raise and pullover |
| 1307 | Empujar hacia arriba la pelota bosu | push up on bosu ball |
| 1689 | Empujar y tirar del peso corporal | push and pull bodyweight |
| 1303 | Empuje de pecho con balón medicinal desde una posición de 3 puntos | medicine ball chest push from 3 point stance |
| 1312 | Empuje de pecho con balón medicinal y liberación de carrera | medicine ball chest push with run release |
| 1304 | Empuje en el pecho con balón medicinal respuesta múltiple | medicine ball chest push multiple response |
| 1305 | Empuje en el pecho con balón medicinal y respuesta única | medicine ball chest push single response |
| 1716 | Estiramiento asistido del pectoral mayor sentado con balón de estabilidad | assisted seated pectoralis major stretch with stability ball |
| 1272 | Estiramiento de pecho con pelota de ejercicios | chest stretch with exercise ball |
| 1259 | Estiramiento del pecho detrás de la cabeza | behind head chest stretch |
| 1271 | Estiramiento del pecho y la parte delantera del hombro | chest and front of shoulder stretch |
| 1167 | Estiramiento dinámico del pecho | dynamic chest stretch (male) |
| 1294 | Extensión de cadera con mancuernas en una pelota de ejercicios | dumbbell pullover hip extension on exercise ball |
| 0662 | Flexiones | push-up |
| 0659 | Flexiones (pared) | push-up (wall) |
| 0653 | Flexiones (pelota bosu) | push-up (bosu ball) |
| 0655 | Flexiones (sobre una pelota de estabilidad) | push-up (on stability ball) |
| 0656 | Flexiones (sobre una pelota de estabilidad) | push-up (on stability ball) |
| 0258 | Flexiones de reloj | clock push-up |
| 1274 | Flexiones profundas | deep push up |
| 0658 | Flexión (pared) v.2 | push-up (wall) v. 2 |
| 1310 | Flexión con caída ponderada | weighted drop push up |
| 0494 | Flexión de agarre inverso inclinado | incline reverse grip push-up |
| 3294 | Flexión de brazos arquera | archer push up |
| 1311 | Flexión de brazos con agarre amplio | wide hand push up |
| 1275 | Flexión de brazos con despegue | drop push up |
| 1273 | Flexión de brazos con palmada | clap push up |
| 0699 | Flexión de brazos con toque de hombros | shoulder tap push-up |
| 3216 | Flexión de brazos con toque de pecho | chest tap push-up (male) |
| 0725 | Flexión de brazos con un solo brazo | single arm push-up |
| 0666 | Flexión de brazos con una mano | raise single arm push-up |
| 3211 | Flexión de brazos de rodillas | kneeling push-up (male) |
| 3145 | Flexión de brazos plus | push-up plus |
| 0663 | Flexión de brazos sobre balón medicinal | push-up medicine ball |
| 3021 | Flexión de escápula | scapula push-up |
| 3327 | Flexión de plancha completa | full planche push-up |
| 0803 | Flexión de superman | superman push-up |
| 0279 | Flexión declinada | decline push-up |
| 1296 | Flexión en pica con pelota de estabilidad | exercise ball pike push up |
| 3011 | Flexión escapular inclinada | incline scapula push up |
| 3217 | Flexión hindú modificada | modified hindu push-up (male) |
| 0493 | Flexión inclinada | incline push-up |
| 3785 | Flexión inclinada (en caja) | incline push-up (on box) |
| 0492 | Flexión inclinada con salto en profundidad | incline push up depth jump |
| 1306 | Flexión pliométrica | plyo push up |
| 0545 | Flexión pliométrica con pesas rusas | kettlebell plyo push-up |
| 0806 | Flexión suspendida | suspended push-up |
| 3313 | Fondos con barra recta ponderada | weighted straight bar dip |
| 3288 | Fondos coreanos | korean dips |
| 2364 | Fondos de pecho con agarre amplio asistido (de rodillas) | assisted wide-grip chest dip (kneeling) |
| 2363 | Fondos de pecho con agarre ancho en barras paralelas altas | wide-grip chest dip on high parallel bars |
| 0251 | Fondos para pecho | chest dip |
| 0009 | Fondos para pecho asistidos de rodillas | assisted chest dip (kneeling) |
| 2462 | Fondos para pecho en barra recta | chest dip on straight bar |
| 1430 | Fondos para pecho en jaula de dominadas | chest dip (on dip-pull-up cage) |
| 1279 | Inclinación con mancuernas con un brazo | dumbbell incline one arm fly |
| 1280 | Inclinación con mancuernas y un brazo sobre una pelota de ejercicios | dumbbell incline one arm fly on exercise ball |
| 1282 | Inclinación con mancuernas, presión con un brazo sobre una pelota de ejercicios | dumbbell incline one arm press on exercise ball |
| 0191 | Inclinación lateral a un brazo en polea | cable one arm lateral bent-over |
| 0500 | Limpiaparabrisas isométricos | isometric wipers |
| 2139 | Manos en bicicleta | hands bike |
| 1302 | Pase de pecho con balón medicinal | medicine ball chest pass |
| 0531 | Pesas rusas de rango extendido, press con un brazo en el suelo | kettlebell extended range one arm press on floor |
| 0343 | Press a un brazo tumbado con mancuerna | dumbbell lying one arm press |
| 3545 | Press alternativo inclinado con mancuernas | dumbbell incline alternate press |
| 0519 | Press alterno con pesas rusas en el suelo | kettlebell alternating press on floor |
| 0122 | Press banca con agarre amplio y barra | barbell wide bench press |
| 1308 | Press banca con agarre ancho smith | smith wide grip bench press |
| 1626 | Press banca con agarre cerrado y declinado inverso en máquina Smith | smith machine reverse decline close grip bench press |
| 1258 | Press banca con agarre inverso ancho y barra | barbell wide reverse grip bench press |
| 1256 | Press banca con agarre inverso y barra | barbell reverse grip decline bench press |
| 1254 | Press banca con banda elástica | band bench press |
| 0025 | Press banca con barra | barbell bench press |
| 0289 | Press banca con mancuernas | dumbbell bench press |
| 0301 | Press banca con mancuernas | dumbbell decline bench press |
| 0151 | Press banca con polea | cable bench press |
| 1309 | Press banca declinado con agarre ancho smith | smith wide grip decline bench press |
| 0033 | Press banca declinado con barra | barbell decline bench press |
| 0753 | Press banca declinado de smith | smith decline bench press |
| 1257 | Press banca inclinado con agarre inverso con barra | barbell reverse grip incline bench press |
| 0047 | Press banca inclinado con barra | barbell incline bench press |
| 0314 | Press banca inclinado con mancuernas | dumbbell incline bench press |
| 0169 | Press banca inclinado con polea | cable incline bench press |
| 0757 | Press banca inclinado smith | smith incline bench press |
| 1624 | Press banca inverso con mancuernas | dumbbell reverse bench press |
| 0748 | Press banca smith | smith bench press |
| 1622 | Press con agarre inverso con un brazo y mancuernas | dumbbell one arm reverse grip press |
| 0342 | Press con mancuernas acostado con un brazo v. 2 | dumbbell lying one arm press v. 2 |
| 1290 | Press con mancuernas con un brazo sobre una pelota de ejercicios | dumbbell one arm press on exercise ball |
| 1293 | Press con mancuernas sobre una pelota de ejercicio | dumbbell press on exercise ball |
| 1267 | Press con polea con un brazo sobre una pelota de ejercicios | cable one arm press on exercise ball |
| 1260 | Press con polea en declinado con un brazo | cable decline one arm press |
| 1281 | Press con un brazo inclinado con mancuernas | dumbbell incline one arm press |
| 0303 | Press de martillo con mancuernas | dumbbell decline hammer press |
| 0340 | Press de martillo con mancuernas | dumbbell lying hammer press |
| 0321 | Press de martillo inclinado con mancuernas | dumbbell incline hammer press |
| 1287 | Press de pecho con mancuernas y un brazo inclinado | dumbbell one arm decline chest press |
| 2144 | Press de pecho con polea sentado | cable seated chest press |
| 0989 | Press de pecho con torsión a un brazo y banda elástica | band one arm twisting chest press |
| 1300 | Press de pecho declinado en máquina | lever decline chest press |
| 0576 | Press de pecho en máquina | lever chest press |
| 0577 | Press de pecho en máquina | lever chest press |
| 3758 | Press de pecho en máquina | lever standing chest press |
| 1289 | Press de pecho inclinado con un brazo y mancuernas | dumbbell one arm incline chest press |
| 1299 | Press de pecho inclinado en máquina | lever incline chest press |
| 1479 | Press de pecho inclinado en máquina v.2 | lever incline chest press v. 2 |
| 1301 | Press de pecho interior con máquina | machine inner chest press |
| 3124 | Press de pecho sentado con banda elástica de resistencia | resistance band seated chest press |
| 1268 | Press de polea sobre pelota de ejercicio | cable press on exercise ball |
| 1298 | Press de suelo con un brazo y pesas rusas | kettlebell one arm floor press |
| 0754 | Press declinado con agarre inverso de Smith | smith decline reverse-grip press |
| 0036 | Press declinado con barra y agarre ancho | barbell decline wide-grip press |
| 1261 | Press declinado con polea | cable decline press |
| 0045 | Press Guillotina con barra | barbell guillotine bench press |
| 1283 | Press inclinada con mancuernas sobre una pelota de ejercicios | dumbbell incline press on exercise ball |
| 1266 | Press inclinada con un brazo sobre una pelota de ejercicio | cable one arm incline press on exercise ball |
| 0758 | Press inclinado con agarre inverso smith | smith incline reverse-grip press |
| 0324 | Press inclinado con la palma hacia adentro con mancuernas | dumbbell incline palm-in press |
| 1265 | Press inclinado con un brazo con polea | cable one arm incline press |
| 0764 | Press Smith con agarre inverso | smith reverse-grip press |
| 0856 | Press svend ponderado | weighted svend press |
| 0375 | Pullover con mancuernas | dumbbell pullover |
| 1291 | Pullover con mancuernas de un brazo sobre una pelota de ejercicios | dumbbell one arm pullover on exercise ball |
| 1284 | Pullover con mancuernas sobre una pelota de ejercicio | dumbbell lying pullover on exercise ball |
| 1295 | Pullover con mancuernas sobre una pelota de ejercicio | dumbbell pullover on exercise ball |
| 0433 | Pullover con mancuernas y brazos rectos | dumbbell straight arm pullover |
| 1255 | Pullover declinado con barra | barbell decline pullover |
| 0288 | Pullover en arco con mancuerna | dumbbell around pullover |
| 2209 | Retractor depresor flexor de hombro con una sola pierna sentado sobre rodillos | roller seated single leg shoulder flexor depresor retractor |
| 2203 | Retractor depresor flexor de hombro sentado con rodillo | roller seated shoulder flexor depresor retractor |
| 0155 | Variación de cruce de cables | cable cross-over variation |

## Espalda (203)

| ID | Nombre propuesto | Nombre original |
|---|---|---|
| 1338 | Abrazo de pelota de ejercicio | exercise ball hug |
| 3669 | Arquero de pie | standing archer |
| 3292 | Ascensor | elevator |
| 1353 | Atrapar el balón medicinal y lanzarlo por encima de la cabeza | medicine ball catch and overhead throw |
| 3297 | Back Lever | back lever |
| 1330 | Banco inclinado con agarre inverso y mancuernas, remo con un brazo | dumbbell reverse grip incline bench one arm row |
| 1352 | Curl de espalda baja | lower back curl |
| 0304 | Declinación con mancuernas y encogimiento de hombros v.2 | dumbbell decline shrug v. 2 |
| 3304 | Despellejar al gato | skin the cat |
| 3290 | Dominada a una mano con lastre | weighted one hand pull up |
| 3293 | Dominada arquera | archer pull up |
| 0017 | Dominada asistida | assisted pull-up |
| 0651 | Dominada con agarre neutro | pull up (neutral grip) |
| 3418 | Dominada en L | l-pull-up |
| 0572 | Dominada supina asistida en máquina | lever assisted chin-up |
| 0652 | Dominadas | pull-up |
| 1326 | Dominadas | chin-up |
| 0253 | Dominadas (agarre paralelo estrecho) | chin-ups (narrow parallel grip) |
| 0970 | Dominadas asistidas por banda elástica | band assisted pull-up |
| 1429 | Dominadas con agarre ancho | wide grip pull-up |
| 1327 | Dominadas con agarre cerrado | close grip chin-up |
| 2987 | Dominadas con agarre cerrado y peso en jaula de fondos | weighted close grip chin-up on dip cage |
| 1763 | Dominadas con agarre en los hombros | shoulder grip pull-up |
| 0674 | Dominadas con agarre inverso | reverse grip pull-up |
| 0627 | Dominadas con agarre mixto | mixed grip chin-up |
| 0841 | Dominadas con peso | weighted pull-up |
| 0638 | Dominadas con un brazo | one arm chin-up |
| 1431 | Dominadas de pie asistidas | assisted standing chin-up |
| 1432 | Dominadas de pie asistidas | assisted standing pull-up |
| 3019 | Dominadas en banco | bench pull-ups |
| 0688 | Dominadas escapulares | scapular pull-up |
| 0015 | Dominadas paralelas asistidas con agarre cerrado | assisted parallel close grip pull-up |
| 0670 | Dominadas traseras | rear pull-up |
| 1367 | Dominadas traseras con agarre ancho | wide grip rear pull-up |
| 1342 | Ejercicio con pelota acostada de lado y estiramiento lateral | exercise ball lying side lat stretch |
| 1339 | Ejercicio de estiramiento lateral con pelota | exercise ball lat stretch |
| 1334 | Ejercicio de extensión de espalda con pelota con las manos detrás de la cabeza | exercise ball back extension with hands behind head |
| 1772 | Elevación de codo - flexión inversa | elbow lift - reverse push-up |
| 1343 | Elevación de piernas propensa a la pelota | exercise ball prone leg raise |
| 0220 | Encogimiento de hombros | cable shrug |
| 0604 | Encogimiento de hombros | lever shrug |
| 1018 | Encogimiento de hombros con banda elástica | band shrug |
| 0095 | Encogimiento de hombros con barra | barbell shrug |
| 0305 | Encogimiento de hombros con mancuernas | dumbbell decline shrug |
| 0406 | Encogimiento de hombros con mancuernas | dumbbell shrug |
| 0746 | Encogimiento de hombros de Smith | smith back shrug |
| 0767 | Encogimiento de hombros de smith | smith shrug |
| 0329 | Encogimiento de hombros inclinado con mancuernas | dumbbell incline shrug |
| 0580 | Encogimiento de hombros sin agarre en máquina | lever gripless shrug |
| 1439 | Encogimiento de hombros sin agarre en máquina v.2 | lever gripless shrug v. 2 |
| 0680 | Escalada de cuerda | rope climb |
| 1362 | Esfinge | sphinx |
| 2208 | Estiramiento de espalda con rodillo | roller back stretch |
| 1363 | Estiramiento de la columna | spine stretch |
| 1341 | Estiramiento de la espalda baja con pelota de ejercicio (pirámide) | exercise ball lower back stretch (pyramid) |
| 0690 | Estiramiento de la espalda baja sentado | seated lower back stretch |
| 1365 | Estiramiento de la parte superior de la espalda | upper back stretch |
| 1405 | Estiramiento de pecho y espalda | back pec stretch |
| 1358 | Estiramiento del suelo acostado de lado | side lying floor stretch |
| 2207 | Estiramiento lateral con rodillo | roller side lat stretch |
| 0794 | Estiramiento lateral de pie | standing lateral stretch |
| 1346 | Estiramiento lateral de rodillas | kneeling lat stretch |
| 1314 | Extensión de espalda con pelota de ejercicio | back extension on exercise ball |
| 1333 | Extensión de espalda con pelota de ejercicio con brazos extendidos | exercise ball back extension with arms extended |
| 1335 | Extensión de espalda con pelota de ejercicio con las rodillas separadas del suelo | exercise ball back extension with knees off ground |
| 1336 | Extensión de espalda con pelota de ejercicio con rotación | exercise ball back extension with rotation |
| 0573 | Extensión de espalda en máquina | lever back extension |
| 0199 | Flexión con polea (brazo recto) v.2 | cable pushdown (straight arm) v. 2 |
| 0172 | Flexión inclinada con polea | cable incline pushdown |
| 3012 | Fondos de escápula | scapula dips |
| 3295 | Front Lever (repeticiones) | front lever reps |
| 0466 | Gironda esternón barbilla | gironda sternum chin |
| 1354 | Golpe por encima de la cabeza con balón medicinal | medicine ball overhead slam |
| 0489 | Hiperextensión | hyperextension |
| 0488 | Hiperextensión (en banco) | hyperextension (on bench) |
| 0835 | Hiperextensión con peso (sobre una pelota de estabilidad) | weighted hyperextension (on stability ball) |
| 3541 | Inclinación con mancuernas y elevación | dumbbell incline y-raise |
| 1364 | Inclinación pélvica de pie | standing pelvic tilt |
| 0983 | Jalón a un brazo de rodillas con banda elástica | band kneeling one arm pulldown |
| 2330 | Jalón al pecho en polea con recorrido completo | cable lat pulldown full range of motion |
| 0974 | Jalón con agarre cerrado y banda elástica | band close-grip pulldown |
| 3117 | Jalón con agarre cerrado y banda elástica | band fixed back close grip pulldown |
| 1013 | Jalón con agarre supino y banda elástica | band underhand pulldown |
| 3116 | Jalón con agarre supino y banda elástica | band fixed back underhand pulldown |
| 0198 | Jalón con polea | cable pulldown |
| 0197 | Jalón con polea (barra dorsal profesional) | cable pulldown (pro lat bar) |
| 0245 | Jalón con polea por debajo | cable underhand pulldown |
| 0238 | Jalón con polea y brazo recto | cable straight arm pulldown |
| 0237 | Jalón con polea y brazo recto (con cuerda) | cable straight arm pulldown (with rope) |
| 3563 | Jalón con un brazo con polea | cable one arm pulldown |
| 0579 | Jalón frontal en máquina | lever front pulldown |
| 0007 | Jalón lateral alterno | alternate lateral pulldown |
| 0818 | Jalón lateral con agarre paralelo y doble mango | twin handle parallel grip lat pulldown |
| 0150 | Jalón lateral con barra de polea | cable bar lateral pulldown |
| 0177 | Jalón lateral con polea (con sujeción de cuerda) | cable lateral pulldown (with rope attachment) |
| 2616 | Jalón lateral con polea con barra en v | cable lateral pulldown with v-bar |
| 0153 | Jalón lateral cruzado con polea | cable cross-over lateral pulldown |
| 2736 | Jalón lateral en máquina con agarre supino | lever reverse grip lateral pulldown |
| 1347 | Jalón lateral unilateral con agarre amplio en máquina | lever one arm lateral wide pulldown |
| 0678 | Jalón rocoso | rocky pull-up pulldown |
| 1325 | Jalón tras nuca con agarre amplio en polea | cable wide grip rear pulldown behind neck |
| 0205 | Jalón trasero con polea | cable rear pulldown |
| 0558 | Levantar los músculos | kipping muscle up |
| 0720 | Mentón de lado a lado | side-to-side chin |
| 3286 | Muscle-up con lastre | weighted muscle up |
| 3312 | Muscle-up en barra con lastre | weighted muscle up (on bar) |
| 0673 | Máquina de agarre inverso jalón lateral | reverse grip machine lat pulldown |
| 0631 | Músculo hacia arriba | muscle up |
| 1332 | Pelota de ejercicio alternando brazos hacia arriba | exercise ball alternating arm ups |
| 1366 | Perro boca arriba | upward facing dog |
| 3156 | Peso corporal de pie con agarre cerrado y remo con un brazo | bodyweight standing close-grip one arm row |
| 1010 | Peso muerto con pierna recta y banda elástica | band straight leg deadlift |
| 3664 | Plancha lateral con mancuerna y apertura posterior | dumbbell side plank with rear fly |
| 0609 | Puente de londres | london bridge |
| 0073 | Pullover con barra | barbell pullover |
| 0022 | Pullover con barra para presionar | barbell pullover to press |
| 1316 | Pullover con brazo doblado con barra | barbell bent arm pullover |
| 3010 | Pullover con brazos doblados y barra ez | ez bar lying bent arms pullover |
| 0037 | Pullover declinado con agarre amplio y barra | barbell decline wide-grip pullover |
| 0034 | Pullover declinado con brazos flexionados y barra | barbell decline bent arm pullover |
| 2285 | Pullover en máquina | lever pullover |
| 0184 | Pullover en polea tumbado con cuerda | cable lying extension pullover (with rope attachment) |
| 3162 | Remo a un brazo de pie con peso corporal | bodyweight standing one arm row |
| 0522 | Remo alternado con pesas rusas | kettlebell alternating row |
| 0193 | Remo alto a un brazo en polea, de rodillas | cable one arm straight back high row (kneeling) |
| 0167 | Remo alto con polea (de rodillas) | cable high row (kneeling) |
| 0581 | Remo alto en máquina | lever high row |
| 1324 | Remo alto en polea | cable upper row |
| 1356 | Remo alto lateral unilateral en máquina | lever one arm lateral high row |
| 0208 | Remo alto sentado con agarre supino en polea | cable reverse-grip straight back seated high row |
| 0213 | Remo alto sentado con barra en V | cable seated high row (v-bar) |
| 0988 | Remo bajo de pie a un brazo con banda elástica | band one arm standing low row |
| 0218 | Remo con agarre ancho sentado con polea | cable seated wide-grip row |
| 0160 | Remo con agarre ancho sentado en el suelo con polea | cable floor seated wide-grip row |
| 3158 | Remo con agarre cerrado y de pie con peso corporal | bodyweight standing close-grip row |
| 0761 | Remo con agarre estrecho en máquina Smith | smith narrow row |
| 2327 | Remo con agarre inverso con mancuernas | dumbbell reverse grip row (female) |
| 1349 | Remo con barra en T inversa en máquina | lever reverse t-bar row |
| 1345 | Remo con dos brazos con pesas rusas | kettlebell two arm row |
| 1331 | Remo con dos mancuernas en banco inclinado y agarre supino | dumbbell reverse grip incline bench two arm row |
| 1328 | Remo con mancuernas acostado en deltoides posterioress | dumbbell lying rear delt row |
| 1329 | Remo con palma rotatoria inclinada con mancuernas | dumbbell palm rotational bent over row |
| 3161 | Remo con peso corporal de pie con un brazo (con toalla) | bodyweight standing one arm row (with towel) |
| 1773 | Remo con toalla a un brazo | one arm towel row |
| 0541 | Remo con un brazo con pesas rusas | kettlebell one arm row |
| 1360 | Remo con un brazo de Smith | smith one arm row |
| 3166 | Remo de pie con peso corporal | bodyweight standing row |
| 3165 | Remo de pie con peso corporal (con toalla) | bodyweight standing row (with towel) |
| 0234 | Remo de pie con polea (barra en V) | cable standing row (v-bar) |
| 1317 | Remo en banco inclinado con agarre inverso y barra | barbell reverse grip incline bench row |
| 1318 | Remo en banco inclinado con polea | cable incline bench row |
| 1322 | Remo en banco inclinado con polea y cuerda | cable rope extension incline bench row |
| 3168 | Remo en cuclillas con peso corporal | bodyweight squatting row |
| 2464 | Remo en kayak polea thibaudeau | cable thibaudeau kayak row |
| 3167 | Remo en sentadilla con peso corporal y toalla | bodyweight squatting row (with towel) |
| 1717 | Remo en sentadilla con polea (con accesorio de cuerda) | cable squat row (with rope attachment) |
| 1351 | Remo en T con agarre supino en máquina | lever t-bar reverse grip row |
| 0606 | Remo en T en máquina | lever t bar row |
| 0236 | Remo giratorio con polea (barra en V) | cable standing twist row (v-bar) |
| 0064 | Remo inclinado a un brazo con barra | barbell one arm bent over row |
| 0189 | Remo inclinado a un brazo en polea | cable one arm bent over row |
| 1361 | Remo inclinado con agarre supino en máquina Smith | smith reverse grip bent over row |
| 0118 | Remo inclinado con agarre supino y barra | barbell reverse grip bent over row |
| 1344 | Remo inclinado con agarre supino y barra EZ | ez bar reverse grip bent over row |
| 0027 | Remo inclinado con barra | barbell bent over row |
| 0049 | Remo inclinado con barra | barbell incline row |
| 0293 | Remo inclinado con mancuerna | dumbbell bent over row |
| 0327 | Remo inclinado con mancuernas | dumbbell incline row |
| 0292 | Remo inclinado con un brazo y mancuernas | dumbbell one arm bent-over row |
| 0574 | Remo inclinado en máquina | lever bent over row |
| 3200 | Remo inclinado en máquina con barra en V | lever bent-over row with v-bar |
| 1359 | Remo inclinado en máquina Smith | smith bent over row |
| 0589 | Remo inclinado unilateral en máquina | lever one arm bent over row |
| 0499 | Remo invertido | inverted row |
| 0498 | Remo invertido con correas | inverted row with straps |
| 2300 | Remo invertido con rodillas flexionadas | inverted row bent knees |
| 2298 | Remo invertido en banco | inverted row on bench |
| 0497 | Remo invertido v.2 | inverted row v. 2 |
| 3017 | Remo pendlay con barra | barbell pendlay row |
| 0521 | Remo renegado alternante con pesas rusas | kettlebell alternating renegade row |
| 1319 | Remo rotacional con palma en polea | cable palm rotational row |
| 0214 | Remo sentado alterno a un brazo en polea | cable seated one arm alternate row |
| 0571 | Remo sentado alterno en máquina con agarre estrecho | lever alternating narrow grip seated row |
| 0180 | Remo sentado bajo con polea | cable low seated row |
| 0159 | Remo sentado con agarre ancho y polea declinada | cable decline seated wide-grip row |
| 0588 | Remo sentado con agarre estrecho en máquina | lever narrow grip seated row |
| 0990 | Remo sentado con banda elástica y torsión de un brazo | band one arm twisting seated row |
| 1323 | Remo sentado con cuerda en polea | cable rope seated row |
| 3144 | Remo sentado con espalda recta y banda elástica de resistencia | resistance band seated straight back row |
| 0861 | Remo sentado con polea | cable seated row |
| 0239 | Remo sentado con polea hacia atrás | cable straight back seated row |
| 1320 | Remo sentado cruzado con cuerda y polea | cable rope crossover seated row |
| 1321 | Remo sentado elevado con cuerda y polea | cable rope elevated seated row |
| 1350 | Remo sentado en máquina | lever seated row |
| 0808 | Remo suspendido | suspended row |
| 0248 | Remo tumbado con barra curvada | cambered bar lying row |
| 1313 | Remo unilateral en máquina | lever unilateral row |
| 1348 | Remo vertical con agarre supino en máquina | lever reverse grip vertical row |
| 1401 | Subida a pulso en barra vertical | muscle-up (on vertical bar) |
| 0548 | Sumo con pesas rusas de tiro alto | kettlebell sumo high pull |
| 0244 | Tirón de torsión de polea | cable twisting pull |
| 3231 | Toque de dos dedos | two toe touch (male) |
| 1355 | Un brazo contra la pared | one arm against wall |

## Hombros (143)

| ID | Nombre propuesto | Nombre original |
|---|---|---|
| 0154 | Apertura cruzada inversa en polea | cable cross-over revers fly |
| 0359 | Apertura inversa a un brazo con apoyo y mancuerna | dumbbell one arm reverse fly (with support) |
| 0993 | Apertura inversa con banda elástica | band reverse fly |
| 0225 | Apertura inversa cruzada alta de pie en polea | cable standing cross-over high reverse fly |
| 0602 | Apertura inversa sentado en máquina | lever seated reverse fly |
| 0601 | Apertura inversa sentado en máquina con agarre paralelo | lever seated reverse fly (parallel grip) |
| 0383 | Apertura inverso con mancuernas | dumbbell reverse fly |
| 0240 | Apertura invertida en posición supina con polea | cable supine reverse fly |
| 0378 | Apertura trasera con mancuernas | dumbbell rear fly |
| 0067 | Arrancada de un brazo con barra | barbell one arm snatch |
| 0542 | Arranque de un brazo con pesas rusas | kettlebell one arm snatch |
| 0844 | Brazo redondo con peso | weighted round arm |
| 0552 | Cargada con dos pesas rusas | kettlebell two arm clean |
| 0537 | Cargada y envíon a un brazo con pesa rusa | kettlebell one arm clean and jerk |
| 0332 | Cruz de hierro con mancuernas | dumbbell iron cross |
| 0529 | Doble arranque con pesas rusas | kettlebell double snatch |
| 0527 | Doble envíon con pesas rusas | kettlebell double jerk |
| 0415 | Elevación alterna de pie con mancuernas | dumbbell standing alternate raise |
| 0376 | Elevación con mancuernas | dumbbell raise |
| 0341 | Elevación de deltoides posterior tumbado a un brazo con mancuerna | dumbbell lying one arm deltoid rear |
| 0075 | Elevación de deltoides posteriores con barra | barbell rear delt raise |
| 2292 | Elevación de deltoides posteriores con mancuernas | dumbbell rear delt raise |
| 2470 | Elevación de deltoides posteriores tumbado en el suelo con mancuerna | dumbbell lying on floor rear delt raise |
| 0164 | Elevación de hombros frontal con polea | cable front shoulder raise |
| 3542 | Elevación en T inclinada con mancuernas | dumbbell incline t-raise |
| 1017 | Elevación en Y con banda elástica | band y-raise |
| 0387 | Elevación frontal alterna sentado con mancuernas | dumbbell seated alternate front raise |
| 0978 | Elevación frontal con banda elástica | band front raise |
| 0041 | Elevación frontal con barra | barbell front raise |
| 0107 | Elevación frontal con barra por encima de la cabeza | barbell standing front raise over head |
| 0310 | Elevación frontal con mancuernas | dumbbell front raise |
| 0419 | Elevación frontal con mancuernas por encima de la cabeza | dumbbell standing front raise above head |
| 0309 | Elevación frontal con mancuernas v.2 | dumbbell front raise v. 2 |
| 0834 | Elevación frontal con peso | weighted front raise |
| 0162 | Elevación frontal con polea | cable front raise |
| 0392 | Elevación frontal sentado con mancuernas | dumbbell seated front raise |
| 0161 | Elevación hacia adelante con polea | cable forward raise |
| 0325 | Elevación inclinada con mancuernas | dumbbell incline raise |
| 0334 | Elevación lateral con mancuernas | dumbbell lateral raise |
| 0335 | Elevación lateral con mancuernas hacia adelante | dumbbell lateral to front raise |
| 0311 | Elevación lateral con mancuernas llenas | dumbbell full can lateral raise |
| 3237 | Elevación lateral con minas terrestres | landmine lateral raise |
| 0178 | Elevación lateral con polea | cable lateral raise |
| 0355 | Elevación lateral de un brazo con mancuernas | dumbbell one arm lateral raise |
| 0356 | Elevación lateral de un brazo con mancuernas con apoyo | dumbbell one arm lateral raise with support |
| 0192 | Elevación lateral de un brazo con polea | cable one arm lateral raise |
| 2317 | Elevación lateral del brazo doblado sentado con mancuernas | dumbbell seated bent arm lateral raise |
| 0584 | Elevación lateral en máquina | lever lateral raise |
| 0977 | Elevación lateral frontal con banda elástica | band front lateral raise |
| 0345 | Elevación lateral posterior tumbado a un brazo con mancuerna | dumbbell lying one arm rear lateral raise |
| 0396 | Elevación lateral sentado con mancuernas | dumbbell seated lateral raise |
| 0395 | Elevación lateral sentado con mancuernas v.2 | dumbbell seated lateral raise v. 2 |
| 0380 | Elevación lateral trasera con mancuernas | dumbbell rear lateral raise |
| 0379 | Elevación lateral trasera con mancuernas (cabeza de apoyo) | dumbbell rear lateral raise (support head) |
| 0326 | Elevación lateral trasera inclinada con mancuernas | dumbbell incline rear lateral raise |
| 0215 | Elevación lateral trasera sentado con polea | cable seated rear lateral raise |
| 0348 | Elevación posterior tumbado con mancuernas | dumbbell lying rear lateral raise |
| 0538 | Envion con un brazo con pesa rusa | kettlebell one arm jerk |
| 0100 | Esquiador con barra | barbell skier |
| 0669 | Estiramiento del deltoides posteriores | rear deltoid stretch |
| 2271 | Gancho de izquierda. boxeo | left hook. boxing |
| 3546 | Hombro alterno sentado con mancuernas | dumbbell seated alternate shoulder |
| 0323 | Inclinación con mancuernas y elevación lateral de un brazo | dumbbell incline one arm lateral raise |
| 0408 | Lado con mancuernas acostado con una mano levantada | dumbbell side lying one hand raise |
| 0128 | Lucha contra cuerdas | battling ropes |
| 3641 | Paso de rodillas con peso y columpio | weighted kneeling step with swing |
| 0543 | Piernas de cena pirata con pesas rusas | kettlebell pirate supper legs |
| 0520 | Press alterna con pesas rusas | kettlebell alternating press |
| 0388 | Press alternativo sentado con mancuernas | dumbbell seated alternate press |
| 0445 | Press antigravedad con barra ez | ez barbell anti gravity press |
| 2137 | Press arnold con mancuernas | dumbbell arnold press |
| 0287 | Press arnold con mancuernas v.2 | dumbbell arnold press v. 2 |
| 0523 | Press Arnold con pesas rusas | kettlebell arnold press |
| 0290 | Press banca con mancuernas | dumbbell bench seated press |
| 0438 | Press banca con mancuernas | dumbbell w-press |
| 0426 | Press banca de pie con mancuernas | dumbbell standing overhead press |
| 0105 | Press bradford con barra de pie | barbell standing bradford press |
| 0087 | Press bradford rocky sentado con barra | barbell seated bradford rocky press |
| 1700 | Press con mancuernas | dumbbell push press |
| 0299 | Press cubano con mancuernas | dumbbell cuban press |
| 2136 | Press cubano con mancuernas v.2 | dumbbell cuban press v. 2 |
| 0547 | Press de balancín con pesas rusas | kettlebell seesaw press |
| 0528 | Press de doble empuje con pesas rusas | kettlebell double push press |
| 0414 | Press de hombros alternativo con mancuernas de pie | dumbbell standing alternate overhead press |
| 0148 | Press de hombros alterno con polea | cable alternate shoulder press |
| 0997 | Press de hombros con banda elástica | band shoulder press |
| 0219 | Press de hombros con polea | cable shoulder press |
| 1012 | Press de hombros con torsión de banda elástica | band twisting overhead press |
| 0361 | Press de hombros con un brazo y mancuernas | dumbbell one arm shoulder press |
| 0360 | Press de hombros con un brazo y mancuernas v.2 | dumbbell one arm shoulder press v. 2 |
| 0540 | Press de hombros con un brazo y pesas rusas | kettlebell one arm push press |
| 0603 | Press de hombros en máquina | lever shoulder press |
| 0869 | Press de hombros en máquina v.2 | lever shoulder press v. 2 |
| 2318 | Press de hombros en máquina v.3 | lever shoulder press v. 3 |
| 3122 | Press de hombros sentado con banda elástica de resistencia | resistance band seated shoulder press |
| 0091 | Press de hombros sentado con barra | barbell seated overhead press |
| 0405 | Press de hombros sentado con mancuernas | dumbbell seated shoulder press |
| 0404 | Press de hombros sentado con mancuernas (agarre paralelo) | dumbbell seated shoulder press (parallel grip) |
| 0765 | Press de hombros sentado smith | smith seated shoulder press |
| 0766 | Press de hombros smith | smith shoulder press |
| 0590 | Press de hombros unilateral en máquina | lever one arm shoulder press |
| 0424 | Press de pie a un brazo con agarre neutro y mancuerna | dumbbell standing one arm palm in press |
| 0427 | Press de pie con mancuernas y palmas enfrentadas | dumbbell standing palms in press |
| 0788 | Press de pie detrás del cuello | standing behind neck press |
| 0286 | Press lateral alternativo con mancuernas | dumbbell alternate side press |
| 1456 | Press militar con barra de pie y agarre cercano | barbell standing close grip military press |
| 1438 | Press militar con pesas rusas sentado y dos brazos | kettlebell seated two arm military press |
| 0539 | Press militar con un brazo y pesa rusa hacia un lado | kettlebell one arm military press to the side |
| 0553 | Press militar de dos brazos con pesas rusas | kettlebell two arm military press |
| 1457 | Press militar de pie con agarre amplio y barra | barbell standing wide military press |
| 0774 | Press militar de pie smith | smith standing military press |
| 0587 | Press militar en máquina | lever military press |
| 0086 | Press militar sentado tras la cabeza con barra | barbell seated behind head military press |
| 2397 | Press scott con mancuernas | dumbbell scott press |
| 0546 | Press sentado con pesas rusas | kettlebell seated press |
| 0437 | Remo al mentón con mancuernas | dumbbell upright row |
| 3697 | Remo de deltoides posteriores arrodillado con polea (con cuerda) | cable kneeling rear delt row (with rope) (male) |
| 0233 | Remo de deltoides posteriores de pie con polea (con cuerda) | cable standing rear delt row (with rope) |
| 0762 | Remo deltoides posteriores smith | smith rear delt row |
| 0076 | Remo para deltoides posteriores con barra | barbell rear delt row |
| 0377 | Remo para deltoides posteriores con mancuerna | dumbbell rear delt row_shoulder |
| 1022 | Remo para deltoides posteriores de pie con banda elástica | band standing rear delt row |
| 0203 | Remo para deltoides posteriores en polea con cuerda | cable rear delt row (with rope) |
| 0202 | Remo para deltoides posteriores en polea con estribos | cable rear delt row (stirrups) |
| 0123 | Remo vertical con agarre ancho y barra | barbell wide-grip upright row |
| 0120 | Remo vertical con barra | barbell upright row |
| 0119 | Remo vertical con barra v.2 | barbell upright row v. 2 |
| 0121 | Remo vertical con barra v.3 | barbell upright row v. 3 |
| 1765 | Remo vertical con mancuernas (punto de vista posterior) | dumbbell upright row (back pov) |
| 0246 | Remo vertical con polea | cable upright row |
| 0363 | Remo vertical con un brazo y mancuernas | dumbbell one arm upright row |
| 0775 | Remo vertical smith | smith upright row |
| 0386 | Rotación con mancuernas y apertura inverso | dumbbell rotation reverse fly |
| 0235 | Rotación externa del hombro con polea | cable standing shoulder external rotation |
| 0863 | Rotación externa del hombro tumbado con mancuerna | dumbbell lying external shoulder rotation |
| 0864 | Rotación externa del hombro vertical con mancuernas | dumbbell upright shoulder external rotation |
| 0216 | Rotación interna del hombro sentado con polea | cable seated shoulder internal rotation |
| 0747 | Smith detrás del cuello | smith behind neck press |
| 0772 | Smith parado detrás de la cabeza, press militar | smith standing behind head military press |
| 3305 | Thruster con barra | barbell thruster |
| 0550 | Thruster con pesa rusa | kettlebell thruster |
| 3548 | Transporte por encima de la cabeza con un solo brazo y mancuernas | dumbbell single arm overhead carry |
| 2143 | Vuelta al mundo de pie con mancuernas | dumbbell standing around world |

## Brazos (292)

| ID | Nombre propuesto | Nombre original |
|---|---|---|
| 0526 | Cargada colgante doble alterna con pesas rusas | kettlebell double alternating hang clean |
| 0525 | Cargada desde suspensión con pesa rusa, base hacia arriba | kettlebell bottoms up clean from the hang position |
| 3560 | Con mancuernas de pie, alternando curl de martillo y press | dumbbell standing alternate hammer curl and press |
| 0333 | Contragolpe con mancuernas | dumbbell kickback |
| 0420 | Contragolpe de pie con mancuernas | dumbbell standing kickback |
| 1742 | Contragolpe de tríceps con mancuernas y postura de cigüeña | dumbbell tricep kickback with stork stance |
| 0394 | Contragolpe sentado con mancuernas | dumbbell seated kickback |
| 1726 | Cuerda de polea tirada en el suelo extensión de tríceps | cable rope lying on floor tricep extension |
| 1664 | Curl alto con mancuernas | dumbbell high curl |
| 0454 | Curl araña con barra EZ | ez barbell spider curl |
| 1628 | Curl araña con barra EZ | ez barbell spider curl |
| 0446 | Curl con agarre cerrado con barra ez | ez barbell close-grip curl |
| 1630 | Curl con agarre cerrado con polea | cable close grip curl |
| 0182 | Curl con agarre cerrado y tendido con polea | cable lying close-grip curl |
| 0110 | Curl con agarre inverso con barra | barbell standing reverse grip curl |
| 0451 | Curl con agarre inverso con barra ez | ez barbell reverse grip curl |
| 0038 | Curl con arrastre con barra | barbell drag curl |
| 1632 | Curl con arrastre de polea | cable drag curl |
| 0031 | Curl con barra | barbell curl |
| 0113 | Curl con barra de agarre ancho de pie | barbell standing wide-grip curl |
| 0106 | Curl con barra de pie y agarre cerrado | barbell standing close grip curl |
| 0447 | Curl con barra ez | ez barbell curl |
| 0165 | Curl con martillo con polea (con cuerda) | cable hammer curl (with rope) |
| 1659 | Curl con martillo y mancuernas sobre una pelota de ejercicios | dumbbell hammer curl on exercise ball |
| 0868 | Curl con polea | cable curl |
| 1636 | Curl con polea sobre la cabeza | cable overhead curl |
| 1637 | Curl con polea sobre una pelota de ejercicio | cable overhead curl on exercise ball |
| 0190 | Curl con un brazo con polea | cable one arm curl |
| 0422 | Curl con un brazo de pie con mancuernas (sobre banco inclinado) | dumbbell standing one arm curl (over incline bench) |
| 1413 | Curl con un brazo invertido con polea | cable reverse one arm curl |
| 1675 | Curl de araña invertido con mancuernas | dumbbell reverse spider curl |
| 1667 | Curl de araña invertido con un brazo y mancuernas | dumbbell one arm reverse spider curl |
| 1769 | Curl de bíceps acostado de lado con peso corporal | bodyweight side lying biceps curl |
| 1649 | Curl de bíceps alternado con mancuernas y pierna levantada sobre una pelota de ejercicios | dumbbell alternating bicep curl with leg raised on exercise ball |
| 0023 | Curl de bíceps alternativo con barra | barbell alternate biceps curl |
| 0285 | Curl de bíceps alternativo con mancuernas | dumbbell alternate biceps curl |
| 2403 | Curl de bíceps alternativo con mancuernas (con brazo blaster) | dumbbell alternate biceps curl (with arm blaster) |
| 0968 | Curl de bíceps alterno con banda elástica | band alternating biceps curl |
| 1629 | Curl de bíceps con agarre ancho y barra de pie | barbell standing wide grip biceps curl |
| 2741 | Curl de bíceps con agarre ancho y de pie con barra ez | ez-barbell standing wide grip biceps curl |
| 0382 | Curl de bíceps con agarre invertido con mancuernas | dumbbell revers grip biceps curl |
| 2407 | Curl de bíceps con barra (con brazo blaster) | barbell biceps curl (with arm blaster) |
| 2404 | Curl de bíceps con barra ez (con brazo blaster) | ez-bar biceps curl (with arm blaster) |
| 0294 | Curl de bíceps con mancuernas | dumbbell biceps curl |
| 5201 | Curl de bíceps con mancuernas | dumbbell waiter biceps curl |
| 2401 | Curl de bíceps con mancuernas (con brazo blaster) | dumbbell biceps curl (with arm blaster) |
| 1653 | Curl de bíceps con mancuernas con postura de cigüeña | dumbbell bicep curl with stork stance |
| 1654 | Curl de bíceps con mancuernas hacia atrás | dumbbell biceps curl reverse |
| 1652 | Curl de bíceps con mancuernas sobre una pelota de ejercicios con la pierna levantada | dumbbell bicep curl on exercise ball with leg raised |
| 1656 | Curl de bíceps con mancuernas v sentarse en una pelota bosu | dumbbell biceps curl v sit on bosu ball |
| 1683 | Curl de bíceps con máquina Smith | smith machine bicep curl |
| 1634 | Curl de bíceps con polea | cable lying bicep curl |
| 1638 | Curl de bíceps con polea desplegable | cable pulldown bicep curl |
| 1679 | Curl de bíceps con un brazo sentado con mancuernas sobre una pelota de ejercicios con la pierna levantada | dumbbell seated one arm bicep curl on exercise ball with leg raised |
| 0416 | Curl de bíceps de pie con mancuernas | dumbbell standing biceps curl |
| 1661 | Curl de bíceps en decúbito supino con mancuernas | dumbbell lying supine biceps curl |
| 0575 | Curl de bíceps en máquina | lever bicep curl |
| 0072 | Curl de bíceps inclinado boca abajo con barra | barbell prone incline curl |
| 0315 | Curl de bíceps inclinado con mancuernas | dumbbell incline biceps curl |
| 2321 | Curl de bíceps interno de pie con mancuernas v.2 | dumbbell standing inner biceps curl v. 2 |
| 0322 | Curl de bíceps interno inclinado con mancuernas | dumbbell incline inner biceps curl |
| 0393 | Curl de bíceps interno sentado con mancuernas | dumbbell seated inner biceps curl |
| 0986 | Curl de bíceps por encima de la cabeza con un brazo y banda elástica | band one arm overhead biceps curl |
| 1650 | Curl de bíceps sentado alternando con mancuernas sobre una pelota de ejercicios | dumbbell alternating seated bicep curl on exercise ball |
| 3123 | Curl de bíceps sentado con banda elástica de resistencia | resistance band seated biceps curl |
| 1677 | Curl de bíceps sentado con mancuernas | dumbbell seated bicep curl |
| 0390 | Curl de bíceps sentado con mancuernas (sobre una pelota de estabilidad) | dumbbell seated biceps curl (on stability ball) |
| 3547 | Curl de bíceps sentado con mancuernas hasta press de hombros | dumbbell seated biceps curl to shoulder press |
| 0847 | Curl de bíceps sentado con peso (sobre una pelota de estabilidad) | weighted seated bicep curl (on stability ball) |
| 1668 | Curl de bíceps sentado con un brazo y mancuernas sobre una pelota de ejercicio | dumbbell one arm seated bicep curl on exercise ball |
| 0089 | Curl de concentración con agarre cerrado sentado con barra | barbell seated close-grip concentration curl |
| 1682 | Curl de concentración con agarre cerrado sentado con barra ez | ez bar seated close grip concentration curl |
| 0403 | Curl de concentración con agarre invertido sentado con mancuernas | dumbbell seated revers grip concentration curl |
| 0976 | Curl de concentración con banda elástica | band concentration curl |
| 0297 | Curl de concentración con mancuernas | dumbbell concentration curl |
| 1631 | Curl de concentración con polea | cable concentration curl |
| 0353 | Curl de concentración con un brazo con mancuernas (sobre una pelota de estabilidad) | dumbbell one arm concentration curl (on stability ball) |
| 1642 | Curl de concentración con un brazo sentado con polea | cable seated one arm concentration curl |
| 0421 | Curl de concentración de pie a un brazo con mancuerna | dumbbell standing one arm concentration curl |
| 2414 | Curl de concentración de pie con barra | barbell standing concentration curl |
| 0418 | Curl de concentración de pie con mancuernas | dumbbell standing concentration curl |
| 1770 | Curl de concentración de piernas y bíceps | biceps leg concentration curl |
| 1676 | Curl de martillo alternativo sentado con mancuernas sobre una pelota de ejercicios | dumbbell seated alternate hammer curl on exercise ball |
| 0636 | Curl de martillo con barra olímpica | olympic barbell hammer curl |
| 0298 | Curl de martillo con cuerpo cruzado y mancuernas | dumbbell cross body hammer curl |
| 1657 | Curl de martillo con cuerpo cruzado y mancuernas v.2 | dumbbell cross body hammer curl v. 2 |
| 0370 | Curl de martillo con mancuernas y melocotón | dumbbell peacher hammer curl |
| 1671 | Curl de martillo de pie con mancuernas y un brazo | dumbbell one arm standing hammer curl |
| 1674 | Curl de martillo inclinado propenso con mancuernas | dumbbell prone incline hammer curl |
| 1666 | Curl de martillo propenso a un brazo con mancuernas | dumbbell one arm prone hammer curl |
| 1648 | Curl de martillo sentado alternativo con mancuernas | dumbbell alternate seated hammer curl |
| 1678 | Curl de martillo sentado con mancuernas | dumbbell seated hammer curl |
| 1669 | Curl de martillo sentado con un brazo y mancuernas | dumbbell one arm seated hammer curl |
| 0366 | Curl de muñeca neutro a un brazo sobre banco con mancuerna | dumbbell over bench one arm neutral wrist curl |
| 0397 | Curl de muñeca neutro sentado con mancuernas | dumbbell seated neutral wrist curl |
| 1680 | Curl de pie a un brazo sobre banco inclinado con mancuerna | dumbbell standing one arm curl over incline bench |
| 0853 | Curl de pie con peso | weighted standing curl |
| 1670 | Curl de pie con un brazo con mancuernas | dumbbell one arm standing curl |
| 1644 | Curl en cuclillas con polea | cable squatting curl |
| 0350 | Curl en decúbito supino con mancuernas | dumbbell lying supine curl |
| 0318 | Curl inclinado con mancuernas | dumbbell incline curl |
| 0317 | Curl inclinado con mancuernas v.2 | dumbbell incline curl v. 2 |
| 0374 | Curl inclinado propenso con mancuernas | dumbbell prone incline curl |
| 0229 | Curl interno con polea | cable standing inner curl |
| 0080 | Curl inverso con barra | barbell reverse curl |
| 0429 | Curl inverso con mancuernas | dumbbell standing reverse curl |
| 0206 | Curl inverso con polea | cable reverse curl |
| 0425 | Curl inverso de pie a un brazo con mancuerna | dumbbell standing one arm reverse curl |
| 0313 | Curl martillo con mancuernas | dumbbell hammer curl |
| 2402 | Curl martillo con mancuernas (con Arm Blaster) | dumbbell hammer curls (with arm blaster) |
| 0312 | Curl martillo con mancuernas v.2 | dumbbell hammer curl v. 2 |
| 0320 | Curl martillo inclinado con mancuernas | dumbbell incline hammer curl |
| 1640 | Curl martillo predicador a un brazo con cuerda en polea | cable rope one arm hammer preacher curl |
| 1639 | Curl martillo predicador con cuerda en polea | cable rope hammer preacher curl |
| 0059 | Curl predicador acostado con barra | barbell lying preacher curl |
| 1647 | Curl predicador alternativo con mancuernas | dumbbell alternate preacher curl |
| 1627 | Curl predicador con agarre cerrado y barra ez | ez barbell close grip preacher curl |
| 1616 | Curl predicador con agarre inverso en máquina | lever reverse grip preacher curl |
| 0452 | Curl predicador con agarre inverso y barra ez | ez barbell reverse grip preacher curl |
| 1615 | Curl predicador con agarre martillo en máquina | lever hammer grip preacher curl |
| 0070 | Curl predicador con barra | barbell preacher curl |
| 0372 | Curl predicador con mancuernas | dumbbell preacher curl |
| 1646 | Curl predicador con martillo alternativo con mancuernas | dumbbell alternate hammer preacher curl |
| 1663 | Curl predicador con martillo y un brazo con mancuernas | dumbbell one arm hammer preacher curl |
| 0195 | Curl predicador con polea | cable preacher curl |
| 1633 | Curl predicador con un brazo y polea | cable one arm preacher curl |
| 0428 | Curl predicador de pie con mancuernas | dumbbell standing preacher curl |
| 0592 | Curl predicador en máquina | lever preacher curl |
| 1614 | Curl predicador en máquina v.2 | lever preacher curl v. 2 |
| 0081 | Curl predicador inverso con barra | barbell reverse preacher curl |
| 0384 | Curl predicador inverso con mancuernas | dumbbell reverse preacher curl |
| 0209 | Curl predicador inverso con polea | cable reverse preacher curl |
| 1635 | Curl predicador inverso con un brazo | cable one arm reverse preacher curl |
| 1414 | Curl predicador inverso con un brazo y mancuernas | dumbbell one arm reverse preacher curl |
| 0402 | Curl predicador sentado con mancuernas | dumbbell seated preacher curl |
| 2294 | Curl predicador zottman con mancuernas | dumbbell zottman preacher curl |
| 1672 | Curl predicador zottman con un brazo con mancuernas | dumbbell one arm zottman preacher curl |
| 2293 | Curl predicador zottman de pie con mancuernas | dumbbell standing zottman preacher curl |
| 0391 | Curl sentado con mancuernas | dumbbell seated curl |
| 1641 | Curl sentado con polea | cable seated curl |
| 1643 | Curl sobre cabeza sentado con polea | cable seated overhead curl |
| 1662 | Curl tumbado con agarre amplio y mancuerna | dumbbell lying wide curl |
| 0439 | Curl zottman con mancuernas | dumbbell zottman curl |
| 0140 | Dominadas de bíceps | biceps pull-up |
| 0139 | Dominadas estrechas de bíceps | biceps narrow pull-ups |
| 1746 | Ejercicio con pelota de extensión de tríceps en posición supina | exercise ball supine triceps extension |
| 0137 | Elevación corporal | body-up |
| 2142 | Esquí ergómetro | ski ergometer |
| 0817 | Estiramiento de tríceps | triceps stretch |
| 0643 | Estiramiento de tríceps por encima de la cabeza | overhead triceps stretch |
| 1745 | Estiramiento de tríceps sentado con pelota de ejercicio | exercise ball seated triceps stretch |
| 1729 | Extensión alterna acostada con mancuernas | dumbbell lying alternate extension |
| 0389 | Extensión de banco sentado con mancuernas | dumbbell seated bench extension |
| 0152 | Extensión de concentración con polea (en la rodilla) | cable concentration extension (on knee) |
| 0423 | Extensión de pie a un brazo con mancuerna | dumbbell standing one arm extension |
| 0060 | Extensión de tríceps acostado con barra trituradora de cráneo | barbell lying triceps extension skull crusher |
| 0149 | Extensión de tríceps alternativa con polea | cable alternate triceps extension |
| 1771 | Extensión de tríceps arrodillado con peso corporal | bodyweight kneeling triceps extension |
| 0176 | Extensión de tríceps arrodillado con polea | cable kneeling triceps extension |
| 1748 | Extensión de tríceps con agarre cercano y barra ez detrás de la cabeza | ez bar lying close grip triceps extension behind head |
| 0373 | Extensión de tríceps con agarre pronado y mancuernas | dumbbell pronate-grip triceps extension |
| 0637 | Extensión de tríceps con barra olímpica | olympic barbell triceps extension |
| 0306 | Extensión de tríceps con declinado con mancuernas | dumbbell decline triceps extension |
| 0173 | Extensión de tríceps con polea inclinado | cable incline triceps extension |
| 0362 | Extensión de tríceps con un brazo con mancuernas (en banco) | dumbbell one arm triceps extension (on bench) |
| 0231 | Extensión de tríceps con un brazo de pie con polea | cable standing one arm triceps extension |
| 1732 | Extensión de tríceps con zancada hacia adelante con mancuernas | dumbbell forward lunge triceps extension |
| 0018 | Extensión de tríceps de pie asistida (con toalla) | assisted standing triceps extension (with towel) |
| 0430 | Extensión de tríceps de pie con mancuernas | dumbbell standing triceps extension |
| 1741 | Extensión de tríceps de pie e inclinado a dos brazos con mancuernas | dumbbell standing bent over two arm triceps extension |
| 1740 | Extensión de tríceps de pie e inclinado a un brazo con mancuerna | dumbbell standing bent over one arm triceps extension |
| 2186 | Extensión de tríceps en declinado con barra ez | ez barbell decline triceps extension |
| 0607 | Extensión de tríceps en máquina | lever triceps extension |
| 0201 | Extensión de tríceps en polea | cable pushdown |
| 0207 | Extensión de tríceps en polea con agarre supino | cable reverse-grip pushdown |
| 0241 | Extensión de tríceps en polea con barra en V | cable triceps pushdown (v-bar) |
| 2405 | Extensión de tríceps en polea con barra en V (con Arm Blaster) | cable triceps pushdown (v-bar) (with arm blaster) |
| 2406 | Extensión de tríceps en polea con barra EZ y agarre supino (con Arm Blaster) | cable reverse grip triceps pushdown (sz-bar) (with arm blaster) |
| 0344 | Extensión de tríceps en pronación tumbado a un brazo con mancuerna | dumbbell lying one arm pronated triceps extension |
| 0449 | Extensión de tríceps inclinada con barra ez | ez barbell incline triceps extension |
| 1725 | Extensión de tríceps inclinada con cuerda y polea | cable rope incline tricep extension |
| 0330 | Extensión de tríceps inclinada con mancuernas | dumbbell incline triceps extension |
| 1752 | Extensión de tríceps inclinada con máquina Smith | smith machine incline tricep extension |
| 0998 | Extensión de tríceps lateral con banda elástica | band side triceps extension |
| 0109 | Extensión de tríceps por encima de la cabeza con barra | barbell standing overhead triceps extension |
| 0194 | Extensión de tríceps por encima de la cabeza con polea (sujeción de cuerda) | cable overhead triceps extension (rope attachment) |
| 1724 | Extensión de tríceps por encima de la cabeza con polea alta y cuerda con polea | cable rope high pulley overhead tricep extension |
| 1722 | Extensión de tríceps por encima de la cabeza en polea alta con polea | cable high pulley overhead tricep extension |
| 0092 | Extensión de tríceps por encima de la cabeza sentado con barra | barbell seated overhead triceps extension |
| 0453 | Extensión de tríceps sentado con barra ez | ez barbell seated triceps extension |
| 2188 | Extensión de tríceps sentado con mancuernas | dumbbell seated triceps extension |
| 2189 | Extensión de tríceps sentado con mancuernas | dumbbells seated triceps extension |
| 1737 | Extensión de tríceps sentado e inclinado con mancuernas | dumbbell seated bent over triceps extension |
| 1727 | Extensión de tríceps sobre la cabeza a un brazo, de pie con agarre inverso y polea | cable standing reverse grip one arm overhead tricep extension |
| 1738 | Extensión de tríceps sobre la cabeza a un brazo, sentado con agarre inverso y mancuerna | dumbbell seated reverse grip one arm overhead tricep extension |
| 0346 | Extensión de tríceps supinada tumbado a un brazo con mancuerna | dumbbell lying one arm supinated triceps extension |
| 1718 | Extensión de tríceps tras nuca con agarre cerrado sentado con barra | barbell seated close grip behind neck triceps extension |
| 0056 | Extensión de tríceps tumbado con agarre cerrado y barra | barbell lying close-grip triceps extension |
| 0057 | Extensión de tríceps tumbado con barra | barbell lying extension |
| 0061 | Extensión de tríceps tumbado con barra | barbell lying triceps extension |
| 0337 | Extensión de tríceps tumbado con mancuerna hacia la cara | dumbbell lying extension (across face) |
| 0351 | Extensión de tríceps tumbado con mancuernas | dumbbell lying triceps extension |
| 0186 | Extensión de tríceps tumbado con polea v.2 | cable lying triceps extension v. 2 |
| 1720 | Extensión de tríceps tumbado detrás de la cabeza con barra | barbell lying back of the head tricep extension |
| 1735 | Extensión única con mancuernas | dumbbell lying single extension |
| 0200 | Flexión con polea (con accesorio de cuerda) | cable pushdown (with rope attachment) |
| 1467 | Flexión de brazos | push-up on lower arms |
| 0259 | Flexión de brazos con agarre cerrado | close-grip push-up |
| 2398 | Flexión de brazos con agarre cerrado (de rodillas) | close-grip push-up (on knees) |
| 1701 | Flexión de brazos con agarre cerrado sobre balón medicinal | medicine ball close grip push up |
| 0975 | Flexión de brazos con agarre cerrado y banda elástica | band close-grip push-up |
| 0660 | Flexión de brazos con agarre cerrado y mancuernas | push-up close-grip off dumbbell |
| 0283 | Flexión de diamantes | diamond push-up |
| 1645 | Flexión de dos brazos con polea en un banco inclinado | cable two arm curl on incline bench |
| 0365 | Flexión de muñeca neutra con mancuernas sobre banco | dumbbell over bench neutral wrist curl |
| 1723 | Flexión de tríceps con un brazo con polea | cable one arm tricep pushdown |
| 2328 | Flexión estrecha sobre una pelota de ejercicios | narrow push-up on exercise ball |
| 0490 | Flexión inclinada con agarre cerrado | incline close-grip push-up |
| 0717 | Flexión lateral | side push-up |
| 1665 | Flexión propensa a un brazo con mancuernas | dumbbell one arm prone curl |
| 0471 | Flexión vertical en pino | handstand push-up |
| 0019 | Fondo de tríceps asistido (arrodillado) | assisted triceps dip (kneeling) |
| 1744 | Fondos con pelota de estabilidad | exercise ball dip |
| 0677 | Fondos de anillo | ring dips |
| 3287 | Fondos de codo | elbow dips |
| 0814 | Fondos de tríceps | triceps dip |
| 0813 | Fondos de tríceps (entre bancos) | triceps dip (between benches) |
| 0812 | Fondos de tríceps (pierna de banco) | triceps dip (bench leg) |
| 1755 | Fondos de tríceps con peso | weighted tricep dips |
| 1767 | Fondos de tríceps con peso en barras paralelas altas | weighted triceps dip on high parallel bars |
| 0815 | Fondos de tríceps en el suelo | triceps dips floor |
| 0591 | Fondos de tríceps en máquina con agarre prono | lever overhand triceps dip |
| 0639 | Fondos de un brazo | one arm dip |
| 0830 | Fondos en banco con peso | weighted bench dip |
| 0129 | Fondos en banco con rodillas flexionadas | bench dip (knees bent) |
| 1399 | Fondos en banco en el suelo | bench dip on floor |
| 3289 | Fondos imposibles | impossible dips |
| 0672 | Fondos inversa | reverse dip |
| 1451 | Fondos sentado en máquina | lever seated dip |
| 1620 | Inclinación con mancuernas con un brazo, press con martillo sobre una pelota de ejercicios | dumbbell incline one arm hammer press on exercise ball |
| 1733 | Inclinación con mancuernas y extensión de dos brazos | dumbbell incline two arm extension |
| 0232 | Jalón con polea (con cuerda) | cable standing pulldown (with rope) |
| 1750 | Lanzamiento de pecho en posición supina con balón medicinal | medicine ball supine chest throw |
| 1623 | Palmas con mancuernas en press de banca inclinado | dumbbell palms in incline bench press |
| 3302 | Parada de manos | handstand |
| 1739 | Patada alterna de tríceps de pie con mancuernas | dumbbell standing alternating tricep kickback |
| 1730 | Patada alterna de tríceps sentado e inclinado con mancuernas | dumbbell seated bent over alternate kickback |
| 1660 | Pelota de ejercicio de curl de bíceps arrodillado con mancuernas | dumbbell kneeling bicep curl exercise ball |
| 1673 | Predicador con mancuernas curl sobre pelota de ejercicio | dumbbell preacher curl over exercise ball |
| 1719 | Press banca con agarre cerrado inclinado con barra | barbell incline close grip bench press |
| 2187 | Press banca con agarre cerrado invertido con barra | barbell reverse close-grip bench press |
| 0751 | Press banca con agarre cerrado Smith | smith close-grip bench press |
| 0030 | Press banca con agarre cerrado y barra | barbell close-grip bench press |
| 2432 | Press banca con agarre cerrado y barra ez | ez-bar close-grip bench press |
| 1625 | Press banca con agarre cerrado y declinado con máquina Smith | smith machine decline close grip bench press |
| 0352 | Press banca con agarre neutro y mancuernas | dumbbell neutral grip bench press |
| 0436 | Press banca con mancuernas | dumbbell tate press |
| 1743 | Press banca con torsión con mancuernas | dumbbell twisting bench press |
| 0055 | Press banca tumbado con agarre cerrado y barra | barbell lying close-grip press |
| 0296 | Press con agarre cerrado con mancuernas | dumbbell close-grip press |
| 1731 | Press con agarre cerrado con mancuernas | dumbbell close grip press |
| 1751 | Press con barra | barbell pin presses |
| 0338 | Press de codo tumbado con mancuernas | dumbbell lying elbow press |
| 1619 | Press de martillo con un brazo inclinado con mancuernas | dumbbell incline one arm hammer press |
| 1617 | Press de martillo con un brazo y declinado con mancuernas | dumbbell decline one arm hammer press |
| 1621 | Press de martillo con un brazo y mancuernas sobre una pelota de ejercicio | dumbbell one arm hammer press on exercise ball |
| 1618 | Press de martillo inclinada con mancuernas sobre una pelota de ejercicio | dumbbell incline hammer press on exercise ball |
| 0065 | Press de suelo con un brazo y barra | barbell one arm floor press |
| 0816 | Press de tríceps | triceps press |
| 0448 | Press facial con agarre cerrado y declinado con barra ez | ez barbell decline close grip face press |
| 1747 | Press francesa con barra ez sobre pelota de ejercicio | ez bar french press on exercise ball |
| 1736 | Press francesa con un brazo y mancuernas sobre una pelota de ejercicios | dumbbell one arm french press on exercise ball |
| 1749 | Press francesa de pie con barra ez | ez bar standing french press |
| 0048 | Press inclinado con agarre inverso con barra | barbell incline reverse-grip press |
| 0052 | Press JM con barra | barbell jm bench press |
| 0450 | Press JM de banca con barra EZ | ez barbell jm bench press |
| 0035 | Press JM declinado con barra | barbell decline close grip to skull press |
| 3291 | Press stalder | stalder press |
| 0398 | Retroceso con mancuernas sentado con un brazo | dumbbell seated one arm kickback |
| 0354 | Retroceso con un brazo con mancuernas | dumbbell one arm kickback |
| 1728 | Retroceso de tríceps con dos brazos con polea | cable two arm tricep kickback |
| 0860 | Retroceso del polea | cable kickback |
| 1458 | Rizos sentados con barra ez | ez barbell seated curls |
| 1655 | Sentadilla con curl de bíceps y mancuernas | dumbbell biceps curl squat |
| 1734 | Sobornos con mancuernas en una pelota de ejercicio | dumbbell kickbacks on exercise ball |
| 1684 | Subida al cajón y equilibrio a una pierna con curl de bíceps y mancuerna | dumbbell step up single leg balance with bicep curl |
| 0204 | Tracción trasera por polea | cable rear drive |
| 1754 | Tres fondos con peso en banco | weighted three bench dips |
| 1753 | Tres fondos en banco | three bench dip |
| 1721 | Trituradora de cráneos con agarre inverso con barra | barbell reverse grip skullcrusher |
| 1658 | Zancada con mancuernas y curl de bíceps | dumbbell lunge with bicep curl |
| 1651 | Zancada de curl de bíceps con mancuernas y movimiento de bolos | dumbbell bicep curl lunge with bowling motion |

## Antebrazos (37)

| ID | Nombre propuesto | Nombre original |
|---|---|---|
| 2288 | Apretón de mano en máquina | lever gripper hands |
| 0854 | Apretón de manos de pie con peso | weighted standing hand squeeze |
| 0518 | Cargada colgante alterna con pesas rusas | kettlebell alternating hang clean |
| 0367 | Curl de muñeca a un brazo sobre banco con mancuerna | dumbbell over bench one arm wrist curl |
| 0126 | Curl de muñeca con barra | barbell wrist curl |
| 0104 | Curl de muñeca con barra de pie hacia atrás | barbell standing back wrist curl |
| 0125 | Curl de muñeca con barra v.2 | barbell wrist curl v. 2 |
| 0369 | Curl de muñeca con mancuernas sobre banco | dumbbell over bench wrist curl |
| 0247 | Curl de muñeca con polea | cable wrist curl |
| 0224 | Curl de muñeca con polea de pie hacia atrás | cable standing back wrist curl |
| 0364 | Curl de muñeca con un brazo y mancuernas | dumbbell one arm wrist curl |
| 0082 | Curl de muñeca inverso con barra | barbell reverse wrist curl |
| 0385 | Curl de muñeca inverso con mancuernas | dumbbell reverse wrist curl |
| 0210 | Curl de muñeca inverso con polea | cable reverse wrist curl |
| 0358 | Curl de muñeca inverso con un brazo y mancuernas | dumbbell one arm reverse wrist curl |
| 0079 | Curl de muñeca invertido con barra v.2 | barbell revers wrist curl v. 2 |
| 1411 | Curl de muñeca prono sobre banco con barra | barbell palms down wrist curl over a bench |
| 0401 | Curl de muñeca sentado con mancuernas y palmas hacia arriba | dumbbell seated palms up wrist curl |
| 1412 | Curl de muñeca supino sobre banco con barra | barbell palms up wrist curl over a bench |
| 1441 | Curl inverso de muñeca a un brazo sobre banco con mancuerna | dumbbell over bench one arm reverse wrist curl |
| 0368 | Curl inverso de muñeca sobre banco con mancuerna | dumbbell over bench revers wrist curl |
| 1428 | Círculos de muñeca | wrist circles |
| 0721 | Estiramiento lateral de la muñeca | side wrist pull stretch |
| 0455 | Flexiones de dedos | finger curls |
| 1437 | Flexiones de dedos con mancuernas | dumbbell finger curls |
| 1421 | Flexión de brazos apoyado sobre los antebrazos | modified push up to lower arms |
| 1016 | Flexión de muñeca con banda elástica | band wrist curl |
| 0771 | Flexión de muñeca de pie hacia atrás | smith standing back wrist curl |
| 0994 | Flexión de muñeca inversa con banda elástica | band reverse wrist curl |
| 1415 | Flexión de muñeca neutra sentado con un brazo y mancuernas | dumbbell one arm seated neutral wrist curl |
| 1426 | Flexión de muñeca sentado de Smith | smith seated wrist curl |
| 0347 | Pronación acostada con mancuernas | dumbbell lying pronation |
| 2705 | Pronación de muñeca tumbado en el suelo con mancuerna | dumbbell lying pronation on floor |
| 0859 | Rodillo de muñeca | wrist rollerer |
| 0399 | Rotación sentado a un brazo con mancuerna | dumbbell seated one arm rotate |
| 0349 | Supinación acostada con mancuernas | dumbbell lying supination |
| 2706 | Supinación con mancuernas en el suelo | dumbbell lying supination on floor |

## Core y abdomen (169)

| ID | Nombre propuesto | Nombre original |
|---|---|---|
| 0870 | Abdominales | butt-ups |
| 0871 | Abdominales | tuck crunch |
| 0271 | Abdominales (sobre una pelota de estabilidad) | crunch (on stability ball) |
| 0272 | Abdominales (sobre una pelota de estabilidad, brazos rectos) | crunch (on stability ball, arms straight) |
| 0001 | Abdominales 3/4 | 3/4 sit-up |
| 1758 | Abdominales asistidos | assisted sit-up |
| 3670 | Abdominales con declinado ponderado | weighted decline sit-up |
| 0992 | Abdominales con empuje de banda elástica | band push sit-up |
| 3679 | Abdominales con los brazos sobre el pecho | sit-up with arms on chest |
| 2297 | Abdominales con pelota de estabilidad (manos detrás de la cabeza) | stability ball crunch (full range hands behind head) |
| 0840 | Abdominales con peso sobre la cabeza (sobre una pelota de estabilidad) | weighted overhead crunch (on stability ball) |
| 0226 | Abdominales con polea | cable standing crunch |
| 0874 | Abdominales con polea (con accesorio de cuerda) | cable standing crunch (with rope attachment) |
| 0175 | Abdominales con polea arrodillado | cable kneeling crunch |
| 0071 | Abdominales con press con barra | barbell press sit-up |
| 1007 | Abdominales con torsión de pie con banda elástica | band standing twisting crunch |
| 0495 | Abdominales con torsión inclinada | incline twisting sit-up |
| 0262 | Abdominales cruzados | cross body crunch |
| 1005 | Abdominales de pie con banda elástica | band standing crunch |
| 0282 | Abdominales en banco declinado | decline sit-up |
| 0972 | Abdominales en bicicleta con banda elástica | band bicycle crunch |
| 0469 | Abdominales en la ingle | groin crunch |
| 0507 | Abdominales en navaja | jackknife sit-up |
| 0981 | Abdominales en navaja con banda elástica | band jack knife sit-up |
| 1014 | Abdominales en V con banda elástica | band v-up |
| 0872 | Abdominales inversos | reverse crunch |
| 0242 | Abdominales inversos con flexión de cables | cable tuck reverse crunch |
| 0873 | Abdominales inversos con polea | cable reverse crunch |
| 2206 | Abdominales inversos con rodillo | roller reverse crunch |
| 0807 | Abdominales inversos suspendidos | suspended reverse crunch |
| 0223 | Abdominales laterales con polea | cable side crunch |
| 0691 | Abdominales laterales sentado (pared) | seated side crunch (wall) |
| 0635 | Abdominales oblicuos en el suelo | oblique crunches floor |
| 1495 | Abdominales oblicuos v.2 | oblique crunch v. 2 |
| 0832 | Abdominales ponderados | weighted crunch |
| 0212 | Abdominales sentados con cables | cable seated crunch |
| 1452 | Abdominales sentados en máquina | lever seated crunch |
| 0735 | Abdominales v.2 | sit-up v. 2 |
| 2333 | Balanceo de brazos colgado con piernas extendidas | arm slingers hanging straight legs |
| 2355 | Balanceo de brazos colgado con rodillas flexionadas | arm slingers hanging bent knee legs |
| 0969 | Banda elástica alternando abdominales en V | band alternating v-up |
| 3303 | Bandera | flag |
| 0467 | Barbilla de gorila | gorilla chin |
| 0003 | Bicicleta abdominal | air bike |
| 3204 | Brazos por encima de la cabeza, abdominales completos | arms overhead full sit-up (male) |
| 0709 | Cadera lateral (en barras paralelas) | side hip (on parallel bars) |
| 0260 | Capullos | cocoons |
| 0805 | Caída abdominal suspendida | suspended abdominal fallout |
| 0443 | Codo a rodilla | elbow-to-knee |
| 3201 | Cuarto de abdominales | quarter sit-up |
| 0222 | Curva lateral del polea | cable side bend |
| 0138 | De abajo hacia arriba | bottoms-up |
| 0277 | Declinado encogimiento abdominal | decline crunch |
| 0083 | Despliegue abdominal con barra desde el banco | barbell rollerout from bench |
| 0103 | Despliegue abdominal de pie con barra | barbell standing ab rollerout |
| 0484 | Elevación de cadera (rodilla doblada) | hip raise (bent knee) |
| 1764 | Elevación de cadera con pierna colgando | hanging leg hip raise |
| 0491 | Elevación de cadera con pierna inclinada (pierna estirada) | incline leg hip raise (leg straight) |
| 0474 | Elevación de cadera con pierna recta colgando | hanging straight leg hip raise |
| 0476 | Elevación de cadera con pierna recta y torcida | hanging straight twisting leg hip raise |
| 0756 | Elevación de cadera smith | smith hip raise |
| 0866 | Elevación de cadera y pierna colgante con peso | weighted hanging leg-hip raise |
| 0475 | Elevación de pierna recta colgando | hanging straight leg raise |
| 1002 | Elevación de pierna recta tumbado con banda elástica | band lying straight leg raise |
| 2801 | Elevación de pierna torcida | twisted leg raise (female) |
| 0865 | Elevación de pierna y cadera acostada | lying leg-hip raise |
| 2799 | Elevación de piernas alternas sentado con barra | barbell sitted alternate leg raise |
| 2800 | Elevación de piernas alternas sentado con barra | barbell sitted alternate leg raise (female) |
| 0472 | Elevación de piernas colgando | hanging leg raise |
| 0689 | Elevación de piernas sentado | seated leg raise |
| 2802 | Elevación de piernas torcidas | twisted leg raise |
| 0013 | Elevación de piernas tumbado con asistencia | assisted lying leg raise with throw down |
| 0620 | Elevación de piernas tumbado en banco plano | lying leg raise flat bench |
| 1761 | Elevación de rodilla oblicua y colgante | hanging oblique knee raise |
| 0011 | Elevación de rodillas colgado asistida | assisted hanging knee raise |
| 0010 | Elevación de rodillas colgado con asistencia y descenso controlado | assisted hanging knee raise with throw down |
| 0012 | Elevación lateral de piernas tumbado con asistencia | assisted lying leg raise with lateral throw down |
| 0826 | Elevación vertical de piernas (en barras paralelas) | vertical leg raise (on parallel bars) |
| 0230 | Elevador de polea | cable standing lift |
| 3016 | Encogimiento abdominal | curl-up |
| 0267 | Encogimiento abdominal (manos sobre la cabeza) | crunch (hands overhead) |
| 0221 | Encogimiento abdominal con flexión lateral en BOSU y polea | cable side bend crunch (bosu ball) |
| 3640 | Encogimiento abdominal con toque de rodilla | knee touch crunch |
| 0985 | Encogimiento abdominal con torsión de rodillas y banda elástica | band kneeling twisting crunch |
| 2429 | Encogimiento abdominal de rana | frog crunch |
| 0634 | Encogimiento abdominal negativo | negative crunch |
| 0600 | Encogimiento abdominal sentado con elevación de piernas en máquina | lever seated leg raise crunch |
| 3760 | Encogimiento abdominal sentado en máquina (versión 2) | lever seated crunch v. 2 |
| 0595 | Encogimiento abdominal sentado en máquina con apoyo para el pecho | lever seated crunch (chest pad) |
| 0650 | Encogimiento de rodillas sobre pelota de estabilidad | pull-in (on stability ball) |
| 1714 | Estiramiento asistido de recto femoral boca abajo | assisted prone rectus femoris stretch |
| 0664 | Flexión de brazos con transición a plancha lateral | push-up to side plank |
| 0457 | Flexión de piernas sentadas (brazo estirado) | flexion leg sit up (straight arm) |
| 0456 | Flexión de piernas sentadas (rodilla doblada) | flexion leg sit up (bent knee) |
| 0407 | Flexión lateral con mancuernas | dumbbell side bend |
| 0850 | Flexión lateral con peso (sobre una pelota de estabilidad) | weighted side bend (on stability ball) |
| 3296 | Front Lever | front lever |
| 1707 | Giro boca abajo sobre una pelota de estabilidad | prone twist on stability ball |
| 2329 | Giro de la columna | spine twist |
| 0112 | Giro de pie con barra | barbell standing twist |
| 0243 | Giro de polea | cable twist |
| 0583 | Giro de rodillas en máquina | lever kneeling twist |
| 0862 | Giro del polea (arriba-abajo) | cable twist (up-down) |
| 0687 | Giro ruso | russian twist |
| 0014 | Giro ruso asistido | assisted motion russian twist |
| 0846 | Giro ruso ponderado | weighted russian twist |
| 0845 | Giro ruso ponderado (piernas arriba) | weighted russian twist (legs up) |
| 2371 | Giro ruso ponderado v.2 | weighted russian twist v. 2 |
| 1011 | Giro sentado con banda elástica | band seated twist |
| 0094 | Giro sentado con barra | barbell seated twist |
| 0849 | Giro sentado con peso (sobre una pelota de estabilidad) | weighted seated twist (on stability ball) |
| 2399 | Giro sentado con polea | cable seated twist |
| 0211 | Giros rusos con polea (sobre pelota de estabilidad) | cable russian twists (on stability ball) |
| 0640 | Golpe con un brazo (con balón medicinal) | one arm slam (with medicine ball) |
| 3699 | Golpecito en el hombro | shoulder tap |
| 3698 | Inchworm v.2 | inchworm v. 2 |
| 0002 | Inclinación lateral a 45° | 45° side bend |
| 0096 | Inclinación lateral con barra (versión 2) | barbell side bent v. 2 |
| 3147 | Inclinación pélvica | pelvic tilt |
| 0276 | Insecto muerto | dead bug |
| 0777 | Lanzador de hechizos | spell caster |
| 0473 | Lucio colgante | hanging pike |
| 3314 | Maltés a horcajadas | straddle maltese |
| 3315 | Maltés completo | full maltese |
| 1496 | Mazo | sledge hammer |
| 3202 | Medio abdominal | half sit-up (male) |
| 3203 | Medio abdominal prisionero | prisoner half sit-up (male) |
| 0562 | Minas terrestres 180 | landmine 180 |
| 0517 | Molino de viento avanzado con pesas rusas | kettlebell advanced windmill |
| 0554 | Molino de viento con pesas rusas | kettlebell windmill |
| 0530 | Molino de viento doble con pesas rusas | kettlebell double windmill |
| 0641 | Otis arriba | otis up |
| 1687 | Paso posterior hasta alcance por encima de la cabeza | posterior step to overhead reach |
| 0532 | Pesa rusa figura 8 | kettlebell figure 8 |
| 0274 | Piso crujiente | crunch floor |
| 3298 | Plancha a horcajadas | straddle planche |
| 3239 | Plancha con toque de hombros desde rodillas | kneeling plank tap shoulder (male) |
| 3301 | Plancha de rana | frog planche |
| 0464 | Plancha frontal con giro | front plank with twist |
| 2135 | Plancha frontal con peso | weighted front plank |
| 3663 | Plancha invertida con elevación de piernas | reverse plank with leg lift |
| 3544 | Plancha lateral inclinada con peso corporal | bodyweight incline side plank |
| 3300 | Plancha magra | lean planche |
| 3665 | Plancha Power Point | power point plank |
| 3299 | Planche completo | full planche |
| 0524 | Press inclinado con pesas rusas | kettlebell bent press |
| 0979 | Press Pallof horizontal con banda elástica | band horizontal pallof press |
| 1015 | Press Pallof vertical con banda elástica | band vertical pallof press |
| 2466 | Puente - alpinista (cuerpo cruzado) | bridge - mountain climber (cross body) |
| 0705 | Puente lateral v.2 | side bridge v. 2 |
| 1471 | Pulgada | inchworm |
| 2312 | Recostado codo a rodilla | lying elbow to knee |
| 0084 | Rodillo con barra | barbell rollerout |
| 0971 | Rodillo de rueda asistido por banda elástica | band assisted wheel rollerout |
| 0796 | Rodillo de rueda de pie | standing wheel rollerout |
| 0857 | Rueda rodante | wheel rollerout |
| 0508 | Sentadillas janda | janda sit-up |
| 3119 | Sentadillas para ir al baño | potty squat |
| 3419 | Sentarse en el suelo | l-sit on floor |
| 2204 | Sierra de rodillos | roller body saw |
| 2963 | Silla de capitán, elevación de piernas rectas | captains chair straight leg raise |
| 0858 | Sprints de viento | wind sprints |
| 0570 | Tirón de piernas en banco plano | leg pull in flat bench |
| 3213 | Toque alterno de pies | side-to-side toe touch (male) |
| 1468 | Toque del dedo del pie con giro de cangrejo | crab twist toe touch |
| 0006 | Toques alternos de talón | alternate heel touchers |
| 3420 | V-sit en el suelo | v-sit on floor |
| 0174 | Volteo de judo en polea | cable judo flip |
| 1688 | Zancada con giro | lunge with twist |

## Piernas (227)

| ID | Nombre propuesto | Nombre original |
|---|---|---|
| 1774 | Abducción de cadera con puente lateral | side bridge hip abduction |
| 3006 | Abducción de cadera sentado con banda elástica de resistencia | resistance band seated hip abduction |
| 0597 | Abducción de cadera sentado en máquina | lever seated hip abduction |
| 0710 | Abducción lateral de cadera | side hip abduction |
| 1427 | Abductor externo de cadera con pierna estirada | straight leg outer hip abductor |
| 1418 | Abrazar a los entusiastas contra el pecho | hug keens to chest |
| 3667 | Aducción de cadera acostada de lado | side lying hip adduction (male) |
| 0168 | Aducción de cadera con polea | cable hip adduction |
| 1775 | Aducción de cadera en plancha lateral | side plank hip adduction |
| 0598 | Aducción de cadera sentado en máquina | lever seated hip adduction |
| 3888 | Arranque de un brazo con mancuernas | dumbbell one arm snatch |
| 0984 | Banda elástica acostada cadera rotación interna | band lying hip internal rotation |
| 0044 | Buenos días con barra | barbell good morning |
| 0115 | Buenos días con piernas rígidas y barra | barbell stiff leg good morning |
| 0090 | Buenos días sentado con barra | barbell seated good morning |
| 3759 | Buenos días sentado en máquina | lever seated good morning |
| 0628 | Caminata monstruosa | monster walk |
| 0535 | Cargada colgante con pesa rusa | kettlebell hang clean |
| 0295 | Cargada con mancuernas | dumbbell clean |
| 0648 | Cargada de potencia | power clean |
| 0028 | Cargada y press con barra | barbell clean and press |
| 0795 | Curl de pie con una sola pierna | standing single leg curl |
| 0496 | Curl de piernas inverso (apoyo en banco) | inverse leg curl (bench support) |
| 2400 | Curl de piernas inverso (en máquina de dominadas con polea) | inverse leg curl (on pull-up cable machine) |
| 3235 | Curl de piernas inverso asistido por polea | cable assisted inverse leg curl |
| 0697 | Curl de piernas inverso autoasistido | self assisted inverse leg curl |
| 1766 | Curl de piernas inverso autoasistido | self assisted inverse leg curl |
| 0696 | Curl de piernas inverso autoasistido (en el suelo) | self assisted inverse leg curl (on floor) |
| 0599 | Curl de piernas sentado en máquina | lever seated leg curl |
| 0016 | Curl femoral asistido boca abajo | assisted prone hamstring |
| 3195 | Curl femoral tumbado a dos piernas en máquina | lever lying two-one leg curl |
| 0339 | Curl femoral tumbado con mancuerna | dumbbell lying femoral |
| 0730 | Diapositiva de plataforma con una sola pierna | single leg platform slide |
| 1417 | Ejercicio con pelota, patada diagonal con una pierna, curl de isquiotibiales | exercise ball one legged diagonal kick hamstring curl |
| 1604 | El mayor estiramiento del mundo | world greatest stretch |
| 1408 | Elevación de cadera con banda elástica | band hip lift |
| 1466 | Elevación de cadera con giro | twist hip lift |
| 3193 | Elevación de glúteos | glute-ham raise |
| 1713 | Estiramiento asistido de cuádriceps boca abajo | assisted prone lying quads stretch |
| 1712 | Estiramiento de aductores tumbado de lado con asistencia | assisted side lying adductor stretch |
| 2202 | Estiramiento de cadera con rodillo | roller hip stretch |
| 0613 | Estiramiento de cuádriceps acostado (de lado) | lying (side) quads stretch |
| 1512 | Estiramiento de cuádriceps en cuadrupedia | all fours squad stretch |
| 1424 | Estiramiento de glúteos sentado | seated glute stretch |
| 1709 | Estiramiento de glúteos tumbado con asistencia | assisted lying glutes stretch |
| 1710 | Estiramiento de glúteos y piriforme tumbado con asistencia | assisted lying gluteus and piriformis stretch |
| 1511 | Estiramiento de isquiotibiales | hamstring stretch |
| 1560 | Estiramiento de isquiotibiales sentado con pelota de ejercicio | exercise ball seated hamstring stretch |
| 1599 | Estiramiento de isquiotibiales y pantorrillas de pie con correa | standing hamstring and calf stretch with strap |
| 1576 | Estiramiento de los isquiotibiales con la pierna hacia arriba | leg up hamstring stretch |
| 2571 | Estiramiento de rana mecedora | rocking frog stretch |
| 2567 | Estiramiento del piriforme sentado | seated piriformis stretch |
| 1419 | Estiramiento en cruz de hierro | iron cross stretch |
| 1548 | Estiramiento extendido de la pierna de la silla | chair leg extended stretch |
| 2205 | Estiramiento lateral de cadera con rodillo | roller hip lat stretch |
| 0991 | Extensión de cadera con banda elástica | band pull through |
| 0980 | Extensión de cadera con banda elástica inclinada | band bent-over hip extension |
| 0228 | Extensión de cadera con polea | cable standing hip extension |
| 0130 | Extensión de cadera en banco | bench hip extension |
| 2286 | Extensión de cadera en máquina v.2 | lever hip extension v. 2 |
| 3007 | Extensión de pierna con banda elástica de resistencia | resistance band leg extension |
| 0585 | Extensión de pierna en máquina | lever leg extension |
| 0778 | Flexión de araña hacia arriba | spider crawl push up |
| 0661 | Flexión de brazos patada interior de la pierna | push-up inside leg kick |
| 0642 | Flexión de patada exterior | outside leg kick push-up |
| 3662 | Flexión de pica a cobra | pike-to-cobra push-up |
| 0586 | Flexión de piernas acostada en máquina | lever lying leg curl |
| 0582 | Flexión de piernas arrodillada en máquina | lever kneeling leg curl |
| 1564 | Flexor intermedio de cadera y estiramiento de cuádriceps | intermediate hip flexor and quad stretch |
| 3639 | Giro acostado con la rodilla doblada | bent knee lying twist (male) |
| 3236 | Hip Thrust con banda elástica de rodillas | resistance band hip thrusts on knees (female) |
| 0058 | Hip Thrust con barra | barbell lying lifting (on hip) |
| 1423 | Hiper reversa en banco plano | reverse hyper on flat bench |
| 0675 | Hiperextensión inversa (sobre pelota de estabilidad) | reverse hyper extension (on stability ball) |
| 0593 | Hiperextensión inversa en máquina | lever reverse hyperextension |
| 1422 | Inclinación pélvica hacia el puente | pelvic tilt into bridge |
| 0551 | Levantamiento turco con pesa rusa (estilo sentadilla) | kettlebell turkish get up (squat style) |
| 2133 | Los agricultores caminan | farmers walk |
| 1585 | Los corredores se estiran | runners stretch |
| 3561 | Marcha del puente de glúteos | glute bridge march |
| 0624 | Marcha sentada (pared) | march sit (wall) |
| 0536 | Paso de zancada con pesas rusas | kettlebell lunge pass through |
| 0555 | Patada, sentarse | kick out sit |
| 0459 | Patadas agitadas | flutter kicks |
| 3433 | Patadas de nadador v. 2 | swimmer kicks v. 2 (male) |
| 1416 | Pelota de ejercicio con una pierna propensa a la rotación de la parte inferior del cuerpo | exercise ball one leg prone lower body rotation |
| 1559 | Pelota de ejercicios para estirar los flexores de la cadera | exercise ball hip flexor stretch |
| 1023 | Peso muerto con banda elástica y espalda recta y piernas rígidas | band straight back stiff leg deadlift |
| 0032 | Peso muerto con barra | barbell deadlift |
| 0811 | Peso muerto con barra trampa | trap bar deadlift |
| 0116 | Peso muerto con barra y pierna recta | barbell straight leg deadlift |
| 0300 | Peso muerto con mancuernas | dumbbell deadlift |
| 0434 | Peso muerto con mancuernas y piernas rectas | dumbbell straight leg deadlift |
| 1009 | Peso muerto con pierna rígida con banda elástica | band stiff leg deadlift |
| 0432 | Peso muerto con piernas rígidas y mancuernas | dumbbell stiff leg deadlift |
| 0157 | Peso muerto con polea | cable deadlift |
| 1756 | Peso muerto con una sola pierna con barra | barbell single leg deadlift |
| 1757 | Peso muerto con una sola pierna con mancuernas | dumbbell single leg deadlift |
| 0578 | Peso muerto en máquina | lever deadlift |
| 0066 | Peso muerto lateral con barra y un brazo | barbell one arm side deadlift |
| 2805 | Peso muerto rumano a una pierna con mancuerna y apoyo en cajón | dumbbell single leg deadlift with stepbox support |
| 0085 | Peso muerto rumano con barra | barbell romanian deadlift |
| 1459 | Peso muerto rumano con mancuernas | dumbbell romanian deadlift |
| 0752 | Peso muerto smith | smith deadlift |
| 0117 | Peso muerto sumo con barra | barbell sumo deadlift |
| 3552 | Pies rápidos v.2 | quick feet v. 2 |
| 1494 | Postura de yoga de mariposa | butterfly yoga pose |
| 1582 | Postura del dedo gordo reclinado con cuerda | reclining big toe pose with rope |
| 1463 | Prensa de piernas a 45° en trineo (vista lateral) | sled 45° leg press (side pov) |
| 1464 | Prensa de piernas a 45° en trineo (vista posterior) | sled 45в° leg press (back pov) |
| 2287 | Prensa de piernas alterna en máquina | lever alternate leg press |
| 0739 | Prensa de piernas en trineo a 45 ° | sled 45в° leg press |
| 0760 | Prensa de piernas smith | smith leg press |
| 2611 | Prensa horizontal unilateral de piernas en máquina | lever horizontal one leg press |
| 0668 | Puente de declinado trasero | rear decline bridge |
| 3013 | Puente de glúteos bajo en el suelo | low glute bridge on floor |
| 1409 | Puente de glúteos con barra | barbell glute bridge |
| 3562 | Puente de glúteos con barra y dos piernas en un banco | barbell glute bridge two legs on bench (male) |
| 3523 | Puente de glúteos con dos piernas en un banco | glute bridge two legs on bench (male) |
| 3645 | Puente de una sola pierna con la pierna extendida | single leg bridge with outstretched leg |
| 3533 | Quads | quads |
| 1003 | Remo en sentadilla con banda elástica | band squat row |
| 0996 | Rotación interna de cadera sentado con banda elástica | band seated hip internal rotation |
| 1472 | Salto hacia adelante | forward jump |
| 1473 | Salto hacia atrás | backward jump |
| 1587 | Secuencia de postura sentada de gran ángulo | seated wide angle pose sequence |
| 0786 | Sentadilla | squat jerk |
| 0124 | Sentadilla ancha con barra | barbell wide squat |
| 0043 | Sentadilla completa con barra | barbell full squat |
| 1462 | Sentadilla completa con barra (vista lateral) | barbell full squat (side pov) |
| 1461 | Sentadilla completa con barra (vista posterior) | barbell full squat (back pov) |
| 3281 | Sentadilla completa smith | smith full squat |
| 1004 | Sentadilla con banda elástica | band squat |
| 0102 | Sentadilla con barra (de rodillas) | barbell squat (on knees) |
| 1436 | Sentadilla con barra alta | barbell high bar squat |
| 1435 | Sentadilla con barra baja | barbell low bar squat |
| 1434 | Sentadilla con barra baja Smith | smith low bar squat |
| 0063 | Sentadilla con barra en posición estrecha | barbell narrow stance squat |
| 2798 | Sentadilla con barra, salto, paso, zancada trasera | barbell squat jump step rear lunge |
| 0413 | Sentadilla con mancuernas | dumbbell squat |
| 2803 | Sentadilla con mancuernas | dumbbell supported squat |
| 1705 | Sentadilla con pelota bosu | squat on bosu ball |
| 0852 | Sentadilla con peso | weighted squat |
| 0544 | Sentadilla con pistola con pesas rusas | kettlebell pistol squat |
| 0514 | Sentadilla con salto | jump squat |
| 0053 | Sentadilla con salto con barra | barbell jump squat |
| 1420 | Sentadilla con salto de rodillas | kneeling jump squat |
| 0513 | Sentadilla con salto v.2 | jump squat v. 2 |
| 3543 | Sentadilla con salto y caída con peso corporal | bodyweight drop jump squat |
| 1476 | Sentadilla con una pierna | one leg squat |
| 0068 | Sentadilla con una pierna con barra | barbell one leg squat |
| 1759 | Sentadilla con una sola pierna (pistola) masculino | single leg squat (pistol) male |
| 0411 | Sentadilla con una sola pierna con mancuernas | dumbbell single leg squat |
| 3769 | Sentadilla de reverencia | curtsey squat |
| 2810 | Sentadilla dividida con barra v.2 | barbell split squat v. 2 |
| 2812 | Sentadilla dividida con mancuernas | dumbbell step-up split squat |
| 1001 | Sentadilla dividida con una sola pierna con banda elástica | band single leg split squat |
| 0410 | Sentadilla dividida con una sola pierna con mancuernas | dumbbell single leg split squat |
| 0768 | Sentadilla dividida con una sola pierna smith | smith single leg split squat |
| 0099 | Sentadilla dividida con una sola pierna y barra | barbell single leg split squat |
| 0987 | Sentadilla dividida con una sola pierna y un brazo con banda elástica | band one arm single leg split squat |
| 0809 | Sentadilla dividida suspendida | suspended split squat |
| 0026 | Sentadilla en banco con barra | barbell bench squat |
| 0291 | Sentadilla en banco con mancuernas | dumbbell bench squat |
| 1760 | Sentadilla en copa con mancuernas | dumbbell goblet squat |
| 0534 | Sentadilla en copa con pesas rusas | kettlebell goblet squat |
| 0750 | Sentadilla en silla smith | smith chair squat |
| 0743 | Sentadilla en trineo | sled hack squat |
| 0744 | Sentadilla en trineo | sled lying squat |
| 3194 | Sentadilla frankenstein | frankenstein squat |
| 0042 | Sentadilla frontal con barra | barbell front squat |
| 0039 | Sentadilla frontal con barra en el pecho | barbell front chest squat |
| 0029 | Sentadilla frontal con barra y agarre de cargada | barbell clean-grip front squat |
| 0533 | Sentadilla frontal con pesas rusas | kettlebell front squat |
| 0024 | Sentadilla frontal en banco con barra | barbell bench front squat |
| 1433 | Sentadilla frontal Smith (agarre cargada) | smith front squat (clean grip) |
| 0046 | Sentadilla hack con barra | barbell hack squat |
| 0741 | Sentadilla hack más cerca del trineo | sled closer hack squat |
| 1686 | Sentadilla hasta alcanzar la altura de la cabeza con giro | squat to overhead reach with twist |
| 0051 | Sentadilla jefferson con barra | barbell jefferson squat |
| 0098 | Sentadilla lateral con barra | barbell side split squat |
| 0097 | Sentadilla lateral con barra v.2 | barbell side split squat v. 2 |
| 1489 | Sentadilla mariquita | sissy squat |
| 0851 | Sentadilla mariquita con peso | weighted sissy squat |
| 0371 | Sentadilla pliométrica con mancuernas | dumbbell plyo squat |
| 0101 | Sentadilla rápida con barra | barbell speed squat |
| 0770 | Sentadilla smith | smith squat |
| 0755 | Sentadilla smith hack | smith hack squat |
| 0069 | Sentadilla sobre la cabeza con barra | barbell overhead squat |
| 3142 | Sentadilla sumo smith | smith sumo squat |
| 1545 | Sentadilla zercher completa con barra | barbell full zercher squat |
| 0127 | Sentadilla zercher con barra | barbell zercher squat |
| 3643 | Sentadillas cosacas con peso | weighted cossack squats (male) |
| 2368 | Sentadillas divididas | split squats |
| 1685 | Sentadillas hasta alcanzar la altura de la cabeza | squat to overhead reach |
| 3132 | Sentadillas para ir al baño con apoyo | potty squat with support |
| 0749 | Smith con la rodilla doblada, buenos días | smith bent knee good morning |
| 1008 | Subida al cajón con banda elástica | band step-up |
| 0114 | Subida al cajón con barra | barbell step-up |
| 0431 | Subida al cajón con mancuernas | dumbbell step-up |
| 2808 | Sumo con mancuernas | dumbbell sumo pull through |
| 0549 | Swing con pesas rusas | kettlebell swing |
| 0020 | Tabla de equilibrio | balance board |
| 0196 | Tirar del polea (con cuerda) | cable pull through (with rope) |
| 0074 | Tirón con barra | barbell rack pull |
| 0776 | Tirón de arrancada | snatch pull |
| 3214 | Toque circular de pies con brazos separados | arms apart circular toe touch (male) |
| 3215 | Toque circular de pies con manos entrelazadas a la espalda | hands reversed clasped circular toe touch (male) |
| 3218 | Toque circular de pies con manos invertidas y entrelazadas | hands clasped circular toe touch (male) |
| 3212 | Toque de pies básico | basic toe touch (male) |
| 1425 | Trineo 45 grados prensa de una pierna | sled 45 degrees one leg press |
| 0740 | Trineo con press de piernas de 45° | sled 45в° leg wide press |
| 2459 | Volteo de neumáticos | tire flip |
| 0077 | Zancada atrás con barra (versión 2) | barbell rear lunge v. 2 |
| 1460 | Zancada caminando | walking lunge |
| 0054 | Zancada con barra | barbell lunge |
| 0336 | Zancada con mancuernas | dumbbell lunge |
| 2796 | Zancada con mancuernas | dumbbell step-up lunge |
| 3582 | Zancada con salto | lunge with jump |
| 0769 | Zancada de sprint de smith | smith sprint lunge |
| 3642 | Zancada elástica con peso | weighted stretch lunge |
| 3470 | Zancada hacia adelante | forward lunge (male) |
| 3635 | Zancada hacia adelante contralateral con mancuernas | dumbbell contralateral forward lunge |
| 1410 | Zancada lateral con barra | barbell lateral lunge |
| 3644 | Zancada ponderada con columpio | weighted lunge with swing |
| 0078 | Zancada trasera con barra | barbell rear lunge |
| 0381 | Zancada trasera con mancuernas | dumbbell rear lunge |

## Pantorrillas (59)

| ID | Nombre propuesto | Nombre original |
|---|---|---|
| 1368 | Círculos de tobillo | ankle circles |
| 3240 | Ejercicio con pelota en la pared elevación de pantorrilla (pelota de tenis entre las rodillas) | exercise ball on the wall calf raise (tennis ball between knees) |
| 3241 | Ejercicio con pelota en la pared elevación de pantorrilla (pelota de tenis entre los tobillos) | exercise ball on the wall calf raise (tennis ball between ankles) |
| 1382 | Ejercicio con pelota en la pared, elevación de pantorrillas | exercise ball on the wall calf raise |
| 0763 | Elevaciones de pantorrilla inversas de Smith | smith reverse calf raises |
| 1394 | Elevaciones de pantorrilla inversas de Smith | smith reverse calf raises |
| 1253 | Elevación de gemelos tipo burro en máquina | lever donkey calf raise |
| 1376 | Elevación de pantorrilla a una pierna de pie en polea | cable standing one leg calf raise |
| 0108 | Elevación de pantorrilla con barra de pie | barbell standing leg calf raise |
| 1369 | Elevación de pantorrilla con dos piernas con banda elástica - (banda elástica debajo de ambas piernas) v.2 | band two legs calf raise - (band under both legs) v. 2 |
| 1380 | Elevación de pantorrilla con mancuerna sentado con una pierna - agarre de martillo | dumbbell seated one leg calf raise - hammer grip |
| 1381 | Elevación de pantorrilla con mancuerna sentado con una pierna y palma hacia arriba | dumbbell seated one leg calf raise - palm up |
| 0773 | Elevación de pantorrilla con pierna de pie de Smith | smith standing leg calf raise |
| 1387 | Elevación de pantorrilla con una pierna en el suelo | one leg floor calf raise |
| 0400 | Elevación de pantorrilla con una pierna sentado con mancuernas | dumbbell seated one leg calf raise |
| 0727 | Elevación de pantorrilla con una sola pierna (con mancuernas) | single leg calf raise (on a dumbbell) |
| 0999 | Elevación de pantorrilla con una sola pierna con banda elástica | band single leg calf raise |
| 0409 | Elevación de pantorrilla con una sola pierna con mancuernas | dumbbell single leg calf raise |
| 1372 | Elevación de pantorrilla de pie con barra | barbell standing calf raise |
| 0417 | Elevación de pantorrilla de pie con mancuernas | dumbbell standing calf raise |
| 0284 | Elevación de pantorrilla en burro | donkey calf raise |
| 0833 | Elevación de pantorrilla en burro con peso | weighted donkey calf raise |
| 1386 | Elevación de pantorrilla en burro con una pierna | one leg donkey calf raise |
| 1393 | Elevación de pantorrilla en el suelo con una pierna smith | smith one leg floor calf raise |
| 0742 | Elevación de pantorrilla en ángulo hacia adelante en trineo | sled forward angled calf raise |
| 1000 | Elevación de pantorrilla inversa con una sola pierna y banda elástica | band single leg reverse calf raise |
| 0088 | Elevación de pantorrilla sentado con barra | barbell seated calf raise |
| 1371 | Elevación de pantorrilla sentado con barra | barbell seated calf raise |
| 1379 | Elevación de pantorrilla sentado con mancuernas | dumbbell seated calf raise |
| 0594 | Elevación de pantorrilla sentado en máquina | lever seated calf raise |
| 1375 | Elevación de pantorrillas con polea | cable standing calf raise |
| 1490 | Elevación de pantorrillas de pie (en una escalera) | standing calf raise (on a staircase) |
| 0111 | Elevación de pantorrillas de pie con barra y balanceo | barbell standing rocking leg calf raise |
| 1373 | Elevación de pantorrillas de pie con peso corporal | bodyweight standing calf raise |
| 0605 | Elevación de pantorrillas de pie en máquina | lever standing calf raise |
| 1370 | Elevación de pantorrillas en el suelo con barra | barbell floor calf raise |
| 1385 | Elevación de pantorrillas sentado en prensa de piernas | lever seated squat calf raise on leg press machine |
| 1396 | Elevación del dedo del pie smith | smith toe raise |
| 1378 | Estiramiento de pantorrilla con cuerda | calf stretch with rope |
| 1377 | Estiramiento de pantorrilla con las manos contra la pared | calf stretch with hands against wall |
| 1407 | Estiramiento de pantorrilla con las manos contra la pared | calf push stretch with hands against wall |
| 1390 | Estiramiento de pantorrilla sentado | seated calf stretch (male) |
| 1708 | Estiramiento de pantorrillas asistido | assisted lying calves stretch |
| 1388 | Estiramiento de peroneos | peroneals stretch |
| 0257 | Estiramiento de rodillas en círculos | circles knee stretch |
| 1389 | Estiramiento del tibial posterior | posterior tibialis stretch |
| 1383 | Hackear la elevación de pantorrillas | hack calf raise |
| 1384 | Hackear una elevación de pantorrilla con una pierna | hack one leg calf raise |
| 2315 | Pantorrilla rotatoria en máquina | lever rotary calf |
| 1397 | Pantorrillas de pie | standing calves |
| 1398 | Pantorrillas de pie, estiramiento de pantorrillas | standing calves calf stretch |
| 1391 | Prensa de pantorrillas en trineo sobre prensa de piernas | sled calf press on leg press |
| 2289 | Press de pantorrilla en máquina | lever calf press |
| 2335 | Press de pantorrilla sentado en máquina | lever seated calf press |
| 2334 | Press de pantorrillas tumbada en trineo | sled lying calf press |
| 1374 | Salto de caja con estabilización de una pierna | box jump down with one leg stabilization |
| 1395 | Smith sentado con elevación de pantorrilla con una pierna | smith seated one leg calf raise |
| 0738 | Trineo 45° press de pantorrillas | sled 45в° calf press |
| 1392 | Trineo con una pierna, prensa de pantorrillas sobre prensa de piernas | sled one leg calf press on leg press |

## Cardio (29)

| ID | Nombre propuesto | Nombre original |
|---|---|---|
| 0630 | Alpinista | mountain climber |
| 2331 | Bicicleta elíptica | cycle cross trainer |
| 1160 | Burpee | burpee |
| 1201 | Burpee con mancuernas | dumbbell burpee |
| 0501 | Burpee con salto de tijera | jack burpee |
| 3655 | Caminar con las rodillas altas | walking high knees lunge |
| 2141 | Caminar elíptica | walk elliptical cross trainer |
| 3666 | Caminar en cinta inclinada | walking on incline treadmill |
| 2311 | Caminar en una cinta de correr | walking on stepmill |
| 0798 | Caminata en bicicleta estática | stationary bike walk |
| 3637 | Carrera de ruedas | wheel run |
| 3656 | Carrera de zancada corta | short stride run |
| 2138 | Carrera en bicicleta estática v. 3 | stationary bike run v. 3 |
| 0684 | Carrera en máquina | run (equipment) |
| 0685 | Correr | run |
| 3638 | Empujar para correr | push to run |
| 3360 | Gatear como oso | bear crawl |
| 3221 | Media sentadilla | half knee bends (male) |
| 3671 | Paso de esquí | ski step |
| 3672 | Paso hacia adelante y atrás | back and forth step |
| 3636 | Rodilla alta contra la pared | high knee against wall |
| 2612 | Saltar la cuerda | jump rope |
| 3223 | Salto de estrella | star jump (male) |
| 3224 | Salto de tijera | jack jump (male) |
| 3222 | Salto en semi sentadilla | semi squat jump (male) |
| 3220 | Saltos a horcajadas | astride jumps (male) |
| 3361 | Saltos de patinador | skater hops |
| 3219 | Saltos de tijera | scissor jumps (male) |
| 3318 | Swing 360 | swing 360 |

## Cuello (2)

| ID | Nombre propuesto | Nombre original |
|---|---|---|
| 0716 | Estiramiento lateral del cuello | side push neck stretch |
| 1403 | Estiramiento lateral del cuello | neck side stretch |
