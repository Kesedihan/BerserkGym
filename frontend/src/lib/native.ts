import { Capacitor } from '@capacitor/core';
import { api } from './api';

/**
 * Integración nativa vía Capacitor. En el navegador todas estas funciones no hacen nada,
 * así el mismo código sirve para la web y para las apps Android/iOS.
 */
export const isNative = () => Capacitor.isNativePlatform();
export const platform = () => Capacitor.getPlatform().toUpperCase() as 'ANDROID' | 'IOS' | 'WEB';

let pushToken: string | null = null;

export async function initNativeShell() {
  if (!isNative()) return;
  const [{ StatusBar, Style }, { SplashScreen }] = await Promise.all([import('@capacitor/status-bar'), import('@capacitor/splash-screen')]);
  await StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
  if (platform() === 'ANDROID') await StatusBar.setBackgroundColor({ color: '#121212' }).catch(() => undefined);
  await SplashScreen.hide().catch(() => undefined);
}

/** Pide permiso de notificaciones y registra el token en la API (RF-17: recordatorios de pago). */
export async function registerPush(onAction?: (url: string) => void) {
  if (!isNative()) return;
  const { PushNotifications } = await import('@capacitor/push-notifications');
  const perm = await PushNotifications.checkPermissions();
  const status = perm.receive === 'prompt' ? (await PushNotifications.requestPermissions()).receive : perm.receive;
  if (status !== 'granted') return;
  await PushNotifications.removeAllListeners();
  await PushNotifications.addListener('registration', async ({ value }) => {
    pushToken = value;
    try {
      await api.post('/devices', { token: value, platform: platform() });
    } catch (error) {
      console.error('No se pudo registrar el dispositivo para notificaciones.', error);
    }
  });
  await PushNotifications.addListener('registrationError', (error) => {
    console.error('No se pudo obtener el token push del dispositivo.', error);
  });
  await PushNotifications.addListener('pushNotificationReceived', (notification) => {
    window.dispatchEvent(new CustomEvent('native-push-received', { detail: notification }));
  });
  await PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
    const url = notification.data?.actionUrl ?? notification.data?.url;
    if (typeof url === 'string' && url.length > 0) onAction?.(url);
  });
  await PushNotifications.register();
}

export async function unregisterPush() {
  if (!isNative() || !pushToken) return;
  try {
    await api.delete(`/devices/${encodeURIComponent(pushToken)}`);
  } catch (error) {
    console.error('No se pudo eliminar el token push del servidor.', error);
  }
  pushToken = null;
}

export async function hapticSuccess() {
  if (!isNative()) return;
  const { Haptics, NotificationType } = await import('@capacitor/haptics');
  await Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
}
