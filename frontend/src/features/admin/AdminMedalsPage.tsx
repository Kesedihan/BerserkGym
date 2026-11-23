import { Plus, Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAdminMedals } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Button, ErrorBox, Field, Input, PageTitle, Spinner, TextArea } from '@/components/ui';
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
];

const ICONS = ['dumbbell', 'flame', 'shield', 'calendar', 'crown', 'weight', 'mountain', 'star', 'scale', 'users', 'swords'];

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
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['admin', 'medals'] }),
    queryClient.invalidateQueries({ queryKey: ['ranks'] }),
  ]);
  const create = useMutation({
    mutationFn: (body: Omit<MedalDefinition, 'id' | 'metricLabel'>) =>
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
        target: medal.target,
        active: !medal.active,
      }).then((response) => response.data),
    onSuccess: refresh,
  });

  if (query.isLoading) return <Spinner />;
  if (query.error || !query.data) return <ErrorBox message={apiError(query.error).message} />;

  const metric = METRICS.find((item) => item.value === draft.metric)!;
  const target = Number(draft.target);
  const valid = draft.name.trim().length > 0 && draft.description.trim().length > 0
    && Number.isFinite(target) && target >= 1;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    create.mutate({ ...draft, name: draft.name.trim(), description: draft.description.trim(), target, active: true });
  };

  return (
    <div>
      <AdminHeader action={<AdminMenu />} />
      <PageTitle title="Medallas globales." subtitle="Crea logros automáticos para todos los usuarios." />

      <form className="card mt-6 space-y-4 p-4" onSubmit={submit}>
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
            {ICONS.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
          </select>
        </Field>
        <p className="text-xs text-subtle">{metric.example} El avance se calcula automáticamente y se muestra a cada usuario.</p>
        <ErrorBox message={create.error ? apiError(create.error).message : null} />
        {create.isSuccess && <p className="text-sm text-ok">Medalla creada y disponible para todos.</p>}
        <Button type="submit" block disabled={!valid} loading={create.isPending} icon={<Plus className="size-4" />}>
          Crear medalla
        </Button>
      </form>

      <section className="mt-8">
        <h2 className="display text-[26px]">Medallas creadas</h2>
        <div className="mt-3 space-y-3">
          {query.data.map((medal) => (
            <div key={medal.id} className="card flex items-start gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{medal.name}</div>
                <p className="mt-1 text-sm text-muted">{medal.description}</p>
                <div className="mt-1 text-xs text-subtle">{medal.metricLabel} · Meta: {medal.target}</div>
              </div>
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
            </div>
          ))}
          {query.data.length === 0 && <div className="card p-4 text-sm text-muted">Todavía no hay medallas personalizadas.</div>}
        </div>
        <ErrorBox message={update.error ? apiError(update.error).message : null} />
      </section>
    </div>
  );
}
