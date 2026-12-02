import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import './index.css';
import { App } from './App';
import { initNativeShell } from './lib/native';
import { restoreNativeAuthSession } from './lib/auth-store';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, err) => {
        const status = (err as { response?: { status?: number } }).response?.status;
        return status !== undefined && status < 500 ? false : count < 2;
      },
      refetchOnWindowFocus: true,
    },
  },
});

async function startApp() {
  await restoreNativeAuthSession();
  void initNativeShell().catch((error: unknown) => {
    console.error('No se pudo preparar la interfaz nativa.', error);
  });
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </StrictMode>,
  );
}

void startApp().catch((error: unknown) => {
  console.error('No se pudo iniciar BerserkGym.', error);
  createRoot(document.getElementById('root')!).render(
    <div className="p-6 text-center text-sm text-danger">No se pudo iniciar la app. Cierra y vuelve a abrirla.</div>,
  );
});
