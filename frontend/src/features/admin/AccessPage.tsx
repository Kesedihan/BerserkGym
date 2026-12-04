import { useMutation, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, Search, ShieldCheck } from 'lucide-react';
import { useDeferredValue, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccessConfig, useAdminUsers, useRecentAccesses, useStaticVenueQr } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Avatar, Badge, Button, cx, ErrorBox, Input, PageTitle, Spinner } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { fmtDate, fmtTime, LOCALE } from '@/lib/format';
import { SUB_STATUS_LABEL } from '@/lib/labels';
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
  const accessConfig = useAccessConfig();
  const venueQr = useStaticVenueQr(accessConfig.data?.accessMode === 'STATIC_VENUE');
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
  const regenerate = useMutation({
    mutationFn: () => api.post('/admin/access/static-qr/regenerate').then((r) => r.data),
    onSuccess: (data) => qc.setQueryData(['admin', 'static-qr'], data),
  });

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle
        title="Cada acceso cuenta."
        subtitle={`Recepción · ${new Date().toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
      />
      <div className="mb-4 mt-5 flex items-center justify-between">
        <Badge tone="brand" className="py-1.5">
          {accessConfig.data?.accessMode === 'STATIC_VENUE' ? 'QR de sede activo' : 'Recepción lista'}
        </Badge>
        <span className="text-xs text-muted">{recent?.todayCount ?? '—'} accesos hoy</span>
      </div>

      {accessConfig.isLoading ? <Spinner className="py-4" /> : accessConfig.error ? (
        <ErrorBox message={apiError(accessConfig.error).message} />
      ) : accessConfig.data?.accessMode === 'STATIC_VENUE' ? (
        <section id="venue-qr-print" className="venue-qr-print card mx-auto mt-5 max-w-lg p-5 text-center">
          <div className="venue-qr-screen-only">
            <h2 className="display text-[26px]">QR fijo de la sede</h2>
            <p className="mt-1 text-sm text-muted">Los atletas lo escanean desde su pase de ingreso.</p>
          </div>
          {venueQr.isLoading ? <Spinner className="py-8" /> : venueQr.error || !venueQr.data ? (
            <ErrorBox message={apiError(venueQr.error).message} />
          ) : (
            <>
              <div className="venue-qr-print-header">
                <p className="text-xs font-bold uppercase tracking-[0.2em]">BerserkGym · Control de acceso</p>
                <h2 className="mt-3 text-2xl font-bold">Escanea para registrar tu ingreso</h2>
                <p className="mt-2 text-sm">Abre la cámara o el pase de ingreso de BerserkGym y apunta al código.</p>
              </div>
              <div className="venue-qr-code mx-auto mt-5 w-fit rounded-2xl bg-white p-4">
                <QRCodeSVG value={venueQr.data.token} size={320} level="M" marginSize={4} title="Código QR de acceso a BerserkGym" />
              </div>
              <p className="venue-qr-screen-only mt-3 text-xs text-subtle">Versión {venueQr.data.version} · vigente hasta regeneración manual</p>
              <p className="venue-qr-print-footer">Código fijo de la sede · BerserkGym</p>
              <div className="venue-qr-screen-only mt-5 grid gap-3 print:hidden">
                <Button variant="secondary" onClick={() => window.print()} icon={<Printer className="size-4" />}>
                  Imprimir QR
                </Button>
                <Button
                  variant="danger"
                  loading={regenerate.isPending}
                  onClick={() => {
                    if (window.confirm('El QR impreso actual dejará de funcionar. ¿Quieres generar uno nuevo?')) {
                      regenerate.mutate();
                    }
                  }}
                >
                  Regenerar / Recargar QR
                </Button>
              </div>
              <ErrorBox message={regenerate.error ? apiError(regenerate.error).message : null} />
            </>
          )}
        </section>
      ) : (
        <section>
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
        </section>
      )}

      <section className="mt-8">
        <h2 className="display mb-3 text-[26px]">Buscar socio manualmente</h2>
        <Input icon={<Search className="size-5" />} placeholder="Nombre, teléfono o ID" value={q} onChange={(e) => setQ(e.target.value)} />
        <ErrorBox message={search.error ? apiError(search.error).message : null} />
        <ErrorBox message={manual.error ? apiError(manual.error).message : null} />
        {deferred.trim().length >= 2 && (
          <div className="card mt-3 divide-y divide-divider">
            {search.isLoading ? <Spinner className="py-6" /> : search.data?.items.slice(0, 6).map((u) => (
              <button
                key={u.user.id}
                disabled={manual.isPending}
                onClick={() => manual.mutate(u.user.id)}
                className="flex w-full items-center gap-3 p-3 text-left hover:bg-surface-2 disabled:opacity-60"
              >
                <Avatar initials={u.user.initials} url={u.user.avatarUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{u.user.fullName}</div>
                  <div className="text-xs text-muted">{u.user.memberCode} · {u.phone}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge tone={u.status === 'EXPIRED' ? 'danger' : u.status === 'EXPIRING' ? 'warn' : 'ok'}>
                      {SUB_STATUS_LABEL[u.status]}
                    </Badge>
                    <span className="text-xs text-muted">
                      Vence: {u.expiresAt ? fmtDate(u.expiresAt) : 'Sin fecha'}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-semibold text-brand">
                  {manual.isPending ? 'Validando…' : 'Validar'}
                </span>
              </button>
            ))}
            {!search.isLoading && search.data && !search.data.items.length && <div className="p-3 text-sm text-muted">Sin coincidencias.</div>}
          </div>
        )}
      </section>

      <div className="mb-3 mt-8 flex items-end justify-between">
        <h2 className="display text-[26px]">Accesos recientes</h2>
      </div>
      <div className="card divide-y divide-divider">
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
