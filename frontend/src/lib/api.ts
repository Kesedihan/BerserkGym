import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuth } from './auth-store';
import type { ApiError, AuthResponse } from '@/types/api';

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? 'http://localhost:8080';

export const api = axios.create({ baseURL: `${API_URL}/api`, timeout: 20_000 });

api.interceptors.request.use((config) => {
  const token = useAuth.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Un único refresco en vuelo aunque fallen varias peticiones a la vez.
let refreshing: Promise<string | null> | null = null;
const refreshChannel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('berserkgym-auth-refresh');
const refreshRequests = new Map<string, number>();
const pendingCrossTabRefreshes = new Map<string, (response: AuthResponse | null) => void>();

function refreshTokenFingerprint(token: string): string {
  let hash = 2166136261;
  for (let index = 0; index < token.length; index += 1) {
    hash ^= token.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `${token.length}-${(hash >>> 0).toString(16)}`;
}

refreshChannel?.addEventListener('message', (event: MessageEvent) => {
  const message = event.data as {
    type?: string;
    requestId?: string;
    fingerprint?: string;
    response?: AuthResponse;
    rememberMe?: boolean;
  };
  if (message.type === 'refresh-request' && message.requestId && message.fingerprint) {
    refreshRequests.set(message.requestId, Date.now());
    window.setTimeout(() => refreshRequests.delete(message.requestId!), 20_000);
    return;
  }
  if (message.type === 'refresh-result' && message.fingerprint && message.response) {
    const rememberMe = message.rememberMe !== false;
    useAuth.getState().setSession(message.response, rememberMe);
    pendingCrossTabRefreshes.get(message.fingerprint)?.(message.response);
  }
  if (message.type === 'refresh-invalid' && message.fingerprint) {
    const currentRefreshToken = useAuth.getState().refreshToken;
    if (currentRefreshToken && refreshTokenFingerprint(currentRefreshToken) === message.fingerprint) {
      useAuth.getState().clear();
    }
    pendingCrossTabRefreshes.get(message.fingerprint)?.(null);
  }
});

export async function performRefreshRequest(
  refreshToken: string,
  rememberMe: boolean,
  post: (token: string) => Promise<AuthResponse>,
  setSession: (response: AuthResponse, remember: boolean) => void,
  clear: () => void,
  onOffline: () => void,
): Promise<string | null> {
  try {
    const response = await post(refreshToken);
    setSession(response, rememberMe);
    return response.accessToken;
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (status === 401 || status === 403) {
      clear();
      return null;
    }
    if (!status || status >= 500 || status === 429) onOffline();
    return null;
  }
}

async function exchangeRefreshToken(refreshToken: string): Promise<string | null> {
  const state = useAuth.getState();
  const fingerprint = refreshTokenFingerprint(refreshToken);
  const post = async (token: string) => {
    const { data } = await axios.post<AuthResponse>(
      `${API_URL}/api/auth/refresh`,
      { refreshToken: token },
      { timeout: 18_000 },
    );
    return data;
  };

  const accessToken = await performRefreshRequest(
    refreshToken,
    state.rememberMe,
    post,
    (response, remember) => {
      useAuth.getState().setSession(response, remember);
      refreshChannel?.postMessage({
        type: 'refresh-result',
        fingerprint,
        response,
        rememberMe: remember,
      });
    },
    () => {
      useAuth.getState().clear();
      refreshChannel?.postMessage({ type: 'refresh-invalid', fingerprint });
    },
    () => window.dispatchEvent(new CustomEvent('auth-refresh-offline')),
  );
  if (accessToken) window.dispatchEvent(new Event('auth-refresh-restored'));
  return accessToken;
}

function refreshWithBroadcastChannel(refreshToken: string): Promise<string | null> {
  if (!refreshChannel) return exchangeRefreshToken(refreshToken);
  const latest = useAuth.getState();
  if (latest.refreshToken !== refreshToken && latest.accessToken) return Promise.resolve(latest.accessToken);
  const fingerprint = refreshTokenFingerprint(refreshToken);
  const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return new Promise((resolve) => {
    let settled = false;
    let responseTimeout: number | undefined;
    const finish = (token: string | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      if (responseTimeout !== undefined) window.clearTimeout(responseTimeout);
      refreshChannel.removeEventListener('message', receiveResult);
      pendingCrossTabRefreshes.delete(fingerprint);
      refreshRequests.delete(requestId);
      resolve(token);
    };
    const receiveResult = (event: MessageEvent) => {
      const message = event.data as { type?: string; fingerprint?: string; response?: AuthResponse };
      if (message.type === 'refresh-result' && message.fingerprint === fingerprint && message.response) {
        finish(message.response.accessToken);
      }
      if (message.type === 'refresh-invalid' && message.fingerprint === fingerprint) finish(null);
    };
    const timeout = window.setTimeout(() => {
      const current = useAuth.getState();
      if (current.refreshToken !== refreshToken && current.accessToken) {
        finish(current.accessToken);
        return;
      }
      const peers = [...refreshRequests.entries()]
        .filter(([, announcedAt]) => Date.now() - announcedAt < 1_000)
        .map(([id]) => id);
      if (peers.length > 0 && requestId !== [...peers, requestId].sort()[0]) {
        pendingCrossTabRefreshes.set(fingerprint, (response) => finish(response?.accessToken ?? null));
        responseTimeout = window.setTimeout(() => {
          window.dispatchEvent(new CustomEvent('auth-refresh-offline'));
          finish(null);
        }, 19_000);
        return;
      }
      void exchangeRefreshToken(refreshToken).then(finish);
    }, 140);

    pendingCrossTabRefreshes.set(fingerprint, (response) => finish(response?.accessToken ?? null));
    refreshChannel.addEventListener('message', receiveResult);
    refreshRequests.set(requestId, Date.now());
    refreshChannel.postMessage({ type: 'refresh-request', requestId, fingerprint });
  });
}

async function refreshAcrossTabs(refreshToken: string): Promise<string | null> {
  const lockManager = (navigator as Navigator & { locks?: LockManager }).locks;
  if (!lockManager) return refreshWithBroadcastChannel(refreshToken);
  return lockManager.request('berserkgym-auth-refresh', async () => {
    const current = useAuth.getState();
    if (current.refreshToken !== refreshToken && current.accessToken) return current.accessToken;
    return exchangeRefreshToken(refreshToken);
  });
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const isAuthCall = original?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true;
      const refreshToken = useAuth.getState().refreshToken;
      if (!refreshToken) {
        useAuth.getState().clear();
        return Promise.reject(error);
      }
      refreshing ??= refreshAcrossTabs(refreshToken).finally(() => {
        refreshing = null;
      });
      const token = await refreshing;
      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      }
    }
    return Promise.reject(error);
  },
);

/** Extrae el error de la API en un formato uniforme para mostrarlo en la UI. */
export function apiError(err: unknown): ApiError {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as Partial<ApiError> | undefined;
    if (data?.message) {
      return { status: err.response?.status ?? 0, code: data.code ?? 'ERROR', message: data.message, fields: data.fields };
    }
    if (!err.response) {
      return { status: 0, code: 'NETWORK', message: 'No hay conexión con el servidor. Revisa tu red.' };
    }
  }
  return { status: 0, code: 'UNKNOWN', message: 'Algo salió mal. Inténtalo de nuevo.' };
}
