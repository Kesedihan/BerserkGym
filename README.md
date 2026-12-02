# BerserkGym

Ecosistema para gestionar un gimnasio y gamificar el entrenamiento: suscripciones, pase QR, rutinas,
registro de cargas, rangos musculares RPG, rachas, comunidad, retos y panel de administración.

| Capa | Tecnología |
|---|---|
| API | Java 21 · Spring Boot 4 · Spring Security (JWT) · JPA/Hibernate · Flyway |
| Base de datos | PostgreSQL 16 (Supabase en la nube · Docker en local) |
| Web | React 19 · TypeScript · Vite · Tailwind CSS v4 · TanStack Query · Zustand |
| Móvil | Capacitor 7 (la misma web empaquetada como app Android / iOS) |
| Despliegue | Render (blueprint en `render.yaml`) |

La arquitectura y las decisiones de diseño están en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```
BerserkGym/
├── backend/            API REST Spring Boot (monolito modular por funcionalidad)
├── frontend/           Web React + proyecto Capacitor (android/)
├── docs/               Arquitectura
├── docker-compose.yml  PostgreSQL local (puerto 5433)
└── render.yaml         Despliegue en Render
```

## Arranque local

Requisitos: Java 21 y Node.js 20+ (Docker solo si vas a usar la base de datos local). Maven no hace falta (se usa `mvnw`).

```powershell
# Requisitos: Java 21, Node.js 20+ y npm.
# Terminal 1: API → http://localhost:8080
cd .\backend
.\mvnw.cmd spring-boot:run

# Terminal 2, desde la raíz del proyecto: web → http://localhost:5173
cd .\frontend
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm ci
npm run dev
```

La API lee `backend/.env`. Si contiene la configuración de Supabase Session Pooler, la API local usa la base de
datos en la nube y no requiere Docker. Al iniciar, Flyway aplica las migraciones pendientes; la migración
colombiana convierte los importes existentes por el factor aprobado de 1.250. El backend no genera atletas ni
actividad ficticia. La migración V4 retira el inventario de ejemplo y los ejercicios semilla que aún no estén
ligados a rutinas o entrenamientos.

Para usar PostgreSQL local en lugar de Supabase, abre una terminal desde la raíz y ejecuta:

```powershell
docker compose up -d db
cd .\backend
$env:DB_HOST = "localhost"
$env:DB_PORT = "5433"
$env:DB_NAME = "berserkgym"
$env:DB_USER = "berserk"
$env:DB_PASSWORD = "berserk"
$env:DB_SSLMODE = "prefer"
$env:DB_SCHEMA = "public"
.\mvnw.cmd spring-boot:run
```

El primer administrador se crea con `ADMIN_PHONE` y `ADMIN_PASSWORD` si aún no existe uno. No se crean cuentas
de atletas ni actividad ficticia.
Para empezar de cero la base local: `docker compose down -v`.

### Usar Supabase como base de datos

1. Crea un proyecto en [supabase.com](https://supabase.com) y apunta la contraseña de la base de datos.
2. Botón **Connect** → **Connection String** → método **Session pooler** (puerto 5432).
   No uses la *Direct connection* (solo IPv6) ni el *Transaction pooler* (6543, incompatible con Flyway).
3. En PowerShell, copia la plantilla: `Copy-Item backend\.env.example backend\.env`, y rellena
   `DB_HOST`, `DB_USER` (`postgres.<project-ref>`) y `DB_PASSWORD`.
4. Arranca la API desde `backend\`: `.\mvnw.cmd spring-boot:run`. Flyway crea el esquema `berserkgym` y las tablas.
   No hace falta `docker compose`.

Las tablas van en el esquema `berserkgym` (no en `public`) para que la Data API de Supabase no las exponga con la
anon key. La web no usa claves de Supabase: siempre habla con la API.

### Tests

```powershell
cd .\backend
.\mvnw.cmd test
cd ..\frontend
npm run typecheck
npm test
```

## Instalar como PWA

La web se puede instalar desde un navegador compatible cuando se sirve por HTTPS (localhost también es válido
para desarrollo). En iPhone/iPad se debe abrir desde Safari y agregar a inicio; esto habilita las notificaciones
push web en versiones compatibles de iOS. Para probar la instalación y las actualizaciones localmente, ejecuta `npm run build` y
`npm run preview`; Vite no registra un service worker en modo `dev`. En navegadores que exponen
`beforeinstallprompt`, BerserkGym muestra el botón de instalación y solo abre el aviso después de que el usuario
lo pulsa. Si no está disponible, ofrece instrucciones: en iOS, abre la web en Safari y toca **Compartir** →
**Añadir a pantalla de inicio**; en otros navegadores, usa el menú **Instalar** o **Añadir a pantalla principal**.

El service worker precachea el shell y los recursos estáticos. Las rutinas consultadas, el borrador activo y la
cola de entrenamientos pendientes se guardan en IndexedDB, particionados por usuario; no se guardan credenciales
en el service worker. Al recuperar conexión o abrir de nuevo la app, las sesiones pendientes se envían con un
identificador idempotente para evitar duplicados. Cuando el navegador soporta Background Sync, el service worker
avisa a una ventana abierta para iniciar el envío; sin una ventana autenticada, la sincronización ocurre al abrir
la app. Si detecta una nueva versión, muestra una opción para actualizar. La recarga se bloquea mientras haya una
mutación pendiente o cambios de formulario sin guardar.

El inicio de sesión ofrece **Recuérdame**, activado por defecto: las sesiones persistentes se guardan en
`localStorage` y también en Capacitor Preferences en la app nativa; al desactivarlo se usa `sessionStorage`.
La caché de consultas en IndexedDB separa catálogo y plantillas públicas de los datos por cuenta, y elimina la
caché privada al cerrar sesión o cambiar de usuario.

## App móvil (Capacitor)

La app nativa es la misma web compilada dentro de un WebView. El proyecto Android ya está en `frontend/android`.
La instalación y las actualizaciones PWA aplican solo al navegador; las apps nativas se actualizan publicando
una nueva versión en Google Play o App Store. El service worker no actualiza la app nativa instalada.

```powershell
cd .\frontend
# La app no puede usar "localhost": apunta a tu PC o a Render
#   Emulador Android:  VITE_API_URL=http://10.0.2.2:8080
#   Móvil real:        VITE_API_URL=http://<IP-de-tu-PC>:8080
# Con API en http:// (solo desarrollo) exporta también CAP_ALLOW_HTTP=true
$env:VITE_API_URL = "http://10.0.2.2:8080"
npm run cap:android
```

- **iOS** requiere macOS con Xcode: `npx cap add ios && npm run cap:ios`.
- **Recarga en vivo en el móvil**: `CAP_SERVER_URL=http://<IP>:5173 npx cap sync` y `npm run dev`.
- **Push móvil**: usa Firebase (ver "Pendiente de configurar"). El servidor ya no envía Web Push; la instalación PWA y su funcionamiento offline se mantienen.

## Despliegue en Render

Producción usa **un solo Web Service Docker**: la imagen compila el frontend React y lo incluye en la API
Spring Boot. Render sirve la web y `/api` desde el mismo dominio; la base de datos permanece en Supabase.
`GET /ping` es un endpoint público para comprobar que la API responde; `/actuator/health` queda como health check
de Render.

1. Sube el repositorio a GitHub.
2. Render → **New → Blueprint** → elige el repo y sincroniza `render.yaml`; crea un único servicio `berserkgym`.
   Si lo configuras manualmente: runtime **Docker**, raíz vacía, Docker context `.`, Dockerfile
   `backend/Dockerfile` y health check `/actuator/health`.
3. Te pedirá `DB_HOST`, `DB_USER`, `DB_PASSWORD` (Session pooler de Supabase, ver arriba), `ADMIN_PHONE` /
   `ADMIN_PASSWORD` (solo se usan si la base no tiene ningún administrador), `FCM_CREDENTIALS_PATH` y las
   credenciales OAuth de Gmail (`GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_SENDER`).
   Sube el JSON de Firebase como **Secret File** en Render y asigna su ruta a `FCM_CREDENTIALS_PATH`;
   el perfil `prod` no iniciará sin credenciales válidas. `JWT_SECRET` se genera solo.
4. El frontend usa `/api` en el mismo origen, por lo que no necesita `VITE_API_URL` en Render. Para desarrollo
   local, `frontend/.env` sigue apuntando a `http://localhost:8080`.

La recuperación de contraseña envía un código de seis dígitos mediante Gmail API (HTTPS, sin SMTP). En Google
Cloud habilita Gmail API, crea credenciales OAuth para una aplicación web y autoriza una cuenta Gmail dedicada
con el scope `https://www.googleapis.com/auth/gmail.send`. Registra `https://developers.google.com/oauthplayground`
como URI de redirección. En OAuth Playground abre el engranaje, activa **Use your own OAuth credentials** e
ingresa el mismo Client ID y Client Secret; autoriza el scope y canjea el código para obtener el refresh token.
Configura
`GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` y `GMAIL_SENDER` en `backend/.env` o como secretos
del servicio Render; `GMAIL_SENDER` debe ser la cuenta autorizada. `FRONTEND_URL` apunta al dominio web donde se
abrirá el enlace de recuperación. El scope `gmail.send` es sensible y Google puede exigir verificación OAuth para
publicar la aplicación; si Google rechaza la autorización o el envío, la API devuelve un error.

> El plan gratuito de Render duerme el servicio tras un periodo sin uso; el primer acceso puede tardar. Supabase
> gratuito pausa el proyecto tras 7 días sin actividad (se reactiva desde su panel).

### Avisos automáticos de vencimiento

El socio, Admin y Recepción reciben avisos in-app cinco días antes del vencimiento y el mismo día. El aviso del
personal puede abrir WhatsApp con el texto listo; deben revisarlo y pulsar **Enviar**. Consulta
[la guía de recordatorios](docs/whatsapp-recordatorios.md) para los detalles y las limitaciones del plan gratuito de Render.

## Variables de entorno (API)

Se leen del entorno o de `backend/.env` (plantilla en `backend/.env.example`).

| Variable | Por defecto | Uso |
|---|---|---|
| `DB_HOST` / `DB_PORT` / `DB_NAME` / `DB_USER` / `DB_PASSWORD` | `localhost` / `5433` / `berserkgym` / `berserk` / `berserk` | PostgreSQL (Supabase: ver `backend/.env.example`) |
| `DB_SSLMODE` / `DB_SCHEMA` / `DB_POOL_SIZE` | `prefer` / `public` / `2` | Con Supabase: `require` / `berserkgym` / `2` |
| `JWT_SECRET` | clave de desarrollo | **Obligatorio en producción** (base64, ≥ 256 bits) |
| `JWT_ACCESS_TTL` / `QR_TTL` | `PT20M` / `PT5M` | Duración del access token y del pase QR |
| Refresh token | 60 días deslizantes (máximo absoluto 90 días) con “Recuérdame”; 24 horas sin la opción | Se rota en cada renovación; cierre de sesión revoca su familia |
| `GYM_TIMEZONE` | `America/Bogota` | Define "hoy" para rachas, vencimientos y afluencia |
| `EXPIRING_THRESHOLD_DAYS` | `5` | Días para considerar un plan "Por vencer" |
| `DEFAULT_MONTHLY_FEE` | `50000` | Cuota mensual inicial en COP (las tarifas activas se administran desde el panel) |
| `ADMIN_PHONE` / `ADMIN_PASSWORD` / `ADMIN_NAME` / `ADMIN_NICKNAME` | ver `application.yml` | Primer administrador (solo si no existe ninguno) |
| `CORS_ORIGINS` | localhost + Capacitor | Orígenes permitidos |
| `FRONTEND_URL` | `http://localhost:5173` | Enlaces en correos de recuperación |
| `FCM_CREDENTIALS_PATH` | vacío | Ruta al JSON de cuenta de servicio Firebase; requerido y validado al iniciar con el perfil `prod` |
| `GMAIL_CLIENT_ID` / `GMAIL_CLIENT_SECRET` / `GMAIL_REFRESH_TOKEN` / `GMAIL_SENDER` | vacío | OAuth de Gmail API para enviar recuperación de contraseñas |

Web (`frontend/.env`): `VITE_API_URL`, `VITE_CURRENCY` (`COP`), `VITE_LOCALE` (`es-CO`).

### Catálogo de ejercicios y rangos

En el primer arranque, la API carga 1.324 ejercicios del conjunto de datos
[hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset), fijado a la revisión
`7455efae41b330c265e7cd4b78dfa848e7ce5ebd`. Los nombres y las instrucciones del catálogo se muestran en español;
al iniciar, la API también actualiza los nombres de ejercicios de ese catálogo que ya existían en la base. Se excluyen
los GIF e imágenes de ese repositorio porque tienen una licencia independiente de Gym visual. Para 134 ejercicios
con nombre coincidente, se muestran 266 fotos JPG del conjunto de datos
[yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db), bajo Unlicense y fijado a
`f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5`. Se muestran 268 referencias a 266 fotos JPG, cargadas desde GitHub
cuando se necesitan; no se copian al repositorio ni se incorporan ejercicios o instrucciones adicionales, por lo que las instrucciones siguen en español.
Los demás ejercicios conservan el ícono de catálogo. La licencia de los datos e información de las fotos se incluye
en `backend/src/main/resources/data/EXERCISE-DATA-LICENSE.md`. Los nombres revisados, agrupados por zona muscular y con
el nombre original como referencia, están en [docs/EXERCISE-CATALOG-ES.md](docs/EXERCISE-CATALOG-ES.md).

El catálogo compartido puede buscarse desde Entrenar y usarse en rutinas personales o asignadas. Cada usuario puede
guardar ejercicios en su lista. El mapa muscular mantiene 10 niveles para cada uno de los 14 grupos específicos (incluidos aductores, abductores y
cuello), con umbrales de volumen histórico de 0, 5.000, 15.000, 35.000, 60.000, 100.000, 150.000, 220.000, 300.000
y 400.000 kg. Cada serie completada suma carga × repeticiones al músculo principal indicado por el catálogo; los 144
ejercicios cuyo objetivo principal son glúteos alimentan ese grupo en vez del de piernas. Los grupos genéricos
"Brazos" y "Piernas" no se aceptan al crear ejercicios. Este mapa mide trabajo acumulado, no fuerza máxima. Cardio no
suma a los rangos. En ejercicios de peso corporal se usa el peso del perfil cuando no se especifica una carga.

La fuerza relativa se muestra aparte para press de banca, sentadilla con barra y peso muerto. Usa el mejor 1RM
estimado por Epley a partir de series de 1–10 repeticiones, dividido por el peso corporal actual. Si la persona
configura su año de nacimiento y categoría de referencia en Perfil → Ajustes, también se compara con percentiles
OpenPowerlifting por edad, peso y sexo de competencia. La muestra son resultados IPF Raw, no la población general;
las etiquetas son orientativas y la estatura no participa. La referencia y su licencia/detalles están en
`backend/src/main/resources/data/OPENPOWERLIFTING-STRENGTH-REFERENCE.md`.

En **Panel → Ajustes** se pueden editar el nombre y la tarifa de los planes por día, semana, quincena (15 días) y
mes, y crear, activar, desactivar o eliminar los mensajes motivacionales de Inicio. Cada pago guarda su período,
nombre y valor; cambiar las tarifas no modifica pagos anteriores ni la cuota ya pagada. Los nuevos nombres de plan
se reflejan en los socios del mismo período.

El Administrador también puede crear cuentas de **Recepción** desde Ajustes o asignar ese rol desde Socios.
Recepción tiene acceso a Panel, Socios, Accesos, Equipos, Ajustes y Medallas. El acceso al módulo Atleta se asigna
por separado desde la ficha de Recepción; cuando está habilitado aparece un selector para alternar entre módulos.
El rol de **Entrenador** inicia en su módulo independiente, con Socios, Accesos, Rutinas y Medallas; desde el selector
puede cambiar al módulo Atleta, consultar su pase y registrar su ingreso escaneando el QR fijo de sede cuando ese
modo esté activo.

## Pendiente de configurar (necesita tus credenciales)

| Qué | Estado actual | Qué falta |
|---|---|---|
| Notificaciones push (RF-17) | FCM se envía a dispositivos Android/iOS; vencimiento y renovación son obligatorios, las demás categorías se pueden configurar por usuario. El perfil `prod` no inicia sin credenciales válidas. | Firebase y `FCM_CREDENTIALS_PATH`; las suscripciones Web heredadas se eliminan y no reciben envíos |
| Recuperación de contraseña por correo (RF-02) | Gmail API implementada; requiere OAuth y Gmail API habilitada | Variables `GMAIL_*` (ver `backend/.env.example`); Google puede exigir verificación OAuth del scope sensible |
| Fotos del diseño | Las tarjetas usan degradados de marca | Exportar imágenes de Figma a `frontend/public/images/` (`welcome.jpg`) o rellenar `imageUrl` de rutinas, ejercicios y retos |
| Pagos online | Las renovaciones se registran en recepción (CU-04) | No forma parte del alcance actual |
