import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Clock3, Plus, ReceiptText, Search } from 'lucide-react';
import { useDeferredValue, useEffect, useState, type FormEvent } from 'react';
import { useManualMemberPayments, useManualMembers, useMembershipPricing } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Badge, Button, ErrorBox, Field, Input, PageTitle, Select, Sheet, Spinner } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { fmtDate, fmtMoney } from '@/lib/format';
import { MEMBERSHIP_TERM_LABEL, SUB_STATUS_LABEL } from '@/lib/labels';
import type { ManualMemberView, ManualPaymentView, ManualSaleInput, ManualSaleResult, MembershipPricing, MembershipTerm, PaymentMethod, SaleOrigin, SubscriptionStatus } from '@/types/api';
import { AdminMenu } from './AdminMenu';

const TERM_OPTIONS: { value: MembershipTerm; label: string }[] = [
  { value: 'DAY', label: 'Día' },
  { value: 'WEEK', label: 'Semana' },
  { value: 'FORTNIGHT', label: 'Quincena' },
  { value: 'MONTH', label: 'Mes' },
  { value: 'CUSTOM', label: 'Personalizado' },
];

const METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: 'Efectivo',
  CARD: 'Tarjeta',
  TRANSFER: 'Transferencia',
};

const ORIGIN_LABEL: Record<SaleOrigin, string> = {
  WALK_IN: 'Presencial',
  REFERRAL: 'Referido',
  WHATSAPP: 'WhatsApp',
  SOCIAL_MEDIA: 'Redes sociales',
  OTHER: 'Otro',
};

const STATUS_TONE: Record<SubscriptionStatus, 'neutral' | 'warn' | 'danger'> = {
  ACTIVE: 'neutral',
  EXPIRING: 'warn',
  EXPIRED: 'danger',
};

function standardPlan(pricing: MembershipPricing | undefined, term: MembershipTerm) {
  if (!pricing) return null;
  switch (term) {
    case 'DAY': return { name: pricing.dailyPlanName, price: pricing.dailyFee };
    case 'WEEK': return { name: pricing.weeklyPlanName, price: pricing.weeklyFee };
    case 'FORTNIGHT': return { name: pricing.fortnightlyPlanName, price: pricing.fortnightlyFee };
    case 'MONTH': return { name: pricing.monthlyPlanName, price: pricing.monthlyFee };
    case 'CUSTOM': return null;
  }
}

function PaymentHistory({ payment }: { payment: ManualPaymentView }) {
  return (
    <article key={payment.id} className="rounded-xl border border-line bg-surface-2 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-semibold">{payment.planName}</div>
          <div className="mt-1 text-xs text-muted">
            {fmtMoney(payment.amount)} · {MEMBERSHIP_TERM_LABEL[payment.term]} · {METHOD_LABEL[payment.method]}
          </div>
        </div>
        <span className="shrink-0 text-xs text-subtle">{new Date(payment.paidAt).toLocaleDateString('es-CO')}</span>
      </div>
      <div className="mt-2 text-xs text-muted">
        Origen: {ORIGIN_LABEL[payment.origin]} · Vigencia: {fmtDate(payment.periodStart)}–{fmtDate(payment.periodEnd)}
      </div>
      <div className="mt-1 text-xs text-subtle">
        Registró: {payment.registeredBy ?? 'Personal eliminado'} · Ref. {payment.reference}
      </div>
    </article>
  );
}

export default function ManualMembersPage() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query.trim());
  const [page, setPage] = useState(0);
  const [members, setMembers] = useState<ManualMemberView[]>([]);
  const [saleTarget, setSaleTarget] = useState<ManualMemberView | null | undefined>(undefined);
  const [historyMember, setHistoryMember] = useState<ManualMemberView | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [term, setTerm] = useState<MembershipTerm>('MONTH');
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [durationDays, setDurationDays] = useState('30');
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [origin, setOrigin] = useState<SaleOrigin>('WALK_IN');
  const [success, setSuccess] = useState('');
  const pricing = useMembershipPricing();
  const membersQuery = useManualMembers(deferredQuery, page);
  const paymentHistory = useManualMemberPayments(historyMember?.id);
  const queryClient = useQueryClient();
  const isCreating = saleTarget === null;
  const saleOpen = saleTarget !== undefined;
  const selectedStandardPlan = standardPlan(pricing.data, term);

  useEffect(() => {
    setPage(0);
    setMembers([]);
  }, [deferredQuery]);

  useEffect(() => {
    const data = membersQuery.data;
    if (!data) return;
    setMembers((previous) => data.page === 0
      ? data.items
      : [...previous.filter((member) => !data.items.some((next) => next.id === member.id)), ...data.items]);
  }, [membersQuery.data]);

  useEffect(() => {
    if (!saleOpen) return;
    setFullName(saleTarget?.fullName ?? '');
    setPhone(saleTarget?.phone ?? '');
    setTerm('MONTH');
    setCustomName('');
    setCustomPrice('');
    setDurationDays('30');
    setMethod('CASH');
    setOrigin('WALK_IN');
  }, [saleOpen, saleTarget]);

  const saveSale = useMutation({
    mutationFn: (input: ManualSaleInput) => {
      const { fullName: name, phone: contact, ...sale } = input;
      return isCreating
        ? api.post<ManualSaleResult>('/admin/manual-members', { ...sale, fullName: name, phone: contact }).then((response) => response.data)
        : saleTarget
          ? api.post<ManualSaleResult>(`/admin/manual-members/${saleTarget.id}/payments`, sale).then((response) => response.data)
          : Promise.reject(new Error('Selecciona un socio para registrar el pago'));
    },
    onSuccess: (result) => {
      setSuccess(`Pago de ${fmtMoney(result.payment.amount)} registrado para ${result.member.fullName}.`);
      setSaleTarget(undefined);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'manual-members'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'manual-member-payments', result.member.id] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
  });

  const submitSale = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const sale: ManualSaleInput = {
      ...(isCreating ? { fullName: fullName.trim(), phone: phone.trim() } : {}),
      term,
      method,
      origin,
      ...(term === 'CUSTOM' ? {
        planName: customName.trim(),
        price: customPrice === '' ? undefined : Number(customPrice),
        durationDays: durationDays === '' ? undefined : Number(durationDays),
      } : {}),
    };
    saveSale.mutate(sale);
  };

  const showHistory = (member: ManualMemberView) => setHistoryMember(member);

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle title="Ventas sin cuenta." subtitle="Registra planes presenciales sin crear usuarios ni contraseñas." />

      <Button block className="mt-4" icon={<Plus className="size-4" />} onClick={() => { setSuccess(''); setSaleTarget(null); }}>
        Registrar socio y pago
      </Button>
      {success && <div role="status" className="mt-3 rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-300">{success}</div>}

      <Input
        className="mt-4"
        icon={<Search className="size-5" />}
        placeholder="Buscar por nombre o teléfono"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />

      {membersQuery.error && <div className="mt-4"><ErrorBox message={apiError(membersQuery.error).message} /></div>}
      {membersQuery.isLoading && !members.length ? <div className="mt-5"><Spinner /></div> : (
        <div className="mt-5 space-y-3">
          {members.map((member) => (
            <article key={member.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-semibold">{member.fullName}</h2>
                  <div className="mt-1 text-sm text-muted">{member.phone}</div>
                </div>
                <Badge tone={STATUS_TONE[member.status]}>{SUB_STATUS_LABEL[member.status]}</Badge>
              </div>
              <div className="mt-3 rounded-xl bg-surface-2 p-3">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold">{member.planName}</span>
                  <span>{fmtMoney(member.fee)}</span>
                </div>
                <div className="mt-1 text-xs text-muted">
                  {MEMBERSHIP_TERM_LABEL[member.term]} · Vence {fmtDate(member.expiresAt)}
                  {member.status === 'ACTIVE' || member.status === 'EXPIRING' ? ` · ${member.daysLeft} días` : ''}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="secondary" size="md" onClick={() => showHistory(member)} icon={<ReceiptText className="size-4" />}>
                  Ver pagos
                </Button>
                <Button size="md" onClick={() => { setSuccess(''); setSaleTarget(member); }} icon={<Plus className="size-4" />}>
                  Renovar plan
                </Button>
              </div>
            </article>
          ))}
          {!members.length && !membersQuery.isLoading && (
            <p className="py-8 text-center text-sm text-muted">No hay socios sin cuenta para esta búsqueda.</p>
          )}
        </div>
      )}

      {membersQuery.data?.hasNext && (
        <Button variant="secondary" block className="mt-4" loading={membersQuery.isFetching} onClick={() => setPage((current) => current + 1)} icon={<ChevronDown className="size-4" />}>
          Cargar más
        </Button>
      )}

      <Sheet open={saleOpen} onClose={() => setSaleTarget(undefined)} title={isCreating ? 'Registrar socio sin cuenta' : 'Renovar plan'} eyebrow="Venta presencial">
        <form className="space-y-4" onSubmit={submitSale}>
          {isCreating ? (
            <>
              <Field label="Nombre completo"><Input autoFocus required maxLength={120} value={fullName} onChange={(event) => setFullName(event.target.value)} /></Field>
              <Field label="Teléfono"><Input required type="tel" inputMode="tel" placeholder="300 123 4567" value={phone} onChange={(event) => setPhone(event.target.value)} /></Field>
            </>
          ) : (
            <div className="rounded-xl bg-surface-2 p-3">
              <div className="font-semibold">{saleTarget?.fullName}</div>
              <div className="mt-1 text-sm text-muted">{saleTarget?.phone}</div>
            </div>
          )}

          <Field label="Plan">
            <Select className="h-14 w-full rounded-2xl" value={term} onChange={(value) => setTerm(value as MembershipTerm)} options={TERM_OPTIONS} />
          </Field>
          {term === 'CUSTOM' ? (
            <>
              <Field label="Nombre del plan"><Input required maxLength={80} value={customName} onChange={(event) => setCustomName(event.target.value)} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Precio"><Input required type="number" min="0" step="0.01" value={customPrice} onChange={(event) => setCustomPrice(event.target.value)} /></Field>
                <Field label="Duración (días)"><Input required type="number" min="1" max="3650" step="1" value={durationDays} onChange={(event) => setDurationDays(event.target.value)} /></Field>
              </div>
            </>
          ) : selectedStandardPlan ? (
            <div className="rounded-xl border border-line bg-surface-2 p-3 text-sm">
              <div className="font-semibold">{selectedStandardPlan.name}</div>
              <div className="mt-1 text-muted">Precio configurado: {fmtMoney(selectedStandardPlan.price)}</div>
            </div>
          ) : (
            <ErrorBox message={pricing.error ? apiError(pricing.error).message : 'Cargando precios de los planes...'} />
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Método de pago">
              <Select className="h-14 w-full rounded-2xl" value={method} onChange={(value) => setMethod(value as PaymentMethod)}
                options={Object.entries(METHOD_LABEL).map(([value, label]) => ({ value, label }))} />
            </Field>
            <Field label="Origen">
              <Select className="h-14 w-full rounded-2xl" value={origin} onChange={(value) => setOrigin(value as SaleOrigin)}
                options={Object.entries(ORIGIN_LABEL).map(([value, label]) => ({ value, label }))} />
            </Field>
          </div>

          <p className="flex items-start gap-2 text-xs text-muted">
            <Clock3 className="mt-0.5 size-4 shrink-0" />
            El pago quedará asociado a la persona que lo registra y aparecerá en el historial financiero.
          </p>
          <ErrorBox message={saveSale.error ? apiError(saveSale.error).message : null} />
          <Button type="submit" block loading={saveSale.isPending}
            disabled={term !== 'CUSTOM' && !selectedStandardPlan}>
            {isCreating ? 'Registrar socio y pago' : 'Registrar renovación'}
          </Button>
        </form>
      </Sheet>

      <Sheet open={!!historyMember} onClose={() => setHistoryMember(null)} title="Historial de pagos" eyebrow={historyMember?.fullName}>
        {paymentHistory.error && <ErrorBox message={apiError(paymentHistory.error).message} />}
        {paymentHistory.isLoading ? <Spinner /> : (
          <div className="space-y-3">
            {paymentHistory.data?.map((payment) => <PaymentHistory key={payment.id} payment={payment} />)}
            {!paymentHistory.data?.length && <p className="py-6 text-center text-sm text-muted">Sin pagos registrados.</p>}
          </div>
        )}
      </Sheet>
    </div>
  );
}
