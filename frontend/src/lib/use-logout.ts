import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { unregisterPush } from '@/lib/native';

export function useLogout() {
  const { refreshToken, clear } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return async () => {
    await unregisterPush();
    if (refreshToken) await api.post('/auth/logout', { refreshToken }).catch(() => undefined);
    clear();
    queryClient.clear();
    navigate('/welcome', { replace: true });
  };
}
