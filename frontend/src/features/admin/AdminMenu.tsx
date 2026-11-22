import { useQueryClient } from '@tanstack/react-query';
import { Dumbbell, LogOut, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Button, IconButton, Sheet } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';

export function AdminMenu() {
  const [open, setOpen] = useState(false);
  const { user, refreshToken, clear } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const logout = async () => {
    if (refreshToken) await api.post('/auth/logout', { refreshToken }).catch(() => undefined);
    clear();
    qc.clear();
    navigate('/welcome', { replace: true });
  };
  return (
    <>
      <IconButton aria-label="Menú de administración" onClick={() => setOpen(true)} className="text-gold">
        <ShieldCheck className="size-5" />
      </IconButton>
      <Sheet open={open} onClose={() => setOpen(false)} title="Modo gestión" eyebrow="Administración">
        <div className="card flex items-center gap-3 p-4">
          <Avatar initials={user?.initials ?? '?'} />
          <div>
            <div className="font-semibold">{user?.fullName}</div>
            <div className="text-xs text-muted">Administrador · {user?.memberCode}</div>
          </div>
        </div>
        <Button
          variant="secondary"
          block
          className="mt-4"
          icon={<Dumbbell className="size-4" />}
          onClick={() => {
            setOpen(false);
            navigate('/admin/exercises');
          }}
        >
          Catálogo de ejercicios
        </Button>
        <Button variant="danger" block className="mt-3" icon={<LogOut className="size-4" />} onClick={logout}>
          Cerrar sesión
        </Button>
      </Sheet>
    </>
  );
}
