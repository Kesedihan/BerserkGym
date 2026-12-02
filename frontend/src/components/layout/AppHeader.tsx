import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '../Logo';
import { Badge, cx } from '../ui';
import { useAuth } from '@/lib/auth-store';

export function getReturnTo(state: unknown, fallback: string): string {
  if (typeof state !== 'object' || state === null || !('returnTo' in state)) return fallback;
  const returnTo = state.returnTo;
  if (typeof returnTo !== 'string' || !returnTo.startsWith('/') || returnTo.startsWith('//')) return fallback;
  const destination = new URL(returnTo, window.location.origin);
  return destination.origin === window.location.origin ? returnTo : fallback;
}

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
export function AdminHeader({ action, back }: { action?: ReactNode; back?: { label: string; to?: string; onBack?: () => void } }) {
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
        <button onClick={() => (back.onBack ? back.onBack() : back.to ? navigate(back.to) : navigate(-1))} className="mb-3 flex items-center gap-2 text-sm text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> {back.label}
        </button>
      ) : null}
    </>
  );
}

export function BackBar({ label, right, onBack, fallbackTo }: { label?: string; right?: ReactNode; onBack?: () => void; fallbackTo?: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = fallbackTo ? getReturnTo(location.state, fallbackTo) : undefined;
  return (
    <div className="mb-6 flex items-center justify-between">
      <button
        onClick={onBack ?? (() => returnTo ? navigate(returnTo) : navigate(-1))}
        className="grid size-12 place-items-center rounded-full bg-surface-2 text-ink transition hover:bg-surface-3"
        aria-label="Volver"
      >
        <ArrowLeft className="size-5" />
      </button>
      <div className="min-w-0 flex-1 text-center text-xs font-semibold uppercase tracking-wider text-muted">{label}</div>
      {right ?? <span className="w-12" aria-hidden="true" />}
    </div>
  );
}
