import { useMutation } from '@tanstack/react-query';
import { ArrowUpDown, BellRing, ChevronDown, ChevronRight, Search, Send } from 'lucide-react';
import { useDeferredValue, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAdminUsers, useUserCounts } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Avatar, Badge, Button, cx, ErrorBox, Input, PageTitle, Spinner, TextArea } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { fmtDate, fmtMoney } from '@/lib/format';
import { MEMBERSHIP_TERM_LABEL, SUB_STATUS_LABEL } from '@/lib/labels';
import { useAuth } from '@/lib/auth-store';
import type { AdminUserRow, BulkWhatsAppSendResult, SubscriptionStatus } from '@/types/api';
import { AdminMenu } from './AdminMenu';

type Filter = 'ALL' | SubscriptionStatus;
const MAX_CUSTOM_MESSAGE_RECIPIENTS = 100;

export const STATUS_TONE: Record<SubscriptionStatus, 'neutral' | 'warn' | 'danger'> = { ACTIVE: 'neutral', EXPIRING: 'warn', EXPIRED: 'danger' };

/** RF-17 / HU-11: directorio filtrable por estado de suscripción. */
export default function UsersPage() {
  const [params, setParams] = useSearchParams();
  const scope = params.get('directory') === 'PERSONAL' ? 'PERSONAL' : 'MEMBERS';
  const status = (params.get('status') as Filter) || 'ALL';
  const [q, setQ] = useState('');
  const deferred = useDeferredValue(q);
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [customMessage, setCustomMessage] = useState('');
  const [bulkSendResult, setBulkSendResult] = useState<BulkWhatsAppSendResult | null>(null);
  const { data, isLoading, isFetching } = useAdminUsers(status, deferred, page, scope);
  const { data: counts } = useUserCounts();
  const currentRole = useAuth((s) => s.user?.role);
  const isAdmin = currentRole === 'ADMIN';
  const canSeePersonal = isAdmin || currentRole === 'RECEPTION';
  const navigate = useNavigate();
  const remindAll = useMutation({ mutationFn: () => api.post<{ sent: number }>('/admin/users/remind', { status: 'EXPIRING' }).then((r) => r.data) });
  const sendCustomMessage = useMutation({
    mutationFn: () => api.post<BulkWhatsAppSendResult>('/admin/users/whatsapp', {
      userIds: selectedIds,
      text: customMessage.trim(),
    }).then((r) => r.data),
    onSuccess: (result) => {
      setBulkSendResult(result);
      setSelectedIds([]);
      setCustomMessage('');
    },
  });

  useEffect(() => {
    setPage(0);
    setRows([]);
  }, [scope]);
  useEffect(() => {
    if (!canSeePersonal && scope === 'PERSONAL') setParams({}, { replace: true });
  }, [canSeePersonal, scope, setParams]);
  useEffect(() => {
    setSelectedIds([]);
    setCustomMessage('');
    setBulkSendResult(null);
  }, [scope]);
  useEffect(() => setPage(0), [status, deferred]);
  useEffect(() => {
    if (data) setRows((prev) => (data.page === 0 ? data.items : [...prev.filter((p) => !data.items.some((i) => i.user.id === p.user.id)), ...data.items]));
  }, [data]);

  const tabs: { value: Filter; label: string; count?: number }[] = [
    { value: 'ALL', label: 'Todos', count: counts?.all },
    { value: 'ACTIVE', label: 'Activo', count: counts?.active },
    { value: 'EXPIRING', label: 'Por Vencer', count: counts?.expiring },
    { value: 'EXPIRED', label: 'Vencido', count: counts?.expired },
  ];

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle title="Socios y personal." subtitle={`${counts?.all ?? '—'} atletas registrados · Control del gimnasio`} />

      <Input className="mt-6" icon={<Search className="size-5" />} placeholder="Buscar nombre, teléfono o ID" value={q} onChange={(e) => setQ(e.target.value)} />

      <div className={cx('mt-3 grid gap-1 rounded-2xl border border-line bg-surface p-1', canSeePersonal ? 'grid-cols-2' : 'grid-cols-1')}>
        {(['MEMBERS', 'PERSONAL'] as const).map((value) => (
          (!canSeePersonal && value === 'PERSONAL') ? null : (
          <button
            key={value}
            onClick={() => setParams(value === 'PERSONAL' ? { directory: value } : {}, { replace: true })}
            className={cx('rounded-xl py-2 text-center text-xs font-semibold transition', scope === value ? 'bg-surface-3 text-ink' : 'text-muted')}
          >
            {value === 'MEMBERS' ? 'Socios' : 'Personal'}
          </button>
          )
        ))}
      </div>
      {scope === 'MEMBERS' && (
        <div className="mt-3 grid grid-cols-4 gap-1 rounded-2xl border border-line bg-surface p-1">
          {tabs.map((t) => (
            <button
              key={t.value}
              onClick={() => setParams(t.value === 'ALL' ? {} : { status: t.value }, { replace: true })}
              className={cx('rounded-xl py-2 text-center transition', status === t.value ? 'bg-surface-3' : 'text-muted')}
            >
              <div className="text-xs font-semibold">{t.label}</div>
              <div className={cx('text-xs', status === t.value ? 'text-ink' : 'text-subtle')}>{t.count ?? '—'}</div>
            </button>
          ))}
        </div>
      )}
      {scope === 'MEMBERS' && counts && (
        <p className="mt-3 text-xs text-muted">
          Por Vencer: quedan {counts.thresholdDays} días o menos. Los {counts.active + counts.expiring} planes al día incluyen {counts.active} activos y {counts.expiring} por vencer.
        </p>
      )}

      {scope === 'MEMBERS' && isAdmin && status === 'EXPIRING' && (counts?.expiring ?? 0) > 0 && (
        <Button variant="secondary" size="md" block className="mt-4" loading={remindAll.isPending} icon={<BellRing className="size-4" />} onClick={() => remindAll.mutate()}>
          {remindAll.isSuccess ? `Recordatorio enviado a ${remindAll.data.sent} usuarios` : 'Enviar recordatorio push a todos'}
        </Button>
      )}

      {scope === 'MEMBERS' && selectedIds.length > 0 && (
        <form
          className="card mt-4 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!window.confirm(`¿Encolar este mensaje de WhatsApp para ${selectedIds.length} socios seleccionados?`)) return;
            sendCustomMessage.mutate();
          }}
        >
          <h2 className="display text-[22px]">Mensaje personalizado por WhatsApp</h2>
          <p className="mt-1 text-sm text-muted">
            Se enviará a {selectedIds.length} socios seleccionados. Usa <code>{'{nombre}'}</code> para incluir el apodo de cada persona.
            Se omitirán quienes no hayan aceptado WhatsApp.
          </p>
          <TextArea
            className="mt-3"
            rows={4}
            maxLength={1000}
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
            placeholder="Escribe el mensaje para los socios seleccionados"
          />
          <p className="mt-1 text-right text-xs text-subtle">{customMessage.length}/1000 · máximo {MAX_CUSTOM_MESSAGE_RECIPIENTS} destinatarios</p>
          <ErrorBox message={sendCustomMessage.error ? apiError(sendCustomMessage.error).message : null} />
          <Button
            type="submit"
            block
            className="mt-3"
            loading={sendCustomMessage.isPending}
            disabled={!customMessage.trim() || selectedIds.length > MAX_CUSTOM_MESSAGE_RECIPIENTS}
            icon={<Send className="size-4" />}
          >
            Enviar a {selectedIds.length} seleccionados
          </Button>
        </form>
      )}
      {bulkSendResult && (
        <p className="mt-3 rounded-xl bg-surface-2 p-3 text-sm text-muted">
          WhatsApp en cola: {bulkSendResult.queued}. Omitidos por falta de consentimiento: {bulkSendResult.skippedConsent};
          {' '}números inválidos: {bulkSendResult.invalidPhone}; cuentas no elegibles: {bulkSendResult.skippedIneligible}.
        </p>
      )}

      <div className="mb-3 mt-8 flex items-end justify-between">
        <h2 className="display text-[26px]">Directorio</h2>
        {scope === 'MEMBERS' && (
          <span className="flex items-center gap-1 pb-1 text-xs text-[#ff6f61]">
            Por vencimiento <ArrowUpDown className="size-3.5" />
          </span>
        )}
      </div>

      {isLoading && !rows.length ? (
        <Spinner />
      ) : (
        <div className="space-y-3">
          {rows.map((u) => (
            <div key={u.user.id} className="flex items-center gap-2">
              {scope === 'MEMBERS' && (
                <input
                  type="checkbox"
                  aria-label={`Seleccionar a ${u.user.fullName}`}
                  className="size-5 shrink-0 accent-[#d32f2f]"
                  checked={selectedIds.includes(u.user.id)}
                  disabled={!selectedIds.includes(u.user.id) && selectedIds.length >= MAX_CUSTOM_MESSAGE_RECIPIENTS}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setBulkSendResult(null);
                    setSelectedIds((current) => checked
                      ? [...current, u.user.id]
                      : current.filter((id) => id !== u.user.id));
                  }}
                />
              )}
              <button onClick={() => navigate(`/admin/users/${u.user.id}`)} className="card block min-w-0 w-full flex-1 p-4 text-left transition hover:border-surface-3">
                <div className="flex items-center gap-3">
                  <Avatar initials={u.user.initials} url={u.user.avatarUrl} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold">{u.user.fullName}</span>
                      {u.user.role === 'TRAINER' && <Badge tone="brand">Entrenador</Badge>}
                      {u.user.role === 'RECEPTION' && <Badge tone="brand">Recepción</Badge>}
                      {scope === 'PERSONAL' && u.user.athleteAccess && <Badge tone="neutral">Atleta</Badge>}
                    </div>
                    <div className="truncate text-xs text-muted">
                      {u.user.memberCode} · {u.user.nickname}
                    </div>
                  </div>
                  <ChevronRight className="size-5 text-subtle" />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs">
                  {scope === 'PERSONAL' ? (
                    <>
                      <Badge tone={u.enabled ? 'neutral' : 'danger'}>{u.enabled ? 'Habilitado' : 'Bloqueado'}</Badge>
                      <span className="text-muted">{u.user.athleteAccess ? 'Módulo Atleta activo' : 'Solo Recepción'}</span>
                    </>
                  ) : (
                    <>
                      <Badge tone={STATUS_TONE[u.status]}>{SUB_STATUS_LABEL[u.status]}</Badge>
                      <span className="text-muted">
                        {u.expiresAt ? fmtDate(u.expiresAt) : 'Sin plan'}
                        {u.status === 'EXPIRING' && u.daysLeft != null ? ` · ${u.daysLeft === 0 ? 'Hoy' : `En ${u.daysLeft} días`}` : ''}
                        {u.status === 'EXPIRED' ? ' · Sin acceso' : ''}
                      </span>
                    </>
                  )}
                </div>
                <div className="mt-2 text-xs text-subtle">
                  {scope === 'PERSONAL' ? u.phone : `${u.planName ?? 'Plan'} · ${fmtMoney(u.fee)}${u.term ? ` / ${MEMBERSHIP_TERM_LABEL[u.term]}` : ''} · ${u.phone}`}
                </div>
              </button>
            </div>
          ))}
          {!rows.length && <p className="py-6 text-center text-sm text-muted">Sin usuarios con este filtro.</p>}
        </div>
      )}

      {data && (
        <>
          <p className="mt-4 text-xs text-muted">
            Mostrando {rows.length} de {data.totalItems} · {scope === 'PERSONAL' ? 'Personal' : tabs.find((t) => t.value === status)?.label}
          </p>
          {data.hasNext && (
            <Button variant="secondary" block className="mt-3" loading={isFetching} onClick={() => setPage((p) => p + 1)} icon={<ChevronDown className="size-4" />}>
              Cargar más
            </Button>
          )}
        </>
      )}
    </div>
  );
}
