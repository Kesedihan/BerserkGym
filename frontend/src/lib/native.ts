import { Capacitor } from '@capacitor/core';
import { api } from './api';

/**
 * Integración nativa vía Capacitor. En el navegador todas estas funciones no hacen nada,
 * así el mismo código sirve para la web y para las apps Android/iOS.
 */
export const isNative = () => Capacitor.isNativePlatform();
export const platform = () => Capacitor.getPlatform().toUpperCase() as 'ANDROID' | 'IOS' | 'WEB';

let pushToken: string | null = null;
let pushActionHandler: ((url: string) => void) | undefined;
let pushListenersRegistered = false;
let pushRegistration: Promise<void> | null = null;

export type PushPermissionStatus = 'granted' | 'prompt' | 'prompt-with-rationale' | 'denied' | 'unavailable';

export async function initNativeShell() {
  if (!isNative()) return;
  const [{ StatusBar, Style }, { SplashScreen }] = await Promise.all([import('@capacitor/status-bar'), import('@capacitor/splash-screen')]);
  await StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
  if (platform() === 'ANDROID') await StatusBar.setBackgroundColor({ color: '#121212' }).catch(() => undefined);
  await SplashScreen.hide().catch(() => undefined);
}

export async function getPushPermissionStatus(): Promise<PushPermissionStatus> {
  if (!isNative()) return 'unavailable';
  const { PushNotifications } = await import('@capacitor/push-notifications');
  return (await PushNotifications.checkPermissions()).receive;
}

/** Registra el dispositivo solo cuando el permiso ya fue concedido. */
export async function registerPush(onAction?: (url: string) => void): Promise<PushPermissionStatus> {
  if (!isNative()) return 'unavailable';
  pushActionHandler = onAction;
  const status = await getPushPermissionStatus();
  if (status !== 'granted') return status;

  if (!pushRegistration) {
    pushRegistration = (async () => {
      const { PushNotifications } = await import('@capacitor/push-notifications');
      if (!pushListenersRegistered) {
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
          if (typeof url === 'string' && url.length > 0) pushActionHandler?.(url);
        });
        pushListenersRegistered = true;
      }
      await PushNotifications.register();
    })().finally(() => {
      pushRegistration = null;
    });
  }
  await pushRegistration;
  return 'granted';
}

/** Solicita el permiso únicamente desde una acción explícita del usuario. */
export async function requestPushPermission(onAction?: (url: string) => void): Promise<PushPermissionStatus> {
  if (!isNative()) return 'unavailable';
  const status = await getPushPermissionStatus();
  if (status === 'granted') return registerPush(onAction);
  if (status === 'denied') return status;
  const { PushNotifications } = await import('@capacitor/push-notifications');
  const requested = (await PushNotifications.requestPermissions()).receive;
  if (requested === 'granted') return registerPush(onAction);
  return requested;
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
