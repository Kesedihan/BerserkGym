import { Plus, Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAdminMedalMetrics, useAdminMedals } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Button, ErrorBox, Field, Input, PageTitle, Spinner, TextArea } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import type { MedalDefinition, MedalMetric, MedalMetricDefinition } from '@/types/api';
import { AdminMenu } from './AdminMenu';

const METRICS: { value: MedalMetric; label: string; example: string }[] = [
  { value: 'WORKOUTS', label: 'Entrenos acumulados', example: 'Completa 20 entrenos en total.' },
  { value: 'MONTHLY_WORKOUTS', label: 'Entrenos del mes', example: 'Completa 20 entrenos durante este mes.' },
  { value: 'STREAK', label: 'Mejor racha', example: 'Alcanza una racha de 14 días.' },
  { value: 'VOLUME_KG', label: 'Volumen histórico (kg)', example: 'Levanta 10.000 kg acumulados.' },
  { value: 'CHALLENGES', label: 'Retos completados', example: 'Completa 5 retos.' },
  { value: 'FRIENDS', label: 'Amigos', example: 'Agrega 5 amigos.' },
  { value: 'MUSCLE_LEVEL', label: 'Nivel muscular', example: 'Alcanza el nivel 4 en un músculo.' },
  { value: 'BALANCED_MUSCLES', label: 'Músculos equilibrados', example: 'Sube todos los grupos musculares al nivel 2.' },
];

const ICONS = [
  { value: 'dumbbell', label: 'Mancuernas' },
  { value: 'flame', label: 'Llama' },
  { value: 'shield', label: 'Escudo' },
  { value: 'calendar', label: 'Calendario' },
  { value: 'crown', label: 'Corona' },
  { value: 'weight', label: 'Peso' },
  { value: 'mountain', label: 'Montaña' },
  { value: 'star', label: 'Estrella' },
  { value: 'scale', label: 'Balanza' },
  { value: 'users', label: 'Personas' },
  { value: 'swords', label: 'Espadas' },
];

interface MedalDraft {
  name: string;
  description: string;
  icon: string;
  metric: MedalMetric;
  metricDefinitionId: number | null;
  target: string;
}

const INITIAL_DRAFT: MedalDraft = {
  name: '',
  description: '',
  icon: 'calendar',
  metric: 'MONTHLY_WORKOUTS',
  metricDefinitionId: null,
  target: '20',
};

interface MetricDraft {
  name: string;
  description: string;
  sourceMetric: MedalMetric;
}

const INITIAL_METRIC_DRAFT: MetricDraft = {
  name: '',
  description: '',
  sourceMetric: 'WORKOUTS',
};

export default function AdminMedalsPage() {
  const query = useAdminMedals();
  const metricQuery = useAdminMedalMetrics();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<MedalDraft>(INITIAL_DRAFT);
  const [metricDraft, setMetricDraft] = useState<MetricDraft>(INITIAL_METRIC_DRAFT);
  const [metricFilter, setMetricFilter] = useState('');
  const [minGoal, setMinGoal] = useState('');
  const [maxGoal, setMaxGoal] = useState('');
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['admin', 'medals'] }),
    queryClient.invalidateQueries({ queryKey: ['admin', 'medal-metrics'] }),
    queryClient.invalidateQueries({ queryKey: ['ranks'] }),
  ]);
  const create = useMutation({
    mutationFn: (body: Omit<MedalDefinition, 'id' | 'code' | 'metricLabel' | 'editable'>) =>
      api.post<MedalDefinition>('/admin/medals', body).then((response) => response.data),
    onSuccess: () => {
      setDraft(INITIAL_DRAFT);
      return refresh();
    },
  });
  const update = useMutation({
    mutationFn: (medal: MedalDefinition) =>
      api.put<MedalDefinition>(`/admin/medals/${medal.id}`, {
        name: medal.name,
        description: medal.description,
        icon: medal.icon,
        metric: medal.metric,
        metricDefinitionId: medal.metricDefinitionId,
        target: medal.target,
        active: !medal.active,
      }).then((response) => response.data),
    onSuccess: refresh,
  });
  const createMetric = useMutation({
    mutationFn: (body: MetricDraft) =>
      api.post<MedalMetricDefinition>('/admin/medal-metrics', body).then((response) => response.data),
    onSuccess: () => {
      setMetricDraft(INITIAL_METRIC_DRAFT);
      return refresh();
    },
  });
  if (query.isLoading || metricQuery.isLoading) return <Spinner />;
  if (query.error || metricQuery.error || !query.data || !metricQuery.data) {
    return <ErrorBox message={apiError(query.error ?? metricQuery.error).message} />;
  }

  const selectedMetric = METRICS.find((item) => item.value === draft.metric)!;
  const target = Number(draft.target);
  const valid = draft.name.trim().length > 0 && draft.description.trim().length > 0
    && Number.isFinite(target) && target >= 1;
  const min = minGoal === '' ? 0 : Number(minGoal);
  const max = maxGoal === '' ? Number.POSITIVE_INFINITY : Number(maxGoal);
  const filteredMedals = query.data.filter((medal) =>
    (!metricFilter || medal.metricLabel === metricFilter)
    && medal.target >= min
    && medal.target <= max);
  const metricLabels = [...new Set(query.data.map((medal) => medal.metricLabel))].sort();
  const metricChoice = draft.metricDefinitionId == null
    ? `source:${draft.metric}`
    : `custom:${draft.metricDefinitionId}`;

  const submitMedal = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    create.mutate({
      ...draft,
      name: draft.name.trim(),
      description: draft.description.trim(),
      target,
      active: true,
    });
  };
  const submitMetric = (event: FormEvent) => {
    event.preventDefault();
    if (!metricDraft.name.trim() || !metricDraft.description.trim()) return;
    createMetric.mutate({
      ...metricDraft,
      name: metricDraft.name.trim(),
      description: metricDraft.description.trim(),
    });
  };

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle title="Medallas globales." subtitle="Crea logros automáticos para todos los usuarios." />

      <form className="card mt-6 space-y-4 p-4" onSubmit={submitMetric}>
        <h2 className="display text-[26px]">Nueva métrica automática</h2>
        <p className="text-sm text-muted">Elige una fuente de actividad que BerserkGym ya registra; no requiere progreso manual.</p>
        <Field label="Nombre de la métrica">
          <Input maxLength={60} value={metricDraft.name} onChange={(event) => setMetricDraft({ ...metricDraft, name: event.target.value })} placeholder="Asistencia del mes" />
        </Field>
        <Field label="Descripción">
          <TextArea rows={2} maxLength={300} value={metricDraft.description} onChange={(event) => setMetricDraft({ ...metricDraft, description: event.target.value })} placeholder="Cuenta los entrenamientos completados durante el mes." />
        </Field>
        <Field label="Fuente automática">
          <select
            data-pwa-ignore
            value={metricDraft.sourceMetric}
            onChange={(event) => setMetricDraft({ ...metricDraft, sourceMetric: event.target.value as MedalMetric })}
            className="h-14 w-full rounded-2xl border border-line bg-surface px-4 text-[15px] text-ink outline-none focus:border-brand"
          >
            {METRICS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </Field>
        <ErrorBox message={createMetric.error ? apiError(createMetric.error).message : null} />
        {createMetric.isSuccess && <p className="text-sm text-ok">Métrica creada y disponible para las medallas.</p>}
        <Button type="submit" block disabled={!metricDraft.name.trim() || !metricDraft.description.trim()} loading={createMetric.isPending} icon={<Plus className="size-4" />}>
          Crear métrica
        </Button>
      </form>

      <section className="mt-6">
        <h2 className="display text-[26px]">Métricas automáticas</h2>
        <div className="mt-3 space-y-2">
          {metricQuery.data.map((metric) => (
            <div key={metric.id} className="card flex items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{metric.name}</div>
                <p className="mt-1 text-sm text-muted">{metric.description}</p>
                <div className="mt-1 text-xs text-subtle">Fuente: {metric.sourceLabel}</div>
              </div>
              <span className="shrink-0 rounded-lg bg-ok-soft px-2.5 py-1 text-[10px] font-semibold uppercase text-ok">
                {metric.active ? 'Activa' : 'Pausada'}
              </span>
            </div>
          ))}
          {metricQuery.data.length === 0 && <div className="card p-4 text-sm text-muted">Aún no has creado métricas personalizadas.</div>}
        </div>
      </section>

      <form className="card mt-8 space-y-4 p-4" onSubmit={submitMedal}>
        <h2 className="display text-[26px]">Nueva medalla</h2>
        <Field label="Nombre">
          <Input maxLength={60} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Constancia" />
        </Field>
        <Field label="Descripción del logro">
          <TextArea rows={2} maxLength={300} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="Entrenar 20 veces durante el mes." />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Métrica">
            <select
              data-pwa-ignore
              value={metricChoice}
              onChange={(event) => {
                const value = event.target.value;
                if (value.startsWith('custom:')) {
                  const id = Number(value.slice('custom:'.length));
                  const metric = metricQuery.data.find((item) => item.id === id);
                  if (metric) setDraft({ ...draft, metric: metric.sourceMetric, metricDefinitionId: metric.id });
                } else {
                  setDraft({ ...draft, metric: value.slice('source:'.length) as MedalMetric, metricDefinitionId: null });
                }
              }}
              className="h-14 w-full rounded-2xl border border-line bg-surface px-4 text-[15px] text-ink outline-none focus:border-brand"
            >
              <optgroup label="Fuentes del sistema">
                {METRICS.map((item) => <option key={item.value} value={`source:${item.value}`}>{item.label}</option>)}
              </optgroup>
              {metricQuery.data.some((item) => item.active) && (
                <optgroup label="Métricas creadas">
                  {metricQuery.data.filter((item) => item.active).map((item) => (
                    <option key={item.id} value={`custom:${item.id}`}>{item.name} · {item.sourceLabel}</option>
                  ))}
                </optgroup>
              )}
            </select>
          </Field>
          <Field label="Meta">
            <Input type="number" min={1} step={draft.metric === 'VOLUME_KG' ? 100 : 1} value={draft.target} onChange={(event) => setDraft({ ...draft, target: event.target.value })} />
          </Field>
        </div>
        <Field label="Ícono">
          <select
            data-pwa-ignore
            value={draft.icon}
            onChange={(event) => setDraft({ ...draft, icon: event.target.value })}
            className="h-14 w-full rounded-2xl border border-line bg-surface px-4 text-[15px] text-ink outline-none focus:border-brand"
          >
            {ICONS.map((icon) => <option key={icon.value} value={icon.value}>{icon.label}</option>)}
          </select>
        </Field>
        <p className="text-xs text-subtle">
          {draft.metricDefinitionId == null ? selectedMetric.example : metricQuery.data.find((item) => item.id === draft.metricDefinitionId)?.description}
          {' '}El avance se calcula automáticamente.
        </p>
        <ErrorBox message={create.error ? apiError(create.error).message : null} />
        {create.isSuccess && <p className="text-sm text-ok">Medalla creada y disponible para todos.</p>}
        <Button type="submit" block disabled={!valid} loading={create.isPending} icon={<Plus className="size-4" />}>
          Crear medalla
        </Button>
      </form>

      <section className="mt-8">
        <h2 className="display text-[26px]">Todas las medallas</h2>
        <div className="card mt-3 grid grid-cols-2 gap-3 p-4">
          <Field label="Filtrar por métrica">
            <select data-pwa-ignore value={metricFilter} onChange={(event) => setMetricFilter(event.target.value)} className="h-12 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink">
              <option value="">Todas</option>
              {metricLabels.map((label) => <option key={label} value={label}>{label}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Meta desde">
              <Input type="number" min={0} value={minGoal} onChange={(event) => setMinGoal(event.target.value)} placeholder="Mínima" />
            </Field>
            <Field label="Hasta">
              <Input type="number" min={0} value={maxGoal} onChange={(event) => setMaxGoal(event.target.value)} placeholder="Máxima" />
            </Field>
          </div>
        </div>
        <div className="mt-3 space-y-3">
          {filteredMedals.map((medal) => (
            <div key={medal.code} className="card flex items-start gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{medal.name}</div>
                <p className="mt-1 text-sm text-muted">{medal.description}</p>
                <div className="mt-1 text-xs text-subtle">
                  {medal.metricLabel} · Meta: {medal.target} · Ícono: {ICONS.find((icon) => icon.value === medal.icon)?.label ?? medal.icon}
                </div>
                {!medal.editable && <div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-gold">Medalla del sistema</div>}
              </div>
              {medal.editable && (
                <Button
                  type="button"
                  size="sm"
                  variant={medal.active ? 'secondary' : 'outline'}
                  loading={update.isPending}
                  onClick={() => update.mutate(medal)}
                  icon={<Save className="size-3.5" />}
                >
                  {medal.active ? 'Pausar' : 'Activar'}
                </Button>
              )}
            </div>
          ))}
          {filteredMedals.length === 0 && <div className="card p-4 text-sm text-muted">No hay medallas que coincidan con esos filtros.</div>}
        </div>
        <ErrorBox message={update.error ? apiError(update.error).message : null} />
      </section>
    </div>
  );
}
