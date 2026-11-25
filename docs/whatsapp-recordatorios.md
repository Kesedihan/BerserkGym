# Recordatorios automáticos de membresía y WhatsApp manual

BerserkGym no envía mensajes de WhatsApp automáticamente. El backend
notifica automáticamente al socio, a Admin y a Recepción cuando la membresía vence en
cinco días y el día del vencimiento. El socio recibe un recordatorio dentro de la app;
los avisos aparecen en la campana y también se envían como push si hay dispositivo
registrado y FCM configurado. El socio recibe la notificación de la app aunque no haya
aceptado WhatsApp.

## Enviar el recordatorio

1. Admin o Recepción abre su aviso de vencimiento y pulsa **Abrir WhatsApp**.
2. WhatsApp abre una conversación con el número del socio y el mensaje predeterminado
   listo para revisar.
3. Admin o Recepción debe pulsar **Enviar** en WhatsApp. Para mensajes personalizados,
   selecciona socios con consentimiento desde el directorio.

El socio debe haber aceptado recibir mensajes de WhatsApp para que el aviso del personal
incluya el enlace. La plantilla se edita en
Configuración y admite `{nombre}` y `{detallePlan}`. El mensaje personalizado del
directorio admite `{nombre}`. Los envíos masivos abren las conversaciones una por una;
la aplicación no puede confirmar que el mensaje se haya enviado o recibido.

El enlace `wa.me` no permite fijar quién envía el mensaje ni adjuntar imágenes. Para que
el remitente sea `3148747080`, WhatsApp debe estar iniciado con esa cuenta en el dispositivo
de Admin o Recepción. Si se desea enviar el logo como imagen, hay que adjuntarlo
manualmente en la conversación antes de enviar.

## Ejecución y despliegue

No se necesita un servicio adicional ni una base de datos aparte: los avisos y la
deduplicación se guardan en la base de datos existente de BerserkGym. Flyway aplica la
migración V25. El scheduler corre diariamente a las 08:00 en `America/Bogota` y revisa
los vencimientos también al iniciar la API para recuperar avisos si estuvo detenida.

En un hosting gratuito que suspenda el backend por inactividad, el aviso puede retrasarse
hasta que la API vuelva a arrancar. Para recibirlo exactamente a las 08:00, el backend
debe estar activo a esa hora.
