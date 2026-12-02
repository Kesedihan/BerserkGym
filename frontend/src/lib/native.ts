import { Capacitor } from '@capacitor/core';

/**
 * Integración nativa vía Capacitor. En el navegador todas estas funciones no hacen nada,
 * así el mismo código sirve para la web y para las apps Android/iOS.
 */
export const isNative = () => Capacitor.isNativePlatform();
export const platform = () => Capacitor.getPlatform().toUpperCase() as 'ANDROID' | 'IOS' | 'WEB';

export async function initNativeShell() {
  if (!isNative()) return;
  const [{ StatusBar, Style }, { SplashScreen }] = await Promise.all([import('@capacitor/status-bar'), import('@capacitor/splash-screen')]);
  await StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
  if (platform() === 'ANDROID') await StatusBar.setBackgroundColor({ color: '#121212' }).catch(() => undefined);
  await SplashScreen.hide().catch(() => undefined);
}

export async function hapticSuccess() {
  if (!isNative()) return;
  const { Haptics, NotificationType } = await import('@capacitor/haptics');
  await Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
}
