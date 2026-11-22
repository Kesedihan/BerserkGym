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

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken, setSession, clear } = useAuth.getState();
  if (!refreshToken) return null;
  try {
    const { data } = await axios.post<AuthResponse>(`${API_URL}/api/auth/refresh`, { refreshToken });
    setSession(data);
    return data.accessToken;
  } catch {
    clear();
    return null;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const isAuthCall = original?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true;
      refreshing ??= refreshAccessToken().finally(() => {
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
