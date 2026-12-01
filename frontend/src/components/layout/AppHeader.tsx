import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '../Logo';
import { Badge, cx } from '../ui';
import { useAuth } from '@/lib/auth-store';

/** Cabecera de página: logo + acción a la derecha (campana, QR, ajustes...). */
export function AppHeader({ action, sticky = false }: { action?: ReactNode; sticky?: boolean }) {
  return (
    <header className={cx(
      'mb-6 flex items-center justify-between',
      sticky && 'sticky top-[env(safe-area-inset-top)] z-30 -mx-3 bg-bg/95 px-3 py-2 backdrop-blur min-[375px]:-mx-4 min-[375px]:px-4 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:py-0 lg:backdrop-blur-none',
    )}>
      <Logo />
      {action}
    </header>
  );
}

/** Cabecera del modo gestión (administrador). */
export function AdminHeader({ action, back }: { action?: ReactNode; back?: { label: string; to?: string } }) {
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();
  const moduleLabel = user?.role === 'TRAINER' ? 'Módulo Entrenador' : 'Modo gestión';
  return (
    <>
      <header className="mb-5 flex items-center justify-between lg:hidden">
        <Logo />
        {action}
      </header>
      <div className="mb-4 flex min-w-0 items-center justify-between gap-2">
        <Badge tone="gold" className="px-2.5 py-1.5 text-[11px]">
          {moduleLabel}
        </Badge>
        <span className="truncate text-right text-xs text-muted">
          {user?.fullName.split(' ')[0]} · {user?.role === 'TRAINER' ? 'Entrenador' : user?.role === 'RECEPTION' ? 'Recepción' : 'Administrador'}
        </span>
      </div>
      {back ? (
        <button onClick={() => (back.to ? navigate(back.to) : navigate(-1))} className="mb-3 flex items-center gap-2 text-sm text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> {back.label}
        </button>
      ) : null}
    </>
  );
}

export function BackBar({ label, right, onBack }: { label?: string; right?: ReactNode; onBack?: () => void }) {
  const navigate = useNavigate();
  return (
    <div className="mb-6 flex items-center justify-between">
      <button
        onClick={onBack ?? (() => navigate(-1))}
        className="grid size-12 place-items-center rounded-full bg-surface-2 text-ink transition hover:bg-surface-3"
        aria-label="Volver"
      >
        <ArrowLeft className="size-5" />
      </button>
      {label ? <span className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</span> : right}
    </div>
  );
}
