import { api } from './api';

interface VapidPublicKey {
  publicKey: string | null;
}

function applicationServerKey(encodedKey: string): ArrayBuffer {
  const padding = '='.repeat((4 - encodedKey.length % 4) % 4);
  const base64 = (encodedKey + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes.buffer;
}

async function registerSubscription(subscription: PushSubscription) {
  const json = subscription.toJSON();
  if (!json.keys?.p256dh || !json.keys.auth) {
    throw new Error('El navegador no entregó las claves necesarias para Web Push.');
  }
  await api.post('/devices', {
    platform: 'WEB',
    endpoint: subscription.endpoint,
    p256dh: json.keys.p256dh,
    auth: json.keys.auth,
  });
}

export function supportsWebPush(): boolean {
  return 'Notification' in window
    && 'serviceWorker' in navigator
    && 'PushManager' in window;
}

async function activeServiceWorkerRegistration(): Promise<ServiceWorkerRegistration> {
  const existingRegistration = await navigator.serviceWorker.getRegistration();
  if (!existingRegistration) {
    throw new Error('No hay un Service Worker activo. Para probar push, ejecuta `npm run build` y `npm run preview` o usa la web publicada.');
  }

  let timeoutId: number | undefined;
  try {
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) => {
        timeoutId = window.setTimeout(
          () => reject(new Error('El Service Worker no se activó a tiempo. Recarga la página e inténtalo de nuevo.')),
          10_000,
        );
      }),
    ]);
  } finally {
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
  }
}

export async function enableWebPush(): Promise<void> {
  if (!supportsWebPush()) throw new Error('Este navegador no admite notificaciones push.');
  const registration = await activeServiceWorkerRegistration();

  const { data } = await api.get<VapidPublicKey>('/notifications/vapid-public-key');
  if (!data.publicKey) throw new Error('Las notificaciones web no están configuradas en el servidor.');

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('No se concedió permiso para mostrar notificaciones.');

  const subscription = await registration.pushManager.getSubscription()
    ?? await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: applicationServerKey(data.publicKey),
    });
  await registerSubscription(subscription);
}

export async function registerExistingWebPush(): Promise<boolean> {
  if (!supportsWebPush() || Notification.permission !== 'granted') return false;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return false;
  await registerSubscription(subscription);
  return true;
}

export async function unregisterWebPush(): Promise<void> {
  if (!supportsWebPush()) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  try {
    await api.delete('/devices/web', { params: { endpoint: subscription.endpoint } });
  } catch (error) {
    console.error('No se pudo eliminar la suscripción Web Push del servidor.', error);
  }
  await subscription.unsubscribe();
}
