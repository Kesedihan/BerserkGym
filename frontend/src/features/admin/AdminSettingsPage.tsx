import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus, Save, Search, Trash2, UserPlus } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useAccessConfig, useMembershipPricing, useMotivationalMessages, useStoriesEnabled } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Button, cx, ErrorBox, Field, Input, PageTitle, SkeletonBlock, TextArea, Toggle } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { fmtMoney } from '@/lib/format';
import { useAuth } from '@/lib/auth-store';
import type { AccessMode, MembershipPricing, MotivationalMessage, UserSummary, WhatsAppReminderTemplate } from '@/types/api';
import { AdminMenu } from './AdminMenu';

type FeeDraft = Record<keyof MembershipPricing, string>;
type SettingsTab = 'access' | 'pricing' | 'whatsapp' | 'staff' | 'messages';

const RATE_FIELDS: { key: keyof MembershipPricing; nameKey: keyof MembershipPricing; label: string; term: string }[] = [
  { key: 'dailyFee', nameKey: 'dailyPlanName', label: 'Día', term: '1 día' },
  { key: 'weeklyFee', nameKey: 'weeklyPlanName', label: 'Semana', term: '7 días' },
  { key: 'fortnightlyFee', nameKey: 'fortnightlyPlanName', label: 'Quincena', term: '15 días' },
  { key: 'monthlyFee', nameKey: 'monthlyPlanName', label: 'Mes', term: '1 mes calendario' },
];

const EMPTY_RECEPTION_FORM = { fullName: '', nickname: '', phone: '', email: '', password: '' };

export default function AdminSettingsPage() {
  const pricingQuery = useMembershipPricing();
  const accessConfigQuery = useAccessConfig();
  const storiesEnabledQuery = useStoriesEnabled();
  const [messagePage, setMessagePage] = useState(0);
  const [messageQuery, setMessageQuery] = useState('');
  const [debouncedMessageQuery, setDebouncedMessageQuery] = useState('');
  const [messageStatus, setMessageStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const messagesQuery = useMotivationalMessages(
    messagePage,
    debouncedMessageQuery,
    messageStatus === 'all' ? undefined : messageStatus === 'active',
  );
  const reminderTemplateQuery = useQuery({
    queryKey: ['admin', 'whatsapp-reminder-template'],
    queryFn: () => api.get<WhatsAppReminderTemplate>('/admin/whatsapp/reminder-template').then((r) => r.data),
  });
  const queryClient = useQueryClient();
  const isAdmin = useAuth((s) => s.user?.role === 'ADMIN');
  const settingsTabs = [
    { id: 'access' as const, label: 'Acceso' },
    { id: 'pricing' as const, label: 'Planes' },
    { id: 'whatsapp' as const, label: 'WhatsApp' },
    ...(isAdmin ? [{ id: 'staff' as const, label: 'Personal' }] : []),
    { id: 'messages' as const, label: 'Mensajes' },
  ];
  const [activeTab, setActiveTab] = useState<SettingsTab>('access');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [fees, setFees] = useState<FeeDraft>();
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [newMessage, setNewMessage] = useState('');
  const [receptionForm, setReceptionForm] = useState(EMPTY_RECEPTION_FORM);
  const [reminderTemplateDraft, setReminderTemplateDraft] = useState('');
  const [accessModeDraft, setAccessModeDraft] = useState<AccessMode>();

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedMessageQuery(messageQuery), 300);
    return () => window.clearTimeout(timeout);
  }, [messageQuery]);

  useEffect(() => {
    if (accessConfigQuery.data) setAccessModeDraft(accessConfigQuery.data.accessMode);
  }, [accessConfigQuery.data]);

  useEffect(() => {
    if (pricingQuery.data) {
      setFees({
        dailyFee: String(pricingQuery.data.dailyFee),
        weeklyFee: String(pricingQuery.data.weeklyFee),
        fortnightlyFee: String(pricingQuery.data.fortnightlyFee),
        monthlyFee: String(pricingQuery.data.monthlyFee),
        dailyPlanName: pricingQuery.data.dailyPlanName,
        weeklyPlanName: pricingQuery.data.weeklyPlanName,
        fortnightlyPlanName: pricingQuery.data.fortnightlyPlanName,
        monthlyPlanName: pricingQuery.data.monthlyPlanName,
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
    if (reminderTemplateQuery.data) setReminderTemplateDraft(reminderTemplateQuery.data.text);
  }, [reminderTemplateQuery.data]);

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

  const saveAccessMode = useMutation({
    mutationFn: (accessMode: AccessMode) =>
      api.put('/admin/access/config', { accessMode }).then((response) => response.data),
    onSuccess: (data) => {
      queryClient.setQueryData(['admin', 'access-config'], data);
      queryClient.invalidateQueries({ queryKey: ['admin', 'static-qr'] });
      queryClient.invalidateQueries({ queryKey: ['me', 'access-mode'] });
    },
  });

  const saveStoriesEnabled = useMutation({
    mutationFn: (enabled: boolean) => api.put<boolean>('/admin/stories-enabled', { enabled }).then((response) => response.data),
    onSuccess: (enabled) => {
      queryClient.setQueryData(['stories-enabled'], enabled);
      queryClient.invalidateQueries({ queryKey: ['stories'] });
      queryClient.invalidateQueries({ queryKey: ['story-collections'] });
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

  const saveReminderTemplate = useMutation({
    mutationFn: (text: string) => api.put<WhatsAppReminderTemplate>('/admin/whatsapp/reminder-template', { text }).then((r) => r.data),
    onSuccess: (data) => queryClient.setQueryData(['admin', 'whatsapp-reminder-template'], data),
  });

  const createReception = useMutation({
    mutationFn: (body: typeof receptionForm) => api.post<UserSummary>('/admin/staff/reception', body).then((r) => r.data),
    onSuccess: () => {
      setReceptionForm(EMPTY_RECEPTION_FORM);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });

  if (pricingQuery.isLoading || accessConfigQuery.isLoading || storiesEnabledQuery.isLoading || messagesQuery.isLoading || reminderTemplateQuery.isLoading) return <AdminSettingsLoadingSkeleton />;
  if (pricingQuery.error || accessConfigQuery.error || storiesEnabledQuery.error || messagesQuery.error || reminderTemplateQuery.error || !fees || !messagesQuery.data || !accessModeDraft) {
    return <ErrorBox message={apiError(pricingQuery.error ?? accessConfigQuery.error ?? storiesEnabledQuery.error ?? messagesQuery.error ?? reminderTemplateQuery.error).message} />;
  }

  const validFees = RATE_FIELDS.every(({ key, nameKey }) =>
    fees[key].trim() !== '' && Number.isFinite(Number(fees[key])) && Number(fees[key]) >= 0
      && fees[nameKey].trim().length > 0 && fees[nameKey].trim().length <= 80);
  const submitFees = () => {
    if (!validFees) return;
    savePricing.mutate({
      dailyFee: Number(fees.dailyFee),
      weeklyFee: Number(fees.weeklyFee),
      fortnightlyFee: Number(fees.fortnightlyFee),
      monthlyFee: Number(fees.monthlyFee),
      dailyPlanName: fees.dailyPlanName.trim(),
      weeklyPlanName: fees.weeklyPlanName.trim(),
      fortnightlyPlanName: fees.fortnightlyPlanName.trim(),
      monthlyPlanName: fees.monthlyPlanName.trim(),
    });
  };
  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % settingsTabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + settingsTabs.length) % settingsTabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = settingsTabs.length - 1;
    else return;
    event.preventDefault();
    const nextTab = settingsTabs[nextIndex];
    setActiveTab(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle title="Ajustes del gimnasio." subtitle="Tarifas, plazos y mensajes que ven tus atletas." />

      <div role="tablist" aria-label="Secciones de ajustes" className="no-scrollbar mt-6 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1">
        {settingsTabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => { tabRefs.current[index] = element; }}
            id={`settings-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls="settings-panel"
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
            className={cx(
              'min-h-11 min-w-11 shrink-0 rounded-xl px-4 text-sm font-medium transition',
              activeTab === tab.id ? 'bg-surface-3 text-ink shadow-sm' : 'text-muted hover:text-ink',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div id="settings-panel" role="tabpanel" aria-labelledby={`settings-tab-${activeTab}`} tabIndex={0}>
      {activeTab === 'access' && (
      <section className="card mt-6 p-5">
        <h2 className="display text-[26px]">Control de acceso por QR</h2>
        <p className="mt-1 text-sm text-muted">Elige un único flujo para registrar las entradas del gimnasio.</p>
        <Field label="Modo activo">
          <select
            value={accessModeDraft}
            onChange={(event) => setAccessModeDraft(event.target.value as AccessMode)}
            className="h-14 w-full rounded-2xl border border-line bg-surface px-4 text-[15px] text-ink"
          >
            <option value="STATIC_VENUE">QR fijo de sede · el atleta escanea al entrar</option>
            <option value="PERSONAL_USER">QR personal · recepción escanea al atleta</option>
          </select>
        </Field>
        <p className="mt-2 text-xs text-subtle">
          {accessModeDraft === 'STATIC_VENUE'
            ? 'El QR de sede permanece vigente hasta que personal lo regenere desde Accesos.'
            : 'Cada pase personal se renueva automáticamente y recepción lo valida con la cámara.'}
        </p>
        <ErrorBox message={saveAccessMode.error ? apiError(saveAccessMode.error).message : null} />
        {saveAccessMode.isSuccess && <p className="mt-3 text-sm text-ok">Modo de acceso actualizado.</p>}
        <Button
          block
          className="mt-4"
          loading={saveAccessMode.isPending}
          disabled={accessModeDraft === accessConfigQuery.data?.accessMode}
          onClick={() => saveAccessMode.mutate(accessModeDraft)}
          icon={<Save className="size-4" />}
        >
          Guardar modo de acceso
        </Button>
      </section>
      )}

      {isAdmin && activeTab === 'access' && (
        <section className="card mt-6 p-5">
          <h2 className="display text-[26px]">Historias</h2>
          <p className="mt-1 text-sm text-muted">Controla si los perfiles pueden publicar y mostrar historias y listas.</p>
          <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-line bg-surface-2 p-4">
            <div>
              <div className="text-sm font-semibold">{storiesEnabledQuery.data ? 'Historias habilitadas' : 'Historias deshabilitadas'}</div>
              <p className="mt-1 text-xs text-subtle">Al deshabilitarlas, se ocultan del perfil y se bloquea su consulta y publicación.</p>
            </div>
            <Toggle
              checked={storiesEnabledQuery.data ?? false}
              disabled={saveStoriesEnabled.isPending}
              ariaLabel="Habilitar historias"
              onChange={(enabled) => saveStoriesEnabled.mutate(enabled)}
            />
          </div>
          <ErrorBox message={saveStoriesEnabled.error ? apiError(saveStoriesEnabled.error).message : null} />
          {saveStoriesEnabled.isSuccess && <p className="mt-3 text-sm text-ok">Ajuste de historias actualizado.</p>}
        </section>
      )}

      {activeTab === 'pricing' && (
      <section className="card mt-6 p-5">
        <h2 className="display text-[26px]">Planes de suscripción</h2>
        <p className="mt-1 text-sm text-muted">El nombre y la tarifa de cada período se muestran según lo que pagó el socio. Los cambios de tarifa se aplican al renovar.</p>
        <div className="mt-4 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4">
          {RATE_FIELDS.map(({ key, nameKey, label, term }) => (
            <div key={key} className="rounded-2xl border border-line bg-surface-2 p-3 sm:p-4">
              <h3 className="mb-3 text-sm font-semibold">
                Plan {label}
                <span className="mt-0.5 block text-xs font-normal text-muted">{term}</span>
              </h3>
              <div className="space-y-3">
                <Field label="Nombre del plan">
                  <Input
                    maxLength={80}
                    value={fees[nameKey]}
                    onChange={(e) => setFees({ ...fees, [nameKey]: e.target.value })}
                  />
                </Field>
                <Field label="Tarifa (COP)">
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
              </div>
            </div>
          ))}
        </div>
        <ErrorBox message={savePricing.error ? apiError(savePricing.error).message : null} />
        {savePricing.isSuccess && <p className="mt-3 text-sm text-ok">Planes actualizados.</p>}
        <Button block className="mt-4" loading={savePricing.isPending} disabled={!validFees} onClick={submitFees} icon={<Save className="size-4" />}>
          Guardar planes
        </Button>
      </section>
      )}

      {activeTab === 'whatsapp' && (
      <section className="card mt-8 p-5">
        <h2 className="display text-[26px]">Mensaje predeterminado de WhatsApp</h2>
        <p className="mt-1 text-sm text-muted">
          Se incluye en el enlace de los avisos de vencimiento a 5 días y el día del vencimiento. Usa <code>{'{nombre}'}</code> y <code>{'{detallePlan}'}</code>.
          Admin o Recepción debe revisar el texto y pulsar Enviar en WhatsApp.
        </p>
        <TextArea
          className="mt-4"
          rows={4}
          maxLength={1000}
          value={reminderTemplateDraft}
          onChange={(e) => setReminderTemplateDraft(e.target.value)}
        />
        <p className="mt-1 text-right text-xs text-subtle">{reminderTemplateDraft.length}/1000</p>
        <ErrorBox message={saveReminderTemplate.error ? apiError(saveReminderTemplate.error).message : null} />
        {saveReminderTemplate.isSuccess && <p className="mt-3 text-sm text-ok">Mensaje predeterminado actualizado.</p>}
        <Button
          block
          className="mt-4"
          loading={saveReminderTemplate.isPending}
          disabled={!reminderTemplateDraft.trim()}
          onClick={() => saveReminderTemplate.mutate(reminderTemplateDraft.trim())}
          icon={<Save className="size-4" />}
        >
          Guardar mensaje predeterminado
        </Button>
      </section>
      )}

      {isAdmin && activeTab === 'staff' && (
        <section className="card mt-8 p-5">
          <h2 className="display text-[26px]">Crear personal</h2>
          <p className="mt-1 text-sm text-muted">Crea una cuenta de Recepción sin acceso de atleta. Ese acceso se puede asignar después desde Socios.</p>
          <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              createReception.mutate(receptionForm);
            }}
          >
            <Field label="Rol">
              <select
                aria-label="Rol del nuevo usuario"
                value="RECEPTION"
                className="h-14 w-full rounded-2xl border border-line bg-surface px-4 text-[15px] text-ink"
              >
                <option value="RECEPTION">Recepción</option>
              </select>
            </Field>
            <Field label="Nombre completo">
              <Input required maxLength={120} value={receptionForm.fullName} onChange={(e) => setReceptionForm({ ...receptionForm, fullName: e.target.value })} />
            </Field>
            <Field label="Apodo o identificador">
              <Input required minLength={3} maxLength={40} value={receptionForm.nickname} onChange={(e) => setReceptionForm({ ...receptionForm, nickname: e.target.value })} />
            </Field>
            <Field label="Teléfono colombiano">
              <Input required type="tel" maxLength={24} value={receptionForm.phone} onChange={(e) => setReceptionForm({ ...receptionForm, phone: e.target.value })} placeholder="300 123 4567" />
            </Field>
            <Field label="Correo (opcional)">
              <Input type="email" maxLength={160} value={receptionForm.email} onChange={(e) => setReceptionForm({ ...receptionForm, email: e.target.value })} />
            </Field>
            <Field label="Contraseña temporal" hint="Mínimo 8 caracteres, con al menos una letra y un número.">
              <Input required type="password" minLength={8} maxLength={72} value={receptionForm.password} onChange={(e) => setReceptionForm({ ...receptionForm, password: e.target.value })} />
            </Field>
            <ErrorBox message={createReception.error ? apiError(createReception.error).message : null} />
            {createReception.isSuccess && <p className="text-sm text-ok">Usuario de Recepción creado. Ya aparece en Socios · Personal.</p>}
            <Button type="submit" block loading={createReception.isPending} disabled={!receptionForm.fullName.trim() || !receptionForm.nickname.trim() || !receptionForm.phone.trim() || receptionForm.password.length < 8} icon={<UserPlus className="size-4" />}>
              Crear usuario de Recepción
            </Button>
          </form>
        </section>
      )}

      {activeTab === 'messages' && (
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
      )}
      </div>
    </div>
  );
}

function AdminSettingsLoadingSkeleton() {
  return (
    <div role="status" aria-label="Cargando ajustes del gimnasio" aria-busy="true">
      <AdminHeader action={<AdminMenu />} />
      <PageTitle title="Ajustes del gimnasio." subtitle="Tarifas, plazos y mensajes que ven tus atletas." />
      <div className="mt-6 flex gap-2 overflow-hidden rounded-2xl border border-line bg-surface p-1">
        {Array.from({ length: 4 }, (_, index) => (
          <SkeletonBlock key={index} className="h-11 min-w-20 flex-1 rounded-xl" />
        ))}
      </div>
      <section className="card mt-4 space-y-5 p-4">
        <div className="space-y-2">
          <SkeletonBlock className="h-6 w-1/3" />
          <SkeletonBlock className="h-4 w-2/3" />
        </div>
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="space-y-2">
            <SkeletonBlock className="h-4 w-1/4" />
            <SkeletonBlock className="h-12 w-full rounded-xl" />
          </div>
        ))}
        <SkeletonBlock className="h-11 w-36 rounded-xl" />
      </section>
      <section className="card mt-4 space-y-4 p-4">
        <SkeletonBlock className="h-6 w-2/5" />
        <SkeletonBlock className="h-12 w-full rounded-xl" />
        <SkeletonBlock className="h-24 w-full rounded-xl" />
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
