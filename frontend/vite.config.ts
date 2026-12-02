import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'prompt',
      includeAssets: [
        'logo.svg',
        'logoBerserk.jpeg',
        'icons/pwa-icon.svg',
        'icons/pwa-icon-192.png',
        'icons/pwa-icon-512.png',
        'icons/apple-touch-icon.png',
        'apple-touch-icon.png',
      ],
      manifest: {
        name: 'BerserkGym',
        short_name: 'BerserkGym',
        description: 'Entrena, sube de rango y gestiona tu gimnasio.',
        lang: 'es-CO',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#121212',
        theme_color: '#121212',
        icons: [
          {
            src: '/icons/pwa-icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/pwa-icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icons/apple-touch-icon.png',
            sizes: '180x180',
            type: 'image/png',
            purpose: 'any',
          },
        ],
      },
      injectManifest: {
        // The custom worker implements navigateFallback via NavigationRoute in src/sw.js,
        // with /api/ excluded from SPA navigation fallback.
        globPatterns: ['**/*.{js,css,html,svg,woff2,png}'],
        maximumFileSizeToCacheInBytes: 3_000_000,
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  server: {
    port: 5173,
    host: true, // accesible desde el móvil en la misma red (Capacitor live reload)
  },
  build: {
    chunkSizeWarningLimit: 1200,
  },
});
