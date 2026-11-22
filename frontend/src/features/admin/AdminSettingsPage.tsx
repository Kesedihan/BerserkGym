import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus, Save, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useMembershipPricing, useMotivationalMessages } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Button, ErrorBox, Field, Input, PageTitle, Spinner, TextArea, Toggle } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { fmtMoney } from '@/lib/format';
import type { MembershipPricing, MotivationalMessage } from '@/types/api';
import { AdminMenu } from './AdminMenu';

type FeeDraft = Record<keyof MembershipPricing, string>;

const RATE_FIELDS: { key: keyof MembershipPricing; label: string; term: string }[] = [
  { key: 'dailyFee', label: 'Día', term: '1 día' },
  { key: 'weeklyFee', label: 'Semana', term: '7 días' },
  { key: 'fortnightlyFee', label: 'Quincena', term: '15 días' },
  { key: 'monthlyFee', label: 'Mes', term: '1 mes calendario' },
];

export default function AdminSettingsPage() {
  const pricingQuery = useMembershipPricing();
  const [messagePage, setMessagePage] = useState(0);
  const [messageQuery, setMessageQuery] = useState('');
  const [messageStatus, setMessageStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const messagesQuery = useMotivationalMessages(
    messagePage,
    messageQuery,
    messageStatus === 'all' ? undefined : messageStatus === 'active',
  );
  const queryClient = useQueryClient();
  const [fees, setFees] = useState<FeeDraft>();
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    if (pricingQuery.data) {
      setFees({
        dailyFee: String(pricingQuery.data.dailyFee),
        weeklyFee: String(pricingQuery.data.weeklyFee),
        fortnightlyFee: String(pricingQuery.data.fortnightlyFee),
        monthlyFee: String(pricingQuery.data.monthlyFee),
      });
    }
  }, [pricingQuery.data]);

  useEffect(() => {
    if (messagesQuery.data && !messagesQuery.isPlaceholderData) {
      setDrafts((current) => ({
        ...current,
        ...Object.fromEntries(messagesQuery.data.items.map((message) => [message.id, message.text])),
      }));
    }
  }, [messagesQuery.data, messagesQuery.isPlaceholderData]);

  useEffect(() => {
    const data = messagesQuery.data;
    if (!messagesQuery.isPlaceholderData && data && messagePage > 0 && data.items.length === 0 && data.totalPages <= messagePage) {
      setMessagePage(Math.max(0, data.totalPages - 1));
    }
  }, [messagePage, messagesQuery.data, messagesQuery.isPlaceholderData]);

  const savePricing = useMutation({
    mutationFn: (body: MembershipPricing) => api.put<MembershipPricing>('/admin/pricing', body).then((r) => r.data),
    onSuccess: (data) => {
      queryClient.setQueryData(['admin', 'pricing'], data);
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });

  const saveMessage = useMutation({
    mutationFn: ({ id, text, active }: { id: number; text: string; active: boolean }) =>
      api.put<MotivationalMessage>(`/admin/motivations/${id}`, { text, active }).then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'motivations'] }),
  });

  const addMessage = useMutation({
    mutationFn: (text: string) => api.post<MotivationalMessage>('/admin/motivations', { text, active: true }).then((r) => r.data),
    onSuccess: () => {
      setNewMessage('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'motivations'] });
    },
  });

  const deleteMessage = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/motivations/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'motivations'] }),
  });

  if (pricingQuery.isLoading || messagesQuery.isLoading) return <Spinner />;
  if (pricingQuery.error || messagesQuery.error || !fees || !messagesQuery.data) {
    return <ErrorBox message={apiError(pricingQuery.error ?? messagesQuery.error).message} />;
  }

  const validFees = RATE_FIELDS.every(({ key }) => fees[key].trim() !== '' && Number.isFinite(Number(fees[key])) && Number(fees[key]) >= 0);
  const submitFees = () => {
    if (!validFees) return;
    savePricing.mutate({
      dailyFee: Number(fees.dailyFee),
      weeklyFee: Number(fees.weeklyFee),
      fortnightlyFee: Number(fees.fortnightlyFee),
      monthlyFee: Number(fees.monthlyFee),
    });
  };

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle title="Ajustes del gimnasio." subtitle="Tarifas, plazos y mensajes que ven tus atletas." />

      <section className="card mt-6 p-5">
        <h2 className="display text-[26px]">Tarifas de suscripción</h2>
        <p className="mt-1 text-sm text-muted">Las nuevas tarifas se aplican a todos los socios cuando renuevan.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {RATE_FIELDS.map(({ key, label, term }) => (
            <Field key={key} label={`${label} · ${term}`}>
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                step={1000}
                value={fees[key]}
                onChange={(e) => setFees({ ...fees, [key]: e.target.value })}
              />
              <p className="mt-1 text-xs text-subtle">{fmtMoney(Number(fees[key]) || 0)} COP</p>
            </Field>
          ))}
        </div>
        <ErrorBox message={savePricing.error ? apiError(savePricing.error).message : null} />
        {savePricing.isSuccess && <p className="mt-3 text-sm text-ok">Tarifas actualizadas.</p>}
        <Button block className="mt-4" loading={savePricing.isPending} disabled={!validFees} onClick={submitFees} icon={<Save className="size-4" />}>
          Guardar tarifas
        </Button>
      </section>

      <section className="mt-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="display text-[26px]">Mensajes motivacionales</h2>
            <p className="mt-1 text-sm text-muted">Se muestra un mensaje activo al inicio, uno por día.</p>
          </div>
          <span className="text-xs text-subtle">{messagesQuery.data.totalItems} mensajes</span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
          <Field label="Buscar mensajes">
            <Input
              type="search"
              icon={<Search className="size-4" />}
              value={messageQuery}
              onChange={(e) => {
                setMessageQuery(e.target.value);
                setMessagePage(0);
              }}
              placeholder="Buscar por texto"
            />
          </Field>
          <Field label="Estado">
            <select
              aria-label="Filtrar mensajes por estado"
              data-pwa-ignore
              value={messageStatus}
              onChange={(e) => {
                setMessageStatus(e.target.value as typeof messageStatus);
                setMessagePage(0);
              }}
              className="h-14 w-full rounded-2xl border border-line bg-surface px-4 text-[15px] text-ink outline-none focus:border-brand"
            >
              <option value="all">Todos</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
            </select>
          </Field>
        </div>

        <form
          className="card mt-4 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const text = newMessage.trim();
            if (text) addMessage.mutate(text);
          }}
        >
          <Field label="Agregar mensaje">
            <TextArea rows={2} maxLength={240} value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="Escribe una frase para motivar a tus atletas." />
          </Field>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs text-subtle">{newMessage.trim().length}/240</span>
            <Button type="submit" size="md" disabled={!newMessage.trim()} loading={addMessage.isPending} icon={<Plus className="size-4" />}>
              Agregar
            </Button>
          </div>
        </form>
        <ErrorBox message={addMessage.error ? apiError(addMessage.error).message : null} />

        <div className="mt-3 space-y-3">
          {messagesQuery.data.items.map((message) => (
            <MotivationalMessageCard
              key={message.id}
              message={message}
              text={drafts[message.id] ?? message.text}
              onTextChange={(text) => setDrafts((current) => ({ ...current, [message.id]: text }))}
              onSave={(active) => saveMessage.mutate({ id: message.id, text: (drafts[message.id] ?? message.text).trim(), active })}
              onDelete={() => {
                if (window.confirm('¿Eliminar este mensaje motivacional?')) deleteMessage.mutate(message.id);
              }}
              saving={saveMessage.isPending}
              deleting={deleteMessage.isPending}
            />
          ))}
          {messagesQuery.data.items.length === 0 && (
            <div className="card px-4 py-8 text-center text-sm text-muted">
              No hay mensajes que coincidan con este filtro.
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-subtle">
            Página {messagesQuery.data.totalPages === 0 ? 0 : messagePage + 1} de {messagesQuery.data.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={messagePage === 0 || messagesQuery.isPlaceholderData}
              onClick={() => setMessagePage((page) => Math.max(0, page - 1))}
              icon={<ChevronLeft className="size-4" />}
            >
              Anterior
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={!messagesQuery.data.hasNext || messagesQuery.isPlaceholderData}
              onClick={() => setMessagePage((page) => page + 1)}
              icon={<ChevronRight className="size-4" />}
            >
              Siguiente
            </Button>
          </div>
        </div>
        <ErrorBox message={saveMessage.error ? apiError(saveMessage.error).message : deleteMessage.error ? apiError(deleteMessage.error).message : null} />
      </section>
    </div>
  );
}

function MotivationalMessageCard({
  message,
  text,
  onTextChange,
  onSave,
  onDelete,
  saving,
  deleting,
}: {
  message: MotivationalMessage;
  text: string;
  onTextChange: (text: string) => void;
  onSave: (active: boolean) => void;
  onDelete: () => void;
  saving: boolean;
  deleting: boolean;
}) {
  const [active, setActive] = useState(message.active);
  useEffect(() => setActive(message.active), [message.active]);

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm font-medium">
          <Toggle checked={active} onChange={setActive} />
          {active ? 'Visible' : 'Oculto'}
        </label>
        <Button type="button" variant="danger" size="sm" loading={deleting} onClick={onDelete} aria-label="Eliminar mensaje">
          <Trash2 className="size-4" />
        </Button>
      </div>
      <TextArea className="mt-3" rows={2} maxLength={240} value={text} onChange={(e) => onTextChange(e.target.value)} />
      <Button block variant="secondary" size="md" className="mt-3" loading={saving} disabled={!text.trim()} onClick={() => onSave(active)}>
        Guardar mensaje
      </Button>
    </div>
  );
}
