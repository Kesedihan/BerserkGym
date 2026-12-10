import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CalendarCheck, CheckCircle2, ChevronDown, Clock, Dumbbell, Lock, Send, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAdminUser, useMembershipPricing, usePublicAttendance, usePublicProfile, usePublicRanks } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Avatar, Badge, Button, cx, ErrorBox, Field, Input, PageTitle, Segmented, Sheet, SkeletonBlock, Toggle } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { fmtDate, fmtDateLong, fmtMoney, fmtNumber, fmtTime } from '@/lib/format';
import { MEMBERSHIP_TERM_LABEL, PAYMENT_LABEL, SUB_STATUS_LABEL } from '@/lib/labels';
import { useAuth } from '@/lib/auth-store';
import type { AdminUserDetail, MembershipTerm, PaymentMethod, RenewalResult, Role } from '@/types/api';
import { AdminMenu } from './AdminMenu';
import { STATUS_TONE } from './UsersPage';
import { WeightCard, StrengthCard } from '../profile/ProfilePage';
import { MuscleStrengthLevelsCard } from '../ranks/MuscleStrengthLevelsCard';
import { WorkoutHistoryTab } from '../profile/WorkoutHistoryTab';

function expiryForTerm(base: Date, term: MembershipTerm) {
  const expiry = new Date(base);
  if (term === 'CUSTOM') return expiry;
  if (term === 'MONTH') {
    const day = expiry.getDate();
    expiry.setDate(1);
    expiry.setMonth(expiry.getMonth() + 1);
    const lastDay = new Date(expiry.getFullYear(), expiry.getMonth() + 1, 0).getDate();
    expiry.setDate(Math.min(day, lastDay));
  } else {
    expiry.setDate(expiry.getDate() + (term === 'DAY' ? 1 : term === 'WEEK' ? 7 : 15));
  }
  return expiry;
}

/** Ficha de usuario: plan, renovación (CU-04), recordatorios in-app y actividad. */
export default function UserDetailPage() {
  const id = Number(useParams().id);
  const { data: u, isLoading, error } = useAdminUser(id);
  const isAdmin = useAuth((s) => s.user?.role === 'ADMIN');
  const isTrainer = useAuth((s) => s.user?.role === 'TRAINER');
  const progressProfileId = (isAdmin || isTrainer) && u?.user.athleteAccess && Number.isSafeInteger(id) && id > 0
    ? id
    : undefined;
  const progressProfile = usePublicProfile(progressProfileId);
  const progressRanks = usePublicRanks(progressProfileId);
  const attendance = usePublicAttendance(progressProfileId, 6);
  const isReception = useAuth((s) => s.user?.role === 'RECEPTION');
  const { data: pricing, error: pricingError } = useMembershipPricing(isAdmin || isReception);
  const [method, setMethod] = useState<PaymentMethod>('CARD');
  const [term, setTerm] = useState<MembershipTerm>('MONTH');
  const [customPlanOpen, setCustomPlanOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customDurationDays, setCustomDurationDays] = useState('');
  const [paymentConfirmation, setPaymentConfirmation] = useState<'renew' | 'custom' | null>(null);
  const navigate = useNavigate();
  const qc = useQueryClient();
  useEffect(() => {
    setTerm(u?.subscription.term && u.subscription.term !== 'CUSTOM' ? u.subscription.term : 'MONTH');
  }, [u?.subscription.term]);
  useEffect(() => {
    setCustomPlanOpen(false);
    setCustomName('');
    setCustomPrice('');
    setCustomDurationDays('');
  }, [id]);

  const renew = useMutation({
    mutationFn: () => api.post<RenewalResult>(`/admin/users/${id}/renew`, { term, method }).then((r) => r.data),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      navigate(`/admin/users/${id}/renewed`, { state: r });
    },
  });
  const customPlan = useMutation({
    mutationFn: () => api.post<RenewalResult>(`/admin/users/${id}/custom-plan`, {
      name: customName.trim(),
      price: Number(customPrice),
      durationDays: Number(customDurationDays),
      method,
    }).then((r) => r.data),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      navigate(`/admin/users/${id}/renewed`, { state: r });
    },
  });
  const remind = useMutation({
    mutationFn: () => api.post(`/admin/users/${id}/remind`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'user', id] }),
  });
  const update = useMutation({
    mutationFn: (body: { enabled?: boolean }) =>
      api.patch<AdminUserDetail>(`/admin/users/${id}`, body).then((r) => r.data),
    onSuccess: (d) => {
      qc.setQueryData(['admin', 'user', id], d);
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      qc.invalidateQueries({ queryKey: ['admin', 'user-counts'] });
    },
  });
  const updateRole = useMutation({
    mutationFn: (role: Role) =>
      api.patch<{ user: AdminUserDetail['user'] }>(`/admin/users/${id}/role`, { role }).then((r) => r.data),
    onSuccess: ({ user }) => {
      qc.setQueryData<AdminUserDetail>(['admin', 'user', id], (current) => current ? { ...current, user } : current);
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
  const updateAthleteAccess = useMutation({
    mutationFn: (enabled: boolean) =>
      api.patch<{ user: AdminUserDetail['user'] }>(`/admin/users/${id}/athlete-access`, { enabled }).then((r) => r.data),
    onSuccess: ({ user }) => {
      qc.setQueryData<AdminUserDetail>(['admin', 'user', id], (current) => current ? { ...current, user } : current);
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });

  if (isLoading) return <UserDetailLoadingSkeleton />;
  if (error || !u) return <ErrorBox message={apiError(error).message} />;

  const sub = u.subscription;
  const hasMembership = u.user.role !== 'RECEPTION' || u.user.athleteAccess;
  const canManageMembership = (isAdmin || isReception) && hasMembership;
  const base = sub.expiresAt && sub.status !== 'EXPIRED' ? new Date(`${sub.expiresAt}T00:00:00`) : new Date(Date.now() - 86_400_000);
  const nextExpiry = expiryForTerm(base, term);
  const termFees: Record<MembershipTerm, number | undefined> = {
    DAY: pricing?.dailyFee,
    WEEK: pricing?.weeklyFee,
    FORTNIGHT: pricing?.fortnightlyFee,
    MONTH: pricing?.monthlyFee,
    CUSTOM: undefined,
  };
  const termLabels: { value: MembershipTerm; label: string }[] = [
    { value: 'DAY', label: 'Día' },
    { value: 'WEEK', label: 'Semana' },
    { value: 'FORTNIGHT', label: 'Quincena' },
    { value: 'MONTH', label: 'Mes' },
  ];
  const customDays = Number(customDurationDays);
  const customExpiry = new Date(base);
  if (Number.isInteger(customDays) && customDays >= 1 && customDays <= 3650) {
    customExpiry.setDate(customExpiry.getDate() + customDays);
  }
  const customPlanValid = customName.trim().length > 0
    && Number.isFinite(Number(customPrice)) && Number(customPrice) >= 0
    && Number.isInteger(customDays) && customDays >= 1 && customDays <= 3650;
  const selectedPlanName = term === 'CUSTOM'
    ? 'Plan personalizado'
    : {
        DAY: pricing?.dailyPlanName,
        WEEK: pricing?.weeklyPlanName,
        FORTNIGHT: pricing?.fortnightlyPlanName,
        MONTH: pricing?.monthlyPlanName,
      }[term];
  const isCustomConfirmation = paymentConfirmation === 'custom';
  const confirmationPending = isCustomConfirmation ? customPlan.isPending : renew.isPending;
  const confirmationError = isCustomConfirmation ? customPlan.error : renew.error;
  const confirmationAmount = isCustomConfirmation ? Number(customPrice) : termFees[term];
  const confirmationExpiry = isCustomConfirmation ? customExpiry : nextExpiry;
  const confirmationPlan = isCustomConfirmation ? customName.trim() : selectedPlanName;
  const confirmationTerm = isCustomConfirmation
    ? `${customDays} días`
    : termLabels.find((option) => option.value === term)?.label ?? '';
  const openPaymentConfirmation = (kind: 'renew' | 'custom') => {
    renew.reset();
    customPlan.reset();
    setPaymentConfirmation(kind);
  };
  const closePaymentConfirmation = () => {
    if (!confirmationPending) setPaymentConfirmation(null);
  };
  const box = {
    ACTIVE: { cls: 'bg-surface border-line', tone: 'text-ok', icon: <CheckCircle2 className="size-5" />, title: `Plan vigente · ${sub.daysLeft} días restantes` },
    EXPIRING: { cls: 'bg-warn-soft border-warn/20', tone: 'text-warn', icon: <Clock className="size-5" />, title: sub.message },
    EXPIRED: { cls: 'bg-danger-soft border-danger/25', tone: 'text-danger', icon: <AlertCircle className="size-5" />, title: sub.expiresAt ? 'Suscripción vencida' : 'Sin plan activo' },
  }[sub.status];

  return (
    <div className="pb-6">
      <AdminHeader action={<AdminMenu />} back={{ label: u.user.role === 'RECEPTION' ? 'Personal' : 'Socios', to: `/admin/users?directory=${u.user.role === 'RECEPTION' ? 'PERSONAL' : 'MEMBERS'}` }} />
      <PageTitle title={u.user.role === 'RECEPTION' ? 'Ficha de personal.' : 'Ficha de socio.'} subtitle="Consulta sus datos y acompaña su progreso." />

      <div className="card mt-6 p-4">
        <div className="flex items-center gap-4">
          <Avatar initials={u.user.initials} url={u.user.avatarUrl} size="xl" />
          <div className="min-w-0">
            <div className="truncate text-2xl font-bold">{u.user.nickname}</div>
            <div className="text-sm text-muted">{u.user.fullName}</div>
            <div className="text-xs text-subtle">
              {u.user.memberCode} · Socio desde {fmtDate(u.memberSince, { month: 'short', year: 'numeric' })}
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {u.user.role === 'RECEPTION'
            ? <Badge tone="brand">Recepción</Badge>
            : <Badge tone={STATUS_TONE[sub.status]}>{SUB_STATUS_LABEL[sub.status]}</Badge>}
          {u.user.role === 'TRAINER' && <Badge tone="brand">Entrenador</Badge>}
          {u.user.role === 'RECEPTION' && u.user.athleteAccess && <Badge tone="neutral">Atleta</Badge>}
          {!u.enabled && <Badge tone="danger"><Lock className="mr-1 inline size-3" />Cuenta bloqueada</Badge>}
        </div>
      </div>

      <nav aria-label="Accesos rápidos de la ficha" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {canManageMembership && (
          <a href="#membership-actions" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-divider bg-surface px-3 py-2 text-sm font-semibold hover:bg-surface-2">
            <CalendarCheck className="size-4" /> Membresía
          </a>
        )}
        <a href="#member-activity" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-divider bg-surface px-3 py-2 text-sm font-semibold hover:bg-surface-2">
          <Clock className="size-4" /> Actividad
        </a>
        {(isAdmin || isTrainer) && u.user.athleteAccess && (
          <a href="#athlete-progress" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-divider bg-surface px-3 py-2 text-sm font-semibold hover:bg-surface-2">
            <Dumbbell className="size-4" /> Progreso
          </a>
        )}
        {isAdmin && (
          <a href="#member-permissions" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-divider bg-surface px-3 py-2 text-sm font-semibold hover:bg-surface-2">
            <ShieldCheck className="size-4" /> Permisos
          </a>
        )}
      </nav>

      {(u.user.role === 'ADMIN' || u.user.role === 'TRAINER') && (
        <Button variant="secondary" block className="mt-3" onClick={() => navigate(`/admin/routines/new?athlete=${u.user.id}`)} icon={<Dumbbell className="size-4" />}>
          Crear y asignar rutina
        </Button>
      )}

      <div className={cx('mt-4 grid grid-cols-1 items-start gap-4', canManageMembership && 'lg:grid-cols-2')}>
        {canManageMembership && <div id="membership" className={cx('card p-5', box.cls)}>
          <div className={cx('flex items-center gap-2 font-semibold', box.tone)}>
            {box.icon} {box.title}
          </div>
          <div className="display mt-3 text-[36px]">{sub.expiresAt ? fmtDateLong(sub.expiresAt) : 'Sin fecha'}</div>
          {sub.expiresAt && (
            <div className={cx('text-xs', box.tone)}>
              {sub.status === 'EXPIRED' ? `Sin acceso desde el ${fmtDate(sub.expiresAt, { day: 'numeric', month: 'short' })}` : `Acceso permitido hasta el ${fmtDate(sub.expiresAt, { day: 'numeric', month: 'short' })}, 23:59 h.`}
            </div>
          )}
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Plan actual</dt><dd className="font-semibold">{sub.planName ?? '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Cuota pagada</dt><dd className="font-semibold">{fmtMoney(sub.fee)}{sub.term ? ` / ${MEMBERSHIP_TERM_LABEL[sub.term]}` : ''}</dd></div>
            <div className="flex justify-between">
              <dt className="text-muted">Último pago</dt>
              <dd className="font-semibold">{u.lastPayment ? `${fmtDate(u.lastPayment.paidAt)} · ${fmtMoney(u.lastPayment.amount)} / ${MEMBERSHIP_TERM_LABEL[u.lastPayment.term]}` : '—'}</dd>
            </div>
          </dl>
        </div>}
        <section className="card p-5">
          <h2 className="font-semibold">Datos y resumen</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div className="min-w-0">
              <p className="text-xs text-muted">Teléfono</p>
              <p className="break-words font-semibold">{u.phone || '—'}</p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted">Correo</p>
              <p className="break-words font-semibold">{u.email ?? 'Sin correo'}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Entrenamientos</p>
              <p className="font-semibold">{u.totalWorkouts}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Racha actual</p>
              <p className="font-semibold">{u.currentStreak} días</p>
            </div>
          </div>
          <div className="mt-4 border-t border-divider pt-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted">Última visita</span>
              <span className="text-right font-semibold">{u.lastAccessAt ? `${fmtDate(u.lastAccessAt, { day: 'numeric', month: 'short' })} · ${fmtTime(u.lastAccessAt)} h` : 'Sin visitas'}</span>
            </div>
            <div className="mt-2 flex justify-between gap-3">
              <span className="text-muted">Entrenador</span>
              <span className="text-right font-semibold">{u.coach ?? '—'}</span>
            </div>
          </div>
        </section>
      </div>

      {canManageMembership && (
        <details id="membership-actions" className="card group/membership mt-4 p-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
            <span>Gestionar membresía</span>
            <ChevronDown className="size-5 shrink-0 transition-transform group-open/membership:rotate-180" />
          </summary>
          <div className="mt-4 grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
            {isAdmin && (
              <section className="rounded-xl border border-divider p-4">
                <h2 className="font-semibold">Plan personalizado</h2>
                <p className="mt-1 text-xs text-muted">Asigna un plan con nombre, precio y duración propios.</p>
                <Button
                  variant="secondary"
                  block
                  className="mt-3"
                  onClick={() => setCustomPlanOpen((open) => !open)}
                >
                  {customPlanOpen ? 'Cancelar' : 'Asignar plan personalizado'}
                </Button>
                {customPlanOpen && (
                  <div className="mt-3 space-y-3">
                    <Field label="Nombre del plan">
                      <Input value={customName} maxLength={80} onChange={(event) => setCustomName(event.target.value)} placeholder="Ej. Plan estudiante" />
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Precio (COP)">
                        <Input type="number" min="0" step="1" inputMode="numeric" value={customPrice} onChange={(event) => setCustomPrice(event.target.value)} placeholder="0" />
                      </Field>
                      <Field label="Duración (días)">
                        <Input type="number" min="1" max="3650" step="1" inputMode="numeric" value={customDurationDays} onChange={(event) => setCustomDurationDays(event.target.value)} placeholder="30" />
                      </Field>
                    </div>
                    <p className="text-xs text-subtle">
                      Nueva vigencia prevista: {Number.isInteger(customDays) && customDays >= 1 && customDays <= 3650
                        ? fmtDate(customExpiry.toISOString())
                        : 'Ingresa la duración para calcularla.'}
                    </p>
                    <Button
                      block
                      loading={customPlan.isPending}
                      disabled={!customPlanValid}
                      onClick={() => openPaymentConfirmation('custom')}
                      icon={<CalendarCheck className="size-5" />}
                    >
                      Asignar y registrar pago
                    </Button>
                    <ErrorBox message={customPlan.error ? apiError(customPlan.error).message : null} />
                  </div>
                )}
              </section>
            )}

            <section className="rounded-xl border border-divider p-4">
              <h2 className="font-semibold">Renovar plan</h2>
              <p className="mt-1 text-sm text-muted">
                El nuevo plazo se suma desde el vencimiento actual.
                {sub.status !== 'EXPIRED' && sub.daysLeft ? ` Conserva sus ${sub.daysLeft} días restantes.` : ' Al estar vencido, el periodo empieza hoy.'}
              </p>
              <Segmented className="mt-4" size="sm" value={term} onChange={setTerm} options={termLabels} />
              <Segmented
                className="mt-2"
                size="sm"
                value={method}
                onChange={setMethod}
                options={(Object.keys(PAYMENT_LABEL) as PaymentMethod[]).map((m) => ({ value: m, label: PAYMENT_LABEL[m] }))}
              />
              <Button block className="mt-3" loading={renew.isPending} disabled={!pricing} onClick={() => openPaymentConfirmation('renew')} icon={<CalendarCheck className="size-5" />}>
                Plan Renovado
              </Button>
              <p className="mt-2 text-xs text-subtle">
                Nueva vigencia: {fmtDate(nextExpiry.toISOString())} · {fmtMoney(termFees[term])}
              </p>
              <ErrorBox message={renew.error ? apiError(renew.error).message : null} />
              <ErrorBox message={pricingError ? apiError(pricingError).message : null} />
            </section>

            <details className="group/reminder rounded-xl border border-divider p-4 xl:col-span-2">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
                <span>Recordatorio para el socio</span>
                <ChevronDown className="size-5 shrink-0 transition-transform group-open/reminder:rotate-180" />
              </summary>
              <p className="mt-3 text-sm text-muted">«{u.reminderPreview}»</p>
              <p className="mt-2 text-xs text-subtle">El socio verá el aviso en el centro de notificaciones de BerserkGym.</p>
              <Button variant="secondary" block className="mt-4" loading={remind.isPending} disabled={!u.canSendReminder} onClick={() => remind.mutate()} icon={<Send className="size-4" />}>
                {remind.isSuccess ? 'Aviso registrado' : 'Enviar recordatorio'}
              </Button>
              {u.reminderDisabledReason && <p className="mt-2 text-xs text-subtle">{u.reminderDisabledReason}</p>}
              <ErrorBox message={remind.error ? apiError(remind.error).message : null} />
              {u.lastReminderAt && (
                <p className="mt-2 text-xs text-subtle">
                  Último envío: {fmtDate(u.lastReminderAt, { day: 'numeric', month: 'short' })}, {fmtTime(u.lastReminderAt)} h
                </p>
              )}
            </details>
          </div>
        </details>
      )}

      <details id="member-activity" className="card group mt-4 p-4">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
          <span>Actividad y visitas</span>
          <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-divider p-4">
            <h3 className="font-semibold">Actividad reciente</h3>
            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Última visita</dt>
                <dd className="text-right font-semibold">{u.lastAccessAt ? `${fmtDate(u.lastAccessAt, { day: 'numeric', month: 'short' })} · ${fmtTime(u.lastAccessAt)} h` : 'Sin visitas'}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Entrenamientos</dt>
                <dd className="text-right font-semibold">{u.totalWorkouts} · racha de {u.currentStreak} días</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Entrenador</dt>
                <dd className="text-right font-semibold">{u.coach ?? '—'}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Plan de entrenamiento</dt>
                <dd className="text-right font-semibold">{u.trainingPlan ?? '—'}</dd>
              </div>
            </dl>
          </section>
          <section className="rounded-xl border border-divider p-4">
            <h3 className="font-semibold">Historial de visitas ({u.accessHistory.length})</h3>
            {u.accessHistory.length > 0 ? (
              <ul className="mt-2 divide-y divide-divider">
                {u.accessHistory.map((visit) => (
                  <li key={visit.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium">{fmtDate(visit.visitedAt, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {fmtTime(visit.visitedAt)} h · {visit.method === 'MANUAL' ? 'Registro manual' : visit.method === 'SELF_QR' ? 'Pase QR' : 'Código QR'}
                      </p>
                    </div>
                    <span className="shrink-0 text-right text-xs text-muted">{visit.checkpoint || 'Sede'}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted">Aún no hay visitas registradas.</p>
            )}
          </section>
        </div>
      </details>

      {(isAdmin || isTrainer) && u.user.athleteAccess && (
        <details id="athlete-progress" className="card group mt-4 p-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
            <span>Progreso del atleta</span>
            <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-1 text-xs text-muted">Peso, fuerza por ejercicio, entrenamientos y días de asistencia.</p>
          <div className="mt-4 grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
            {progressProfile.error && <ErrorBox message={apiError(progressProfile.error).message} />}
            {progressProfile.data && (
              <div className="card flex items-center justify-between p-4 xl:col-span-2">
                <span className="text-sm text-muted">Peso actual registrado</span>
                <span className="display text-3xl">
                  {progressProfile.data.weightKg != null ? `${fmtNumber(progressProfile.data.weightKg, 1)} kg` : '—'}
                </span>
              </div>
            )}
            <WeightCard months={6} profileId={u.user.id} />
            <div className="xl:col-span-2">
              <MuscleStrengthLevelsCard
                muscleRanks={progressRanks.data?.muscles}
                bodyWeightKg={progressProfile.data?.weightKg}
                isLoading={progressRanks.isLoading}
                error={progressRanks.error}
              />
            </div>
            <StrengthCard months={6} profileId={u.user.id} />
            <div className="card p-4">
              <h3 className="font-semibold">Días que fue al gimnasio</h3>
              <p className="mt-1 text-xs text-muted">Asistencias y días de entrenamiento en los últimos 6 meses.</p>
              {attendance.isLoading && <p className="mt-3 text-sm text-muted">Cargando asistencias…</p>}
              {attendance.error && <div className="mt-3"><ErrorBox message={apiError(attendance.error).message} /></div>}
              {attendance.data?.length ? (
                <>
                  <p className="mt-3 text-sm font-semibold">{attendance.data.length} días registrados</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {attendance.data.slice().reverse().map((day) => (
                      <span key={day} className="rounded-full bg-surface-2 px-3 py-1.5 text-xs text-muted">{fmtDate(day)}</span>
                    ))}
                  </div>
                </>
              ) : !attendance.isLoading && !attendance.error ? (
                <p className="mt-3 text-sm text-muted">No hay visitas registradas en este periodo.</p>
              ) : null}
            </div>
            <div className="xl:col-span-2">
              <h3 className="mb-3 font-semibold">Entrenamientos realizados</h3>
              <WorkoutHistoryTab key={u.user.id} profileId={u.user.id} sex={progressProfile.data?.strengthReferenceSex} />
            </div>
          </div>
        </details>
      )}
      {isAdmin && (
        <details id="member-permissions" className="card group mt-4 p-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
            <span>Accesos y permisos</span>
            <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-divider pb-4 text-sm">
              <div>
                <div className="font-semibold">Cuenta habilitada</div>
                <div className="text-xs text-subtle">{u.enabled ? 'Puede iniciar sesión y acceder.' : 'No puede iniciar sesión ni entrar al gimnasio.'}</div>
              </div>
              <Toggle checked={u.enabled} onChange={(v) => !update.isPending && update.mutate({ enabled: v })} />
            </div>
            {u.user.role === 'RECEPTION' ? (
              <>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <div>
                    <div className="font-semibold">Acceso al módulo Atleta</div>
                    <div className="text-xs text-subtle">Permite cambiar entre Recepción y Atleta.</div>
                  </div>
                  <Toggle checked={u.user.athleteAccess} onChange={(v) => updateAthleteAccess.mutate(v)} />
                </div>
                <ErrorBox message={updateAthleteAccess.error ? apiError(updateAthleteAccess.error).message : null} />
                <Button
                  variant="secondary"
                  block
                  loading={updateRole.isPending}
                  onClick={() => updateRole.mutate('USER')}
                  icon={<ShieldCheck className="size-4" />}
                >
                  Quitar rol de Recepción
                </Button>
              </>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Button
                  variant="secondary"
                  block
                  loading={updateRole.isPending}
                  onClick={() => updateRole.mutate(u.user.role === 'TRAINER' ? 'USER' : 'TRAINER')}
                  icon={<ShieldCheck className="size-4" />}
                >
                  {u.user.role === 'TRAINER' ? 'Quitar rol de entrenador' : 'Asignar como entrenador'}
                </Button>
                <Button
                  variant="secondary"
                  block
                  loading={updateRole.isPending}
                  onClick={() => updateRole.mutate('RECEPTION')}
                  icon={<ShieldCheck className="size-4" />}
                >
                  Asignar rol de Recepción
                </Button>
              </div>
            )}
            {updateRole.isSuccess && (
              <p className="text-center text-xs text-ok">Rol actualizado. Debe volver a iniciar sesión para cargar sus permisos.</p>
            )}
            <ErrorBox message={updateRole.error ? apiError(updateRole.error).message : null} />
          </div>
        </details>
      )}
      <ErrorBox message={update.error ? apiError(update.error).message : null} />
      <Sheet
        open={paymentConfirmation !== null}
        onClose={closePaymentConfirmation}
        title="Confirmar pago"
        subtitle={`Revisa los datos antes de registrar el pago de ${u.user.fullName}.`}
        footer={
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" disabled={confirmationPending} onClick={closePaymentConfirmation}>
              Cancelar
            </Button>
            <Button
              loading={confirmationPending}
              onClick={() => {
                if (isCustomConfirmation) customPlan.mutate();
                else renew.mutate();
              }}
            >
              Confirmar pago
            </Button>
          </div>
        }
      >
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Socio</dt>
            <dd className="text-right font-semibold">{u.user.fullName} · {u.user.nickname}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Plan</dt>
            <dd className="text-right font-semibold">{confirmationPlan}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Plazo</dt>
            <dd className="text-right font-semibold">{confirmationTerm}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Medio de pago</dt>
            <dd className="text-right font-semibold">{PAYMENT_LABEL[method]}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-divider pt-3">
            <dt className="text-muted">Valor a cobrar</dt>
            <dd className="text-right font-bold">{fmtMoney(confirmationAmount)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Nuevo vencimiento</dt>
            <dd className="text-right font-semibold">{fmtDate(confirmationExpiry.toISOString())}</dd>
          </div>
        </dl>
        <ErrorBox message={confirmationError ? apiError(confirmationError).message : null} />
      </Sheet>
    </div>
  );
}

function UserDetailLoadingSkeleton() {
  return (
    <div role="status" aria-label="Cargando ficha de socio" aria-busy="true">
      <AdminHeader action={<SkeletonBlock className="size-11 rounded-2xl" />} back={{ label: 'Volver' }} />
      <PageTitle title="Ficha de socio." subtitle="Consulta sus datos y acompaña su progreso." />

      <section className="card mt-6 p-4">
        <div className="flex items-center gap-4">
          <SkeletonBlock className="size-20 shrink-0 rounded-2xl" />
          <div className="min-w-0 flex-1 space-y-3">
            <SkeletonBlock className="h-6 w-2/3" />
            <SkeletonBlock className="h-4 w-1/2" />
            <SkeletonBlock className="h-3 w-3/4" />
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <SkeletonBlock className="h-6 w-20 rounded-md" />
          <SkeletonBlock className="h-6 w-24 rounded-md" />
        </div>
        <div className="mt-4 border-t border-divider pt-4">
          <SkeletonBlock className="h-4 w-1/2" />
          <SkeletonBlock className="mt-3 h-11 w-full rounded-xl" />
        </div>
      </section>

      <section className="card mt-4 space-y-4 p-5">
        <SkeletonBlock className="h-5 w-2/5" />
        <SkeletonBlock className="h-9 w-3/4" />
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex justify-between gap-4">
            <SkeletonBlock className="h-4 w-1/3" />
            <SkeletonBlock className="h-4 w-1/3" />
          </div>
        ))}
      </section>

      <section className="mt-8 space-y-3">
        <SkeletonBlock className="h-7 w-1/3" />
        <SkeletonBlock className="h-4 w-3/4" />
        <div className="grid grid-cols-2 gap-3">
          <SkeletonBlock className="h-11 rounded-xl" />
          <SkeletonBlock className="h-11 rounded-xl" />
        </div>
        <SkeletonBlock className="h-11 w-full rounded-2xl" />
        <SkeletonBlock className="h-4 w-2/3" />
      </section>

      <section className="card mt-6 space-y-4 p-5">
        <SkeletonBlock className="h-6 w-1/2" />
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="flex justify-between gap-4">
            <SkeletonBlock className="h-4 w-1/3" />
            <SkeletonBlock className="h-4 w-1/3" />
          </div>
        ))}
      </section>
    </div>
  );
}
