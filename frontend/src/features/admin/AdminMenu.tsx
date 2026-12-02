import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dumbbell, LogOut, ShieldCheck, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImageUploadField } from '@/components/ImageUpload';
import { Avatar, Button, ErrorBox, IconButton, Sheet } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import type { Me } from '@/types/api';

export function AdminMenu({ onBeforeLeave }: { onBeforeLeave?: (action: () => void) => void } = {}) {
  const [open, setOpen] = useState(false);
  const { user, refreshToken, clear, setUser } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const navigate = useNavigate();
  const qc = useQueryClient();
  useEffect(() => setAvatarUrl(user?.avatarUrl ?? ''), [user?.avatarUrl]);
  const saveAvatar = useMutation({
    mutationFn: () => api.put<Me>('/me', { avatarUrl }).then((r) => r.data),
    onSuccess: (me) => {
      setUser(me.user);
      qc.invalidateQueries({ queryKey: ['me'] });
    },
  });
  const logout = async () => {
    if (refreshToken) await api.post('/auth/logout', { refreshToken }).catch(() => undefined);
    clear();
    qc.clear();
    navigate('/welcome', { replace: true });
  };
  const leave = (action: () => void) => {
    const continueAction = () => {
      setOpen(false);
      action();
    };
    if (onBeforeLeave) onBeforeLeave(continueAction);
    else continueAction();
  };
  return (
    <>
      <IconButton aria-label={user?.role === 'TRAINER' ? 'Menú de entrenador' : user?.role === 'RECEPTION' ? 'Menú de recepción' : 'Menú de administración'} onClick={() => setOpen(true)} className="text-gold">
        <ShieldCheck className="size-5" />
      </IconButton>
      <Sheet open={open} onClose={() => setOpen(false)} title="Modo gestión" eyebrow={user?.role === 'TRAINER' ? 'Entrenador' : user?.role === 'RECEPTION' ? 'Recepción' : 'Administración'}>
        <div className="card flex items-center gap-3 p-4">
          <Avatar initials={user?.initials ?? '?'} />
          <div>
            <div className="font-semibold">{user?.fullName}</div>
            <div className="text-xs text-muted">{user?.role === 'TRAINER' ? 'Entrenador' : user?.role === 'RECEPTION' ? 'Recepción' : 'Administrador'} · {user?.memberCode}</div>
          </div>
        </div>
        {user?.role === 'ADMIN' && (
          <div className="mt-4 space-y-3">
            <ImageUploadField
              label="Foto de perfil"
              value={avatarUrl || null}
              onChange={(value) => setAvatarUrl(value ?? '')}
              maxBytes={100_000}
              maxDimension={512}
            />
            <ErrorBox message={saveAvatar.error ? apiError(saveAvatar.error).message : null} />
            <Button
              variant="secondary"
              block
              loading={saveAvatar.isPending}
              disabled={avatarUrl === (user.avatarUrl ?? '')}
              onClick={() => saveAvatar.mutate()}
            >
              {saveAvatar.isSuccess ? 'Foto guardada' : 'Guardar foto'}
            </Button>
          </div>
        )}
        {user?.role === 'ADMIN' && (
          <Button
            variant="secondary"
            block
            className="mt-4"
            icon={<Dumbbell className="size-4" />}
            onClick={() => leave(() => navigate('/admin/exercises'))}
          >
            Catálogo de ejercicios
          </Button>
        )}
        {(user?.role === 'ADMIN' || user?.role === 'TRAINER') && (
          <Button
            variant="secondary"
            block
            className="mt-3"
            icon={<Trophy className="size-4" />}
            onClick={() => leave(() => navigate(user?.role === 'ADMIN' ? '/admin/challenges' : '/community?tab=challenges'))}
          >
            Retos oficiales
          </Button>
        )}
        {(user?.role === 'ADMIN' || user?.role === 'TRAINER' || user?.role === 'RECEPTION') && (
          <Button
            variant="secondary"
            block
            className="mt-3"
            icon={<Trophy className="size-4" />}
            onClick={() => leave(() => navigate('/admin/medals'))}
          >
            Gestionar medallas
          </Button>
        )}
        <Button variant="danger" block className="mt-3" icon={<LogOut className="size-4" />} onClick={() => leave(() => { void logout(); })}>
          Cerrar sesión
        </Button>
      </Sheet>
    </>
  );
}
