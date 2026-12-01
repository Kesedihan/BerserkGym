import { api } from './api';

export async function unregisterWebPush(): Promise<void> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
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
