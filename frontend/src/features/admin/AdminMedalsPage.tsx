import { Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAdminMedals } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Button, ErrorBox, Field, Input, PageTitle, Sheet, Spinner, TextArea } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import type { MedalDefinition, MedalMetric } from '@/types/api';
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
  target: string;
}

const INITIAL_DRAFT: MedalDraft = {
  name: '',
  description: '',
  icon: 'calendar',
  metric: 'MONTHLY_WORKOUTS',
  target: '20',
};

export default function AdminMedalsPage() {
  const query = useAdminMedals();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<MedalDraft>(INITIAL_DRAFT);
  const [editing, setEditing] = useState<MedalDefinition | null>(null);
  const [editDraft, setEditDraft] = useState<MedalDraft>(INITIAL_DRAFT);
  const [metricFilter, setMetricFilter] = useState('');
  const [minGoal, setMinGoal] = useState('');
  const [maxGoal, setMaxGoal] = useState('');
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['admin', 'medals'] }),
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
    mutationFn: ({ id, values }: { id: number; values: Omit<MedalDraft, 'target'> & { target: number; active: boolean } }) =>
      api.put<MedalDefinition>(`/admin/medals/${id}`, values).then((response) => response.data),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/medals/${id}`),
    onSuccess: refresh,
  });
  const saveEdit = useMutation({
    mutationFn: () => {
      if (!editing || editing.id === null) throw new Error('Selecciona una medalla personalizada para editar.');
      return api.put<MedalDefinition>(`/admin/medals/${editing.id}`, {
        ...editDraft,
        name: editDraft.name.trim(),
        description: editDraft.description.trim(),
        target: Number(editDraft.target),
        active: editing.active,
      }).then((response) => response.data);
    },
    onSuccess: async () => {
      setEditing(null);
      await refresh();
    },
  });
  if (query.isLoading) return <Spinner />;
  if (query.error) return <ErrorBox message={apiError(query.error).message} />;
  if (!query.data) return <ErrorBox message="No se pudieron cargar las medallas." />;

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

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle title="Medallas globales." subtitle="Crea logros automáticos para todos los usuarios." />

      <form className="card mt-6 space-y-4 p-4" onSubmit={submitMedal}>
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
              value={draft.metric}
              onChange={(event) => setDraft({ ...draft, metric: event.target.value as MedalMetric })}
              className="h-14 w-full rounded-2xl border border-line bg-surface px-4 text-[15px] text-ink outline-none focus:border-brand"
            >
              {METRICS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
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
          {selectedMetric.example} El avance se calcula automáticamente.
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
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-3">
          {filteredMedals.map((medal) => (
            <div key={medal.code} className="card flex min-w-0 flex-col items-start p-3 sm:p-4">
              <div className="min-w-0 flex-1">
                <div className="font-semibold leading-tight">{medal.name}</div>
                <p className="mt-1 text-xs text-muted sm:text-sm">{medal.description}</p>
                <div className="mt-2 text-[10px] leading-tight text-subtle sm:text-xs">
                  {medal.metricLabel} · Meta: {medal.target} · Ícono: {ICONS.find((icon) => icon.value === medal.icon)?.label ?? medal.icon}
                </div>
                {!medal.editable && <div className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-gold">Medalla del sistema</div>}
              </div>
              {medal.editable && medal.id !== null && (
                <div className="mt-3 flex w-full flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditing(medal);
                      setEditDraft({
                        name: medal.name,
                        description: medal.description,
                        icon: medal.icon,
                        metric: medal.metric,
                        target: String(medal.target),
                      });
                    }}
                    icon={<Pencil className="size-3.5" />}
                  >
                    Editar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={medal.active ? 'outline' : 'secondary'}
                    loading={update.isPending}
                    onClick={() => {
                      const id = medal.id;
                      if (id !== null) {
                        update.mutate({
                          id,
                          values: {
                            name: medal.name,
                            description: medal.description,
                            icon: medal.icon,
                            metric: medal.metric,
                            target: medal.target,
                            active: !medal.active,
                          },
                        });
                      }
                    }}
                    icon={<Save className="size-3.5" />}
                  >
                    {medal.active ? 'Pausar' : 'Activar'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    loading={remove.isPending}
                    onClick={() => {
                      if (medal.id !== null && window.confirm(`¿Eliminar «${medal.name}»? Dejará de aparecer en los perfiles de todos los usuarios.`)) {
                        remove.mutate(medal.id);
                      }
                    }}
                    icon={<Trash2 className="size-3.5" />}
                  >
                    Eliminar
                  </Button>
                </div>
              )}
            </div>
          ))}
          {filteredMedals.length === 0 && <div className="card col-span-full p-4 text-sm text-muted">No hay medallas que coincidan con esos filtros.</div>}
        </div>
        <ErrorBox message={update.error ? apiError(update.error).message : null} />
        <ErrorBox message={remove.error ? apiError(remove.error).message : null} />
      </section>
      <Sheet open={!!editing} onClose={() => setEditing(null)} title="Editar medalla" eyebrow="Medallas globales">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!editDraft.name.trim() || !editDraft.description.trim() || !Number.isFinite(Number(editDraft.target)) || !(Number(editDraft.target) >= 1)) return;
            saveEdit.mutate();
          }}
        >
          <Field label="Nombre">
            <Input maxLength={60} value={editDraft.name} onChange={(event) => setEditDraft({ ...editDraft, name: event.target.value })} />
          </Field>
          <Field label="Descripción del logro">
            <TextArea rows={2} maxLength={300} value={editDraft.description} onChange={(event) => setEditDraft({ ...editDraft, description: event.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Métrica">
              <select
                data-pwa-ignore
                value={editDraft.metric}
                onChange={(event) => setEditDraft({ ...editDraft, metric: event.target.value as MedalMetric })}
                className="h-14 w-full rounded-2xl border border-line bg-surface px-4 text-[15px] text-ink outline-none focus:border-brand"
              >
                {METRICS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </Field>
            <Field label="Meta">
              <Input type="number" min={1} step={editDraft.metric === 'VOLUME_KG' ? 100 : 1} value={editDraft.target} onChange={(event) => setEditDraft({ ...editDraft, target: event.target.value })} />
            </Field>
          </div>
          <Field label="Ícono">
            <select
              data-pwa-ignore
              value={editDraft.icon}
              onChange={(event) => setEditDraft({ ...editDraft, icon: event.target.value })}
              className="h-14 w-full rounded-2xl border border-line bg-surface px-4 text-[15px] text-ink outline-none focus:border-brand"
            >
              {ICONS.map((icon) => <option key={icon.value} value={icon.value}>{icon.label}</option>)}
            </select>
          </Field>
          <ErrorBox message={saveEdit.error ? apiError(saveEdit.error).message : null} />
          <Button type="submit" block loading={saveEdit.isPending} disabled={!editDraft.name.trim() || !editDraft.description.trim() || !Number.isFinite(Number(editDraft.target)) || !(Number(editDraft.target) >= 1)}>
            Guardar medalla
          </Button>
        </form>
      </Sheet>
    </div>
  );
}
