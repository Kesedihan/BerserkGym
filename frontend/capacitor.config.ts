import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor empaqueta la web compilada (dist/) como app nativa Android/iOS.
 * Para desarrollo con recarga en vivo en un móvil real, define CAP_SERVER_URL=http://<tu-ip>:5173
 * antes de `npx cap sync` (y quítalo para la build de producción).
 */
const liveReloadUrl = process.env.CAP_SERVER_URL;

const config: CapacitorConfig = {
  appId: 'com.berserkgym.app',
  appName: 'BerserkGym',
  webDir: 'dist',
  backgroundColor: '#121212',
  server: liveReloadUrl ? { url: liveReloadUrl, cleartext: true } : { androidScheme: 'https' },
  // Solo desarrollo: permite llamar a una API http:// (p. ej. http://10.0.2.2:8080) desde la app.
  // En producción la API va por HTTPS (RNF-01) y esto debe quedar desactivado.
  android: { allowMixedContent: process.env.CAP_ALLOW_HTTP === 'true' },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: '#121212',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#121212',
      overlaysWebView: false,
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
};

export default config;
