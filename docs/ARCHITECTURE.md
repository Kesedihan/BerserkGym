# Arquitectura de BerserkGym

## 1. Visión general

```
┌──────────────────────────────┐    HTTPS / JSON + JWT    ┌─────────────────────────────┐
│ Navegador / PWA              │ ────────────────────────▶ │ Render: Spring Boot + React │
│ App Android/iOS (Capacitor)  │                           │ un Web Service Docker      │
└──────────────────────────────┘                           └──────────────┬──────────────┘
              ▲  push (FCM)                                               │ JPA / Flyway
              └───────────────── Firebase Cloud Messaging ◀───────────────┤
                                                                          ▼
                                                               ┌─────────────────────┐
                                                               │ PostgreSQL (Supabase)│
                                                               └─────────────────────┘
```

**Decisión clave: un solo frontend.** En lugar de Flutter + React, la web React se empaqueta con Capacitor
como app nativa. Así hay una única base de código de interfaz, el diseño es idéntico en web y móvil y los
plugins nativos (cámara, push, barra de estado, vibración) se usan solo cuando la app corre en el teléfono
(`src/lib/native.ts`). En el navegador esas funciones no hacen nada.

**Backend como monolito modular.** Para un gimnasio, un único servicio desplegable es más barato y simple
que microservicios. El código se organiza **por funcionalidad** (no por capa técnica), y cada paquete se
podría extraer a un servicio si algún día hiciera falta.

En Render, el Dockerfile compila React y lo empaqueta en los recursos estáticos de Spring Boot. La web y la
API `/api` comparten dominio; en desarrollo local se pueden ejecutar por separado con Vite y Spring Boot.

## 2. Backend (`backend/src/main/java/com/berserkgym`)

| Paquete | Responsabilidad | Requisitos |
|---|---|---|
| `auth` | Registro, login, refresh token rotativo, recuperación con código de 6 dígitos | RF-01, RF-02 |
| `security` | JWT (HS256), filtro de autenticación, roles `USER` / `TRAINER` / `RECEPTION` / `ADMIN`, CORS | RF-03, RNF-01 |
| `user` | Usuario, perfil, peso corporal, endpoint de Inicio | RF-13 |
| `subscription` | Estado del plan (Activo / Por vencer / Vencido), renovación, pagos, recordatorios | RF-04, RF-17 |
| `access` | Pase QR firmado y rotativo, validación en recepción, registro de asistencia | RF-05, RF-18, CU-01 |
| `equipment` | Inventario, mantenimiento y costes, impacto en rutinas | RF-19 |
| `exercise` | Catálogo filtrable con disponibilidad en tiempo real, galería de imágenes, videos y alternativas | RF-07 |
| `routine` | Rutinas personales, plantillas reutilizables, rutinas asignadas y planes del entrenador | RF-06, RF-07, RF-19 |
| `workout` | Registro de series y orquestación de "Completar entrenamiento" | RF-08, CU-02 |
| `gamification` | Rangos por músculo, XP y niveles, rachas con congelador, medallas | RF-09, RF-10 |
| `social` | Amistades, buscador, feed, likes y comentarios | RF-11 |
| `challenge` | Retos oficiales y comunitarios, progreso automático, recompensas | RF-12, CU-03 |
| `leaderboard` | Rankings de fuerza, volumen, racha y consistencia | RF-12 |
| `admin` | Dashboard financiero con histórico mensual de pagos, mapa de afluencia, directorio de socios, notas | RF-14 a RF-17 |
| `notification` | Notificaciones in-app + push (FCM opcional); activación push web deshabilitada en el cliente | RF-17 |
| `seed` | Administrador inicial (solo si no existe) | — |

Cada módulo sigue `Controller → Service (@Transactional) → Repository (Spring Data JPA) → Entity`, y
devuelve DTOs (`record`), nunca entidades. Los errores de negocio lanzan `ApiException` y se traducen a
`{status, code, message, fields}` en `GlobalExceptionHandler`.

### Flujo CU-02 · Completar entrenamiento

Todo ocurre en **una sola transacción** de `WorkoutService.complete`:

1. Guarda la sesión y sus series; detecta un récord personal comparando con la mejor marca previa.
2. `RankService` suma el volumen por grupo muscular y recalcula su nivel (umbrales en `RankRules`).
3. `StreakService` registra el día de actividad y avanza la racha.
4. `XpService` otorga XP (base + volumen + niveles subidos + récord).
5. `ChallengeService` suma progreso a los retos activos y reparte recompensas al completarlos.
6. El feed no necesita escritura extra: es una consulta sobre las sesiones de tus amigos.

### Reglas de negocio relevantes

- **Suscripción**: `plan_expires_at` es el último día con acceso (inclusive). *Vencido* si la fecha ya pasó;
  *Por vencer* si quedan ≤ `EXPIRING_THRESHOLD_DAYS` días (5 por defecto). Renovar suma meses desde el
  vencimiento actual si aún está vigente (no pierde días) o desde hoy si ya venció.
- **Racha**: un día cuenta si hubo entrenamiento o acceso validado. El congelador (1) cubre un único día
  sin actividad y se recarga tras 7 días activos.
- **Retos**: el volumen en kg es **colectivo** (barra compartida, CU-03 paso 5). Días entrenados, 1RM y
  asistencia consecutiva son **individuales**.
- **Multimedia de ejercicios**: hasta tres imágenes se guardan en el catálogo; los videos se suben al
  almacenamiento de objetos configurado y se sirven mediante enlaces firmados renovables.
- **Rutinas de entrenador**: reutilizar una rutina crea una asignación que referencia la misma rutina y permite
  definir por separado para cada atleta el plan, los días y la nota.
- **Pase QR**: contiene un JWT `typ=qr` firmado que caduca en 5 minutos y la app renueva solo. Una captura
  de pantalla no sirve para entrar.
- **Zona horaria**: un `Clock` con `GYM_TIMEZONE` define "hoy" en todo el sistema. Las fechas se guardan en UTC.

### Seguridad (RNF-01)

- Contraseñas con BCrypt. Access token de 1 h y refresh token de 30 días **rotativo**: solo se guarda su
  hash SHA-256 y, si se reutiliza uno ya rotado, se cierran todas las sesiones del usuario.
- Las rutas de administración se autorizan por módulo. `RECEPTION` solo accede a Panel, Socios, Accesos, Equipos,
  Ajustes y Medallas; la creación de cuentas y los cambios de rol son exclusivos de `ADMIN`. El resto de `/api/**`
  exige autenticación salvo `/api/auth/**`.
- HTTPS lo pone Render. Swagger UI en `/swagger-ui.html`.

### Base de datos

Esquema versionado con Flyway (`db/migration`): `V1__schema.sql` (tablas) y `V2__catalog_seed.sql`
(24 equipos y 36 ejercicios). Hibernate solo **valida** el esquema (`ddl-auto: validate`), nunca lo modifica.
La búsqueda administrativa normaliza acentos con `unaccent` (instalada por Flyway); los recordatorios de vencimiento
solo se registran como enviados cuando FCM o Web Push confirma al menos una entrega real.

## 3. Frontend (`frontend/src`)

```
api/hooks.ts          Hooks de TanStack Query por endpoint (caché, reintentos, refresco periódico)
lib/api.ts            Axios + JWT + refresco de sesión automático ante 401
lib/auth-store.ts     Sesión (Zustand, persistida)
lib/native.ts         Capacitor: barra de estado, push, vibración
components/           UI reutilizable (ui.tsx), Shell de navegación, BodyMap, gráficas
features/auth|home|training|ranks|community|profile|admin   Una carpeta por sección del Figma
```

- **Navegación**: barra inferior de 5 accesos en móvil (Entrenar, Rangos, **Inicio**, Comunidad, Perfil;
  en admin: Panel, Socios, **Accesos**, Rutinas, Equipos; en Recepción: Panel, Socios, **Accesos**, Equipos, Ajustes)
  y barra lateral en escritorio.
- **Rutas** protegidas por rol: un `ADMIN` entra a `/admin`; Recepción puede alternar entre `/admin` y `/` solo
  cuando `athlete_access` está habilitado.
- **Tiempo casi real**: Inicio, el feed, el catálogo y los accesos recientes se refrescan cada 15–60 s y al
  volver a la ventana. Si se necesita tiempo real estricto, el siguiente paso es WebSocket o SSE.
- **Diseño**: tokens del Figma en `index.css` (`@theme` de Tailwind v4): fondo `#121212`, marca `#D32F2F`
  / `#900C3F`, oro `#FFD700`, tipografías Barlow Condensed (títulos) e Inter (texto).
- **Sesión de entrenamiento**: el borrador se guarda en `localStorage`, así no se pierde si la app se cierra
  a mitad de la rutina.

## 4. Evolución sugerida

1. Configurar Firebase (push) y un proveedor SMS/email.
2. WebSocket/SSE para el escáner y la barra de suscripción en tiempo real.
3. Migrar las imágenes del catálogo (actualmente comprimidas en la base de datos) a almacenamiento de objetos.
4. Tests de integración con Testcontainers y CI en GitHub Actions.
5. Varias sedes: añadir `gym_id` a las tablas principales.
