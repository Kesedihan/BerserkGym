import { api } from './api';

export async function unregisterWebPush(): Promise<void> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
  let subscription: PushSubscription | null | undefined;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    subscription = await registration?.pushManager.getSubscription();
  } catch (error) {
    console.error('No se pudo consultar la suscripción Web Push local.', error);
    return;
  }
  if (!subscription) return;
  try {
    await api.delete('/devices/web', { params: { endpoint: subscription.endpoint } });
  } catch (error) {
    console.error('No se pudo eliminar la suscripción Web Push del servidor.', error);
  }
  try {
    await subscription.unsubscribe();
  } catch (error) {
    console.error('No se pudo eliminar la suscripción Web Push local.', error);
  }
}
