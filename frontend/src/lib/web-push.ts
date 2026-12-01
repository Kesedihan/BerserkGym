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

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent)
    || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
}

function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
    || (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function requiresIosHomeScreenInstall(): boolean {
  return isIos() && !isStandalone();
}

async function activeServiceWorkerRegistration(): Promise<ServiceWorkerRegistration> {
  if (!window.isSecureContext) {
    throw new Error('Las notificaciones requieren una conexión segura HTTPS.');
  }
  const scope = new URL('/', window.location.origin).href;
  const registration = await navigator.serviceWorker.getRegistration(scope)
    ?? await navigator.serviceWorker.register('/sw.js', { scope, updateViaCache: 'none' });
  if (registration.active?.state === 'activated') return registration;

  let timeoutId: number | undefined;
  try {
    const readyRegistration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) => {
        timeoutId = window.setTimeout(
          () => reject(new Error('El Service Worker sigue instalándose. Comprueba tu conexión, recarga la app y vuelve a intentarlo.')),
          30_000,
        );
      }),
    ]);
    const activeRegistration = await navigator.serviceWorker.getRegistration(scope);
    if (activeRegistration?.active?.state === 'activated') return activeRegistration;
    if (readyRegistration.scope === scope && readyRegistration.active?.state === 'activated') {
      return readyRegistration;
    }
    throw new Error('El Service Worker no quedó activo. Recarga la app y vuelve a intentarlo.');
  } finally {
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
  }
}

export async function enableWebPush(): Promise<void> {
  if (!supportsWebPush()) throw new Error('Este navegador no admite notificaciones push.');
  if (requiresIosHomeScreenInstall()) {
    throw new Error('En iPhone o iPad, instala BerserkGym en la pantalla de inicio y ábrela desde allí. Web Push requiere iOS 16.4 o posterior.');
  }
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
