# WAHA (WhatsApp HTTP API)

WAHA es un servicio opcional e independiente. BerserkGym no expone su API en el frontend.
El backend solo envía mensajes a usuarios que dieron su consentimiento y guarda las
notificaciones de negocio en una outbox de PostgreSQL antes de enviarlas.

## Docker Compose local

1. Inicia WAHA con `docker compose --profile whatsapp up -d`.
2. Copia `.env.example` a `.env` en la raíz y configura `WAHA_API_KEY` y
   `WAHA_DASHBOARD_PASSWORD`. Los valores de ejemplo son solo para desarrollo.
3. Abre `http://localhost:3000/dashboard`, inicia la sesión `default` y escanea el QR.
4. Si ejecutas el backend directamente en el host, define en `backend/.env`:
   `WAHA_ENABLED=true`, `WAHA_API_URL=http://localhost:3000` y la misma clave API.
   Si API y WAHA corren dentro de Compose, usa `WAHA_API_URL=http://waha:3000`,
   `WAHA_ENABLED=true` y ambos perfiles: `docker compose --profile full --profile whatsapp up`.

El volumen `waha-sessions` conserva las credenciales de la sesión vinculada. No lo elimines
a menos que quieras volver a vincular la cuenta de WhatsApp.

## Render y otros hostings

El `render.yaml` de este repositorio define BerserkGym y `devlikeapro/waha:latest` como
**dos servicios separados del mismo Blueprint**; no hace falta crear otro repositorio.
Render pedirá las variables marcadas con `sync: false`. Usa la misma `WAHA_API_KEY` en
ambos servicios y protege el dashboard con credenciales propias. El backend apunta al
servicio WAHA mediante `WAHA_API_URL`; la sesión debe coincidir con la creada en WAHA.

La migración V23 activa el consentimiento de WhatsApp para las cuentas de prueba creadas
hasta el 24 de noviembre de 2026 a las 21:24 (hora de Colombia), según la autorización
del propietario. No apliques esa migración a una base de datos con usuarios reales sin
obtener antes su consentimiento. Las cuentas creadas después siguen requiriendo aceptación
explícita.

La migración V24 crea la plantilla editable para los recordatorios del plan. Admin y
Recepción también pueden encolar un mismo mensaje personalizado para varios socios desde
el directorio; el backend omite a quienes no tengan consentimiento y limita cada envío
masivo a 100 destinatarios. La plantilla de recordatorios admite `{nombre}` y
`{detallePlan}`; los mensajes personalizados admiten `{nombre}`.

El plan Free no ofrece disco persistente y puede suspender el servicio; además, sus
512 MB pueden ser insuficientes para WAHA. Una base PostgreSQL dedicada configurada en
`WHATSAPP_SESSIONS_POSTGRESQL_URL` puede conservar la sesión, pero no evita la suspensión
ni el límite de memoria. No reutilices por defecto la base de datos de BerserkGym.
Para una sesión estable, usa almacenamiento persistente y recursos suficientes (WAHA
recomienda 2 CPU y 4 GB de RAM incluso para una sesión).

WAHA es un cliente no oficial de WhatsApp Web y no se puede descartar el bloqueo de la
cuenta. Úsalo solo con consentimiento explícito, respeta las bajas y no lo uses para
mensajes masivos no solicitados. Para mensajería comercial crítica, evalúa WhatsApp
Business Platform oficial.
