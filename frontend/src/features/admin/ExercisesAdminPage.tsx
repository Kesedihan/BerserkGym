import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Dumbbell, Plus, Search, Trash2 } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { useEquipment, useExerciseFilters, useExercises } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Badge, Button, EmptyState, ErrorBox, Field, Input, PageTitle, Select, Sheet, Spinner, TextArea } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { MECHANIC_LABEL, MUSCLE_LABEL } from '@/lib/labels';
import type { Exercise, Mechanic, MuscleGroup } from '@/types/api';
import { AdminMenu } from './AdminMenu';

type LiftKey = NonNullable<Exercise['liftKey']>;

const LIFT_LABEL: Record<LiftKey, string> = { BENCH: 'Press banca', SQUAT: 'Sentadilla', DEADLIFT: 'Peso muerto' };

/** Catálogo de ejercicios (RF-07): alta, edición y retirada. Los atletas lo ven en «Ejercicios» y al crear rutinas. */
export default function ExercisesAdminPage() {
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | ''>('');
  const deferredQ = useDeferredValue(q);
  const { data, isLoading, error } = useExercises({ q: deferredQ, muscle: muscle || undefined });
  const [editing, setEditing] = useState<{ ex: Exercise | null } | null>(null);

  return (
    <div>
      <AdminHeader action={<AdminMenu />} back={{ label: 'Equipos', to: '/admin/equipment' }} />
      <PageTitle title="Catálogo de ejercicios." subtitle="Lo que los atletas pueden añadir a sus rutinas." />

      <Input className="mt-6" icon={<Search className="size-5" />} placeholder="Buscar ejercicio o máquina" value={q} onChange={(e) => setQ(e.target.value)} />
      <Select
        className="mt-3"
        value={muscle}
        onChange={(v) => setMuscle(v as MuscleGroup | '')}
        active={!!muscle}
        options={[{ value: '', label: 'Todos los músculos' }, ...(Object.keys(MUSCLE_LABEL) as MuscleGroup[]).map((m) => ({ value: m, label: MUSCLE_LABEL[m] }))]}
      />

      <div className="mb-3 mt-8 flex items-end justify-between">
        <h2 className="display text-[26px]">Ejercicios{data ? ` · ${data.length}` : ''}</h2>
        <button onClick={() => setEditing({ ex: null })} className="flex items-center gap-1 pb-1 text-xs text-[#ff6f61]">
          <Plus className="size-3.5" /> Nuevo ejercicio
        </button>
      </div>

      {isLoading ? (
        <Spinner />
      ) : error ? (
        <ErrorBox message={apiError(error).message} />
      ) : !data?.length ? (
        <EmptyState icon={<Dumbbell className="size-6" />} title="Sin resultados" text="Prueba con otra búsqueda o crea un ejercicio nuevo." />
      ) : (
        <div className="space-y-2">
          {data.map((e) => (
            <button key={e.id} onClick={() => setEditing({ ex: e })} className="card flex w-full items-center gap-3 p-3 text-left">
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{e.name}</div>
                <div className="truncate text-xs text-muted">
                  {MUSCLE_LABEL[e.muscleGroup]} · {MECHANIC_LABEL[e.mechanic]} · {e.equipmentType}
                  {e.equipmentCode ? ` · ${e.equipmentCode}` : ''}
                </div>
              </div>
              {!e.available && <Badge tone="warn">No disponible</Badge>}
              <ChevronRight className="size-5 shrink-0 text-subtle" />
            </button>
          ))}
        </div>
      )}

      {editing && <ExerciseSheet key={editing.ex?.id ?? 'new'} ex={editing.ex} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ExerciseSheet({ ex, onClose }: { ex: Exercise | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: equipment } = useEquipment();
  const { data: filters } = useExerciseFilters();
  const { data: all } = useExercises();
  const [form, setForm] = useState({
    name: ex?.name ?? '',
    muscleGroup: (ex?.muscleGroup ?? 'CHEST') as MuscleGroup,
    mechanic: (ex?.mechanic ?? 'COMPOUND') as Mechanic,
    equipmentType: ex?.equipmentType ?? '',
    equipmentId: ex?.equipmentId ? String(ex.equipmentId) : '',
    alternativeId: ex?.alternativeId ? String(ex.alternativeId) : '',
    liftKey: (ex?.liftKey ?? '') as LiftKey | '',
    description: ex?.description ?? '',
    imageUrl: ex?.imageUrl ?? '',
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const done = () => {
    qc.invalidateQueries({ queryKey: ['exercises'] });
    qc.invalidateQueries({ queryKey: ['exercise-filters'] });
    qc.invalidateQueries({ queryKey: ['admin', 'equipment'] });
    onClose();
  };
  const save = useMutation({
    mutationFn: () => {
      const body = {
        name: form.name.trim(),
        muscleGroup: form.muscleGroup,
        mechanic: form.mechanic,
        equipmentType: form.equipmentType.trim(),
        equipmentId: form.equipmentId ? Number(form.equipmentId) : null,
        alternativeId: form.alternativeId ? Number(form.alternativeId) : null,
        liftKey: form.liftKey || null,
        description: form.description.trim() || null,
        imageUrl: form.imageUrl.trim() || null,
      };
      return ex ? api.put(`/admin/exercises/${ex.id}`, body) : api.post('/admin/exercises', body);
    },
    onSuccess: done,
  });
  const remove = useMutation({ mutationFn: () => api.delete(`/admin/exercises/${ex!.id}`), onSuccess: done });

  const valid = form.name.trim() && form.equipmentType.trim();

  return (
    <Sheet open onClose={onClose} title={ex ? 'Editar ejercicio' : 'Nuevo ejercicio'} eyebrow="Catálogo">
      <div className="space-y-4">
        <Field label="Nombre">
          <Input value={form.name} maxLength={100} onChange={(e) => set('name', e.target.value)} placeholder="Press inclinado con mancuernas" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Músculo">
            <Select
              value={form.muscleGroup}
              onChange={(v) => set('muscleGroup', v as MuscleGroup)}
              options={(Object.keys(MUSCLE_LABEL) as MuscleGroup[]).map((m) => ({ value: m, label: MUSCLE_LABEL[m] }))}
            />
          </Field>
          <Field label="Mecánica">
            <Select
              value={form.mechanic}
              onChange={(v) => set('mechanic', v as Mechanic)}
              options={(Object.keys(MECHANIC_LABEL) as Mechanic[]).map((m) => ({ value: m, label: MECHANIC_LABEL[m] }))}
            />
          </Field>
        </div>
        <Field label="Tipo de equipo" hint="Mancuerna, Barra, Polea, Peso corporal...">
          <Input value={form.equipmentType} maxLength={60} list="equipment-types" onChange={(e) => set('equipmentType', e.target.value)} placeholder="Mancuerna" />
          <datalist id="equipment-types">
            {filters?.equipmentTypes.map((t) => <option key={t} value={t} />)}
          </datalist>
        </Field>
        <Field label="Máquina de la sala (opcional)" hint="Si la máquina entra en mantenimiento, el ejercicio se marca como no disponible.">
          <Select
            value={form.equipmentId}
            onChange={(v) => set('equipmentId', v)}
            options={[{ value: '', label: 'Ninguna' }, ...(equipment?.items ?? []).map((e) => ({ value: String(e.id), label: `${e.code} · ${e.name}` }))]}
          />
        </Field>
        <Field label="Alternativa (opcional)" hint="Se sugiere cuando este ejercicio no está disponible.">
          <Select
            value={form.alternativeId}
            onChange={(v) => set('alternativeId', v)}
            options={[{ value: '', label: 'Ninguna' }, ...(all ?? []).filter((a) => a.id !== ex?.id).map((a) => ({ value: String(a.id), label: a.name }))]}
          />
        </Field>
        <Field label="Levantamiento principal (opcional)" hint="Cuenta para los rankings de fuerza.">
          <Select
            value={form.liftKey}
            onChange={(v) => set('liftKey', v as LiftKey | '')}
            options={[{ value: '', label: 'Ninguno' }, ...(Object.keys(LIFT_LABEL) as LiftKey[]).map((k) => ({ value: k, label: LIFT_LABEL[k] }))]}
          />
        </Field>
        <Field label="Descripción (opcional)">
          <TextArea rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <Field label="URL de imagen (opcional)">
          <Input value={form.imageUrl} maxLength={500} onChange={(e) => set('imageUrl', e.target.value)} placeholder="https://..." />
        </Field>

        <ErrorBox message={save.error ? apiError(save.error).message : remove.error ? apiError(remove.error).message : null} />
        <Button block loading={save.isPending} disabled={!valid} onClick={() => save.mutate()}>
          {ex ? 'Guardar cambios' : 'Añadir ejercicio'}
        </Button>
        {ex && (
          <Button
            variant="danger"
            block
            loading={remove.isPending}
            onClick={() => window.confirm(`¿Retirar «${ex.name}» del catálogo? Las rutinas e historiales existentes no se pierden.`) && remove.mutate()}
            icon={<Trash2 className="size-4" />}
          >
            Retirar del catálogo
          </Button>
        )}
      </div>
    </Sheet>
  );
}
