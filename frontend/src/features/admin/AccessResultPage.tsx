import { ArrowRight, CalendarCheck, ScanLine, ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Avatar, Badge, Button, cx, PageTitle } from '@/components/ui';
import { fmtDate, fmtDateLong, fmtTime } from '@/lib/format';
import type { AccessResult } from '@/types/api';
import { AdminMenu } from './AdminMenu';

/** CU-01 paso 5 y flujo alternativo 5a. */
export default function AccessResultPage() {
  const r = useLocation().state as AccessResult | null;
  const navigate = useNavigate();
  if (!r) return <Navigate to="/admin/access" replace />;

  const invalid = !r.user;
  const sub = r.subscription;
  const view = r.granted
    ? { title: 'Acceso validado.', hero: 'Todo listo para entrenar.', note: 'Suscripción activa · Ingreso autorizado', icon: ShieldCheck, tone: 'border-gold bg-gold-soft text-gold' }
    : invalid
      ? { title: 'Pase no válido.', hero: 'No se reconoce el pase.', note: r.message, icon: ShieldAlert, tone: 'border-warn bg-warn-soft text-warn' }
      : { title: 'Acceso denegado.', hero: 'Suscripción vencida.', note: `Venció el ${fmtDate(sub?.expiresAt)}`, icon: ShieldX, tone: 'border-danger bg-danger-soft text-danger' };
  const Icon = view.icon;

  return (
    <div className="pb-6">
      <AdminHeader action={<AdminMenu />} back={{ label: 'Control de acceso', to: '/admin/access' }} />
      <PageTitle title={view.title} subtitle={`Pase verificado · ${fmtDate(r.scannedAt)}, ${fmtTime(r.scannedAt)} h`} />

      <div className={cx('animate-pop mx-auto mt-8 grid size-20 place-items-center rounded-3xl border', view.tone)}>
        <Icon className="size-9" />
      </div>
      <h2 className="display mt-6 text-[32px]">{view.hero}</h2>
      <p className="mt-1 text-sm text-muted">{view.note}</p>

      {r.user && sub && (
        <div className="card mt-6 p-5">
          <div className="flex items-center gap-4">
            <Avatar initials={r.user.initials} url={r.user.avatarUrl} size="xl" />
            <div>
              <div className="text-2xl font-bold">{r.user.nickname}</div>
              <div className="text-sm text-muted">{r.user.fullName}</div>
              <div className="text-xs text-subtle">{r.user.memberCode}</div>
            </div>
          </div>
          <Badge tone={r.granted ? (sub.status === 'EXPIRING' ? 'warn' : 'neutral') : 'danger'} className="mt-3">
            {r.granted ? (sub.status === 'EXPIRING' ? 'Suscripción por vencer' : 'Suscripción activa') : 'Suscripción vencida'}
          </Badge>
          <dl className="mt-4 space-y-2 border-t border-divider pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Plan</dt><dd className="font-semibold">{sub.planName ?? '—'}</dd></div>
            <div className="flex justify-between">
              <dt className="text-muted">{r.granted ? 'Vigente hasta' : 'Venció el'}</dt>
              <dd className={cx('font-semibold', r.granted ? 'text-gold' : 'text-danger')}>{sub.expiresAt ? fmtDateLong(sub.expiresAt) : 'Sin plan'}</dd>
            </div>
            <div className="flex justify-between"><dt className="text-muted">Estado de acceso</dt><dd className="font-semibold">{r.granted ? 'Autorizado' : 'Denegado'}</dd></div>
            {r.streak && <div className="flex justify-between"><dt className="text-muted">Racha</dt><dd className="font-semibold">{r.streak.current} días 🔥</dd></div>}
          </dl>
        </div>
      )}

      {r.user && (
        <>
          <h2 className="display mb-3 mt-8 text-[26px]">Registro de entrada</h2>
          <div className="card p-5">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Entrada</dt><dd className="font-semibold">Hoy · {fmtTime(r.scannedAt)} h</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Punto de control</dt><dd className="font-semibold">{r.checkpoint}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Validado por</dt><dd className="font-semibold">{r.validatedBy}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Método</dt><dd className="font-semibold">{r.method === 'QR' ? 'Pase QR' : 'Búsqueda manual'}</dd></div>
            </dl>
          </div>
        </>
      )}

      <div className="mt-6 space-y-3">
        {!r.granted && r.user && (
          <Button variant="gold" block icon={<CalendarCheck className="size-5" />} onClick={() => navigate(`/admin/users/${r.user!.id}`)}>
            Procesar renovación ahora
          </Button>
        )}
        <Button block onClick={() => navigate('/admin/access')} icon={<ScanLine className="size-5" />}>
          Escanear siguiente pase
        </Button>
        {r.user && r.granted && (
          <Button variant="secondary" block onClick={() => navigate(`/admin/users/${r.user!.id}`)} icon={<ArrowRight className="size-4" />}>
            Ver ficha de {r.user.nickname.split(' ')[0]}
          </Button>
        )}
      </div>
    </div>
  );
}
