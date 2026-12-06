import { Award, BarChart3, Dumbbell, Home, LayoutGrid, LogOut, ScanLine, Settings, Shield, Trophy, User, Users, Wallet, Wrench, type LucideIcon } from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-store';
import { useLogout } from '@/lib/use-logout';
import { Logo } from '../Logo';
import { Avatar, cx } from '../ui';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  center?: boolean;
  end?: boolean;
}

export const ATHLETE_NAV: NavItem[] = [
  { to: '/train', label: 'Entrenar', icon: Dumbbell },
  { to: '/ranks', label: 'Rangos', icon: Shield },
  { to: '/', label: 'Inicio', icon: Home, center: true, end: true },
  { to: '/community', label: 'Comunidad', icon: Users },
  { to: '/profile', label: 'Perfil', icon: User },
];

export const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Panel', icon: LayoutGrid, end: true },
  { to: '/admin/users', label: 'Socios', icon: Users },
  { to: '/admin/overview', label: 'Resumen', icon: BarChart3 },
  { to: '/admin/routines', label: 'Rutinas', icon: Dumbbell },
  { to: '/admin/settings', label: 'Ajustes', icon: Settings },
];

export const TRAINER_NAV: NavItem[] = [
  { to: '/admin/users', label: 'Socios', icon: Users },
  { to: '/admin/access', label: 'Accesos', icon: ScanLine, center: true },
  { to: '/admin/routines', label: 'Rutinas', icon: Dumbbell },
  { to: '/admin/medals', label: 'Medallas', icon: Award },
];

export const ADMIN_TOOLS: NavItem[] = [
  { to: '/admin/medals', label: 'Medallas', icon: Award },
  { to: '/admin/challenges', label: 'Retos oficiales', icon: Trophy },
];

export const RECEPTION_NAV: NavItem[] = [
  { to: '/admin', label: 'Panel', icon: LayoutGrid, end: true },
  { to: '/admin/users', label: 'Socios', icon: Users },
  { to: '/admin/access', label: 'Accesos', icon: ScanLine, center: true },
  { to: '/admin/equipment', label: 'Equipos', icon: Wrench },
  { to: '/admin/settings', label: 'Ajustes', icon: Settings },
];

export const RECEPTION_TOOLS: NavItem[] = [
  { to: '/admin/manual-members', label: 'Ventas sin cuenta', icon: Wallet },
  { to: '/admin/medals', label: 'Medallas', icon: Award },
];

/**
 * Estructura común: barra inferior fija de 5 accesos en móvil (como en Figma) y
 * barra lateral en escritorio (RNF-03: web responsiva coherente con la app).
 */
export function Shell({ nav, tools }: { nav: NavItem[]; tools?: NavItem[] }) {
  const user = useAuth((s) => s.user);
  const location = useLocation();
  const navigate = useNavigate();
  const isTrainer = user?.role === 'TRAINER';
  const showModuleSwitch = isTrainer || (user?.role === 'RECEPTION' && user.athleteAccess);
  const athleteModuleActive = !location.pathname.startsWith('/admin');
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-7xl">
      <SideNav nav={nav} />
      <main className="safe-top w-full min-w-0 flex-1 px-3 pb-32 min-[375px]:px-4 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
        <div className="mx-auto w-full max-w-2xl lg:max-w-4xl">
          {showModuleSwitch && (
            <nav aria-label="Cambiar módulo" className="sticky top-[env(safe-area-inset-top)] z-30 mb-5 grid grid-cols-2 rounded-2xl border border-line bg-surface/95 p-1 shadow-lg backdrop-blur">
              <button
                type="button"
                aria-pressed={!athleteModuleActive}
                onClick={() => navigate(isTrainer ? '/admin/users' : '/admin')}
                className={cx('rounded-xl px-3 py-2 text-sm font-semibold transition', !athleteModuleActive ? 'bg-surface-3 text-ink' : 'text-muted')}
              >
                {isTrainer ? 'Módulo Entrenador' : 'Módulo Recepción'}
              </button>
              <button
                type="button"
                aria-pressed={athleteModuleActive}
                onClick={() => navigate('/')}
                className={cx('rounded-xl px-3 py-2 text-sm font-semibold transition', athleteModuleActive ? 'bg-surface-3 text-ink' : 'text-muted')}
              >
                Módulo Atleta
              </button>
            </nav>
          )}
          {tools && (
            <nav aria-label="Accesos rápidos del panel" className="mb-5 flex gap-2 overflow-x-auto">
              {tools.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cx(
                      'flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition',
                      isActive ? 'border-brand bg-brand-soft text-[#ff6f61]' : 'border-line bg-surface text-muted hover:text-ink',
                    )
                  }
                >
                  <item.icon className="size-4" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          )}
          <Outlet />
        </div>
      </main>
      <BottomNav nav={nav} />
    </div>
  );
}

function BottomNav({ nav }: { nav: NavItem[] }) {
  return (
    <nav className="glass safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-divider lg:hidden">
      <ul className="mx-auto grid h-[72px] max-w-xl items-center px-0.5 sm:px-2" style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}>
        {nav.map((item) => (
          <li key={item.to} className="flex min-w-0 justify-center">
            <NavLink to={item.to} end={item.end} className="group flex w-full min-w-0 flex-col items-center gap-0.5">
              {({ isActive }) =>
                item.center ? (
                  <>
                    <span
                      className={cx(
                        'grid size-10 place-items-center rounded-xl transition group-active:scale-95 sm:size-12 sm:rounded-2xl',
                        isActive
                          ? 'bg-brand text-white shadow-[var(--shadow-glow)] ring-2 ring-gold'
                          : 'bg-surface-2 text-subtle ring-1 ring-line',
                      )}
                    >
                      <item.icon className={cx('size-4 sm:size-5', isActive && 'text-gold')} />
                    </span>
                    <span className={cx('max-w-full truncate text-[9px] leading-tight sm:text-[11px]', isActive ? 'font-semibold text-ink' : 'text-muted')}>{item.label}</span>
                  </>
                ) : (
                  <>
                    <span className={cx('grid h-8 w-10 place-items-center rounded-xl transition sm:h-9 sm:w-12', isActive && 'bg-brand-soft')}>
                      <item.icon className={cx('size-4 sm:size-5', isActive ? 'text-[#ff6f61]' : 'text-subtle')} />
                    </span>
                    <span className={cx('max-w-full truncate text-[9px] leading-tight sm:text-[11px]', isActive ? 'font-semibold text-[#ff6f61]' : 'text-subtle')}>{item.label}</span>
                    <span className={cx('h-0.5 w-3 rounded bg-brand sm:w-4', !isActive && 'invisible')} />
                  </>
                )
              }
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function SideNav({ nav }: { nav: NavItem[] }) {
  const { user } = useAuth();
  const logout = useLogout();

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line px-5 py-8 lg:flex">
      <Logo />
      <ul className="mt-10 flex flex-col gap-1">
        {nav.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cx(
                  'flex h-12 items-center gap-3 rounded-xl px-4 text-sm font-medium transition',
                  isActive ? 'bg-brand-soft text-[#ff6f61]' : 'text-muted hover:bg-surface hover:text-ink',
                )
              }
            >
              <item.icon className="size-5" />
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="mt-auto rounded-2xl border border-line bg-surface p-3">
        <div className="flex items-center gap-3">
          <Avatar initials={user?.initials ?? '?'} url={user?.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{user?.nickname}</div>
            <div className="text-xs text-subtle">
              {user?.role === 'ADMIN' ? 'Administrador' : user?.role === 'TRAINER' ? 'Entrenador' : user?.role === 'RECEPTION' ? 'Recepción' : 'Atleta'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-danger/30 bg-danger-soft px-3 py-2 text-sm font-semibold text-danger transition hover:bg-danger/20"
        >
          <LogOut className="size-4" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
