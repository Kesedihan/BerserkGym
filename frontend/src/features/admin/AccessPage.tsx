import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, ShieldCheck } from 'lucide-react';
import { useDeferredValue, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminUsers, useRecentAccesses } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Avatar, Badge, cx, ErrorBox, Input, PageTitle, Spinner } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { fmtTime, LOCALE } from '@/lib/format';
import { hapticSuccess } from '@/lib/native';
import type { AccessResult } from '@/types/api';
import { AdminMenu } from './AdminMenu';
import { QrScanner } from './QrScanner';

const CHECKPOINT = 'Recepción · Puesto 01';

/** HU-10 / RF-18: "Cada acceso cuenta" — escáner de recepción y validación manual. */
export default function AccessPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const admin = useAuth((s) => s.user);
  const [q, setQ] = useState('');
  const deferred = useDeferredValue(q);
  const search = useAdminUsers('ALL', deferred, 0);
  const { data: recent } = useRecentAccesses();
  const busy = useRef(false);

  const done = (r: AccessResult) => {
    qc.invalidateQueries({ queryKey: ['admin', 'recent-access'] });
    if (r.granted) hapticSuccess();
    navigate('/admin/access/result', { state: r });
  };
  const validate = useMutation({
    mutationFn: (token: string) => api.post<AccessResult>('/admin/access/validate', { token, checkpoint: CHECKPOINT }).then((r) => r.data),
    onSuccess: done,
    onSettled: () => (busy.current = false),
  });
  const manual = useMutation({
    mutationFn: (userId: number) => api.post<AccessResult>('/admin/access/manual', { userId, checkpoint: CHECKPOINT }).then((r) => r.data),
    onSuccess: done,
  });

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle
        title="Cada acceso cuenta."
        subtitle={`Recepción · ${new Date().toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
      />
      <div className="mb-4 mt-5 flex items-center justify-between">
        <Badge tone="brand" className="py-1.5">Recepción lista</Badge>
        <span className="text-xs text-muted">{recent?.todayCount ?? '—'} accesos hoy</span>
      </div>

      <QrScanner
        paused={validate.isPending}
        onScan={(text) => {
          if (busy.current) return;
          busy.current = true;
          validate.mutate(text);
        }}
      />
      {validate.isPending && <Spinner className="py-4" />}
      <ErrorBox message={validate.error ? apiError(validate.error).message : null} />
      <p className="mt-3 text-sm text-muted">El pase permite comprobar la identidad y la vigencia de la suscripción del usuario.</p>

      <h2 className="display mb-3 mt-8 text-[26px]">¿No tiene su QR?</h2>
      <Input icon={<Search className="size-5" />} placeholder="Buscar por nombre, teléfono o ID" value={q} onChange={(e) => setQ(e.target.value)} />
      {deferred.trim().length >= 2 && (
        <div className="card mt-3 divide-y divide-line">
          {search.data?.items.slice(0, 6).map((u) => (
            <button key={u.user.id} disabled={manual.isPending} onClick={() => manual.mutate(u.user.id)} className="flex w-full items-center gap-3 p-3 text-left hover:bg-surface-2">
              <Avatar initials={u.user.initials} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{u.user.fullName}</div>
                <div className="text-xs text-muted">
                  {u.user.memberCode} · {u.phone}
                </div>
              </div>
              <span className={cx('text-xs font-semibold', u.status === 'EXPIRED' ? 'text-danger' : u.status === 'EXPIRING' ? 'text-warn' : 'text-ok')}>Validar</span>
            </button>
          ))}
          {search.data && !search.data.items.length && <div className="p-3 text-sm text-muted">Sin coincidencias.</div>}
        </div>
      )}

      <div className="mb-3 mt-8 flex items-end justify-between">
        <h2 className="display text-[26px]">Accesos recientes</h2>
      </div>
      <div className="card divide-y divide-line">
        {recent?.items.map((a) => (
          <div key={a.id} className="flex items-center gap-3 p-4">
            <Avatar initials={a.user.initials} url={a.user.avatarUrl} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{a.user.fullName}</div>
              <div className={cx('text-xs', !a.granted ? 'text-danger' : a.reason === 'EXPIRING' ? 'text-warn' : 'text-muted')}>
                {!a.granted ? 'Acceso denegado · Plan vencido' : a.reason === 'EXPIRING' ? 'Válido · Por vencer' : 'Acceso validado'}
                {a.method === 'MANUAL' ? ' · Manual' : ''}
              </div>
            </div>
            <span className="text-sm text-muted">{fmtTime(a.scannedAt)}</span>
          </div>
        ))}
        {!recent?.items.length && <div className="p-4 text-sm text-muted">Todavía no hay accesos hoy.</div>}
      </div>
      <p className="mt-4 flex items-center gap-2 text-xs text-subtle">
        <ShieldCheck className="size-4" /> Puesto 01 · Sesión de {admin?.fullName}
      </p>
    </div>
  );
}
