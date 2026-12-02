import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { AuthResponse, UserSummary } from '@/types/api';
import { persistNativeAuthSession, readNativeAuthSession } from './native-auth-storage';

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: UserSummary | null;
  rememberMe: boolean;
  setSession: (res: AuthResponse, rememberMe?: boolean) => void;
  setUser: (user: UserSummary) => void;
  clear: () => void;
}

const authStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === 'undefined') return null;
    return window.sessionStorage.getItem(name) ?? window.localStorage.getItem(name);
  },
  setItem: (name, value) => {
    if (typeof window === 'undefined') return;
    const parsed = JSON.parse(value) as { state?: { rememberMe?: boolean; refreshToken?: string | null } };
    const persistent = parsed.state?.rememberMe !== false;
    const destination = persistent ? window.localStorage : window.sessionStorage;
    const other = persistent ? window.sessionStorage : window.localStorage;
    destination.setItem(name, value);
    other.removeItem(name);
    void persistNativeAuthSession(value).catch((error: unknown) => {
      console.error('No se pudo respaldar la sesión en el almacenamiento nativo.', error);
    });
  },
  removeItem: (name) => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(name);
      window.sessionStorage.removeItem(name);
    }
    void persistNativeAuthSession(null).catch((error: unknown) => {
      console.error('No se pudo borrar el respaldo nativo de la sesión.', error);
    });
  },
};

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      rememberMe: true,
      setSession: (res, rememberMe = true) => set({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        user: res.user,
        rememberMe,
      }),
      setUser: (user) => set({ user }),
      clear: () => set({ accessToken: null, refreshToken: null, user: null, rememberMe: true }),
    }),
    {
      name: 'berserkgym-auth',
      storage: createJSONStorage(() => authStorage),
      partialize: ({ accessToken, refreshToken, user, rememberMe }) => ({
        accessToken, refreshToken, user, rememberMe,
      }),
    },
  ),
);

export async function restoreNativeAuthSession(): Promise<void> {
  let serialized: string | null;
  try {
    serialized = await readNativeAuthSession();
  } catch (error) {
    console.error('No se pudo consultar el respaldo nativo de la sesión.', error);
    return;
  }
  if (!serialized || useAuth.getState().refreshToken) return;
  try {
    const parsed = JSON.parse(serialized) as { state?: Partial<AuthState> };
    const state = parsed.state;
    if (!state?.accessToken || !state.refreshToken || !state.user || state.rememberMe !== true) return;
    useAuth.setState({
      accessToken: state.accessToken,
      refreshToken: state.refreshToken,
      user: state.user,
      rememberMe: true,
    });
  } catch (error) {
    console.error('No se pudo restaurar la sesión desde el almacenamiento nativo.', error);
  }
}
