import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthResponse, UserSummary } from '@/types/api';

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: UserSummary | null;
  setSession: (res: AuthResponse) => void;
  setUser: (user: UserSummary) => void;
  clear: () => void;
}

/**
 * Sesión persistida en localStorage (también funciona dentro del WebView de Capacitor,
 * que conserva el almacenamiento entre aperturas de la app).
 */
export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setSession: (res) => set({ accessToken: res.accessToken, refreshToken: res.refreshToken, user: res.user }),
      setUser: (user) => set({ user }),
      clear: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    { name: 'berserkgym-auth' },
  ),
);
