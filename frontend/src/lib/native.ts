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
export async function registerPush() {
  if (!isNative()) return;
  const { PushNotifications } = await import('@capacitor/push-notifications');
  const perm = await PushNotifications.checkPermissions();
  const status = perm.receive === 'prompt' ? (await PushNotifications.requestPermissions()).receive : perm.receive;
  if (status !== 'granted') return;
  await PushNotifications.removeAllListeners();
  await PushNotifications.addListener('registration', async ({ value }) => {
    pushToken = value;
    await api.post('/devices', { token: value, platform: platform() }).catch(() => undefined);
  });
  await PushNotifications.register();
}

export async function unregisterPush() {
  if (!isNative() || !pushToken) return;
  await api.delete(`/devices/${encodeURIComponent(pushToken)}`).catch(() => undefined);
  pushToken = null;
}

export async function hapticSuccess() {
  if (!isNative()) return;
  const { Haptics, NotificationType } = await import('@capacitor/haptics');
  await Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
}
