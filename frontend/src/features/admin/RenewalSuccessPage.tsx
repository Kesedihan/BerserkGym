import { ArrowRight, Check, CircleCheck, Users } from 'lucide-react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Avatar, Badge, Button, PageTitle } from '@/components/ui';
import { fmtDate, fmtDateLong, fmtMoney, fmtTime } from '@/lib/format';
import { PAYMENT_LABEL } from '@/lib/labels';
import type { RenewalResult } from '@/types/api';
import { AdminMenu } from './AdminMenu';

/** Confirmación tras "Plan Renovado" (CU-04 paso 4). */
export default function RenewalSuccessPage() {
  const id = useParams().id;
  const result = useLocation().state as RenewalResult | null;
  const navigate = useNavigate();
  if (!result) return <Navigate to={`/admin/users/${id}`} replace />;

  const p = result.payment;
  const prev = p.previousExpiry;
  return (
    <div className="pb-6">
      <AdminHeader action={<AdminMenu />} back={{ label: `Ficha de ${result.user.fullName}`, to: `/admin/users/${id}` }} />
      <PageTitle
        title={p.term === 'CUSTOM' ? 'Plan personalizado asignado.' : 'Un mes más de fuerza.'}
        subtitle={`${p.term === 'CUSTOM' ? 'Asignación registrada' : 'Renovación registrada'} · ${fmtDate(p.paidAt)}, ${fmtTime(p.paidAt)} h`}
      />

      <div className="card mt-6 flex items-center gap-4 border-gold/40 bg-gold-soft p-4">
        <span className="grid size-11 place-items-center rounded-xl border border-gold text-gold">
          <Check className="size-5" />
        </span>
        <div>
          <div className="font-semibold text-gold">
            {p.term === 'CUSTOM' ? 'Plan personalizado asignado correctamente' : 'Plan renovado correctamente'}
          </div>
          <div className="text-xs text-muted">Vigencia actualizada · Sin perder días</div>
        </div>
      </div>

      <div className="card mt-4 p-4">
        <div className="flex items-center gap-4">
          <Avatar initials={result.user.initials} url={result.user.avatarUrl} size="xl" />
          <div>
            <div className="text-2xl font-bold">{result.user.nickname}</div>
            <div className="text-sm text-muted">{result.user.fullName}</div>
            <div className="text-xs text-subtle">{result.user.memberCode}</div>
          </div>
        </div>
        <Badge className="mt-3">Activo · Plan al día</Badge>
      </div>

      <div className="card mt-4 p-5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Nueva vigencia</div>
        <div className="display mt-2 text-[40px]">{fmtDateLong(result.subscription.expiresAt)}</div>
        <div className="text-sm text-muted">Acceso total habilitado hasta las 23:59 h.</div>
        <dl className="mt-4 space-y-2 border-t border-divider pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Vencimiento anterior</dt><dd className="font-semibold">{prev ? fmtDate(prev) : 'Sin plan'}</dd></div>
          <div className="flex justify-between">
            <dt className="text-muted">Periodo añadido</dt>
            <dd className="font-semibold">
              {fmtDate(p.periodStart, { day: 'numeric', month: 'short' })} – {fmtDate(p.periodEnd)}
            </dd>
          </div>
          <div className="flex justify-between"><dt className="text-muted">Plan</dt><dd className="font-semibold">{result.subscription.planName}</dd></div>
        </dl>
      </div>

      <h2 className="display mt-8 text-[26px]">Detalle de la renovación</h2>
      <div className="card mt-3 p-5">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Pago confirmado</dt><dd className="font-semibold">{fmtMoney(p.amount)} · {PAYMENT_LABEL[p.method]}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Referencia</dt><dd className="font-semibold">{p.reference}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Registrado por</dt><dd className="font-semibold">{p.registeredBy}</dd></div>
        </dl>
      </div>
      <p className="mt-4 flex gap-2 text-xs text-muted">
        <CircleCheck className="size-4 shrink-0 text-brand" /> En Inicio verá «Suscripción al día». Su pase QR mantiene el acceso y el recordatorio de vencimiento queda cancelado.
      </p>

      <Button block className="mt-6" onClick={() => navigate(`/admin/users/${id}`)} icon={<ArrowRight className="size-4" />}>
        Volver a su ficha
      </Button>
      <Button variant="secondary" block className="mt-3" onClick={() => navigate('/admin/users')} icon={<Users className="size-4" />}>
        Continuar con usuarios
      </Button>
    </div>
  );
}
