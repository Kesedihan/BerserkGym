import { ArrowDown, ArrowUp, Dumbbell, GripVertical, Plus, Trash2 } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { Button, Field, Input, Select } from '@/components/ui';
import { LEVEL_LABEL } from '@/lib/labels';
import { adjustWeightKg, normalizeWeightKg } from '@/lib/weight-input';
import type { Exercise, Level, RoutineDetail, RoutineExerciseInput, SetType } from '@/types/api';
import { WeightInput } from '@/components/WeightInput';
import { ExercisePicker } from './ExercisePicker';
import { ExerciseThumb } from './ExerciseRow';
import { SET_TYPE_OPTIONS, shortSetType } from './set-types';

export interface RoutineFormItem extends Omit<RoutineExerciseInput, 'sets' | 'reps'> {
  key: string;
  exercise: Exercise;
  reps: number | '';
  setTypes: SetType[];
}

export interface RoutineFormState {
  name: string;
  description: string;
  objective: string;
  category: string;
  level: Level;
  durationMin: number | '';
  items: RoutineFormItem[];
}

export const emptyRoutine = (): RoutineFormState => ({ name: '', description: '', objective: '', category: '', level: 'INTERMEDIATE', durationMin: '', items: [] });

export function fromDetail(d: RoutineDetail): RoutineFormState {
  return {
    name: d.routine.name,
    description: d.routine.description ?? '',
    objective: d.routine.objective ?? '',
    category: d.routine.category ?? '',
    level: d.routine.level,
    durationMin: d.routine.durationMin ?? '',
    items: d.exercises.map((e) => ({
      key: `${e.id}`,
      exercise: e.exercise,
      exerciseId: e.exercise.id,
      reps: e.reps,
      setTypes: Array.from({ length: e.sets }, (_, index) => e.setTypes?.[index] ?? 'NORMAL'),
      weightKg: e.weightKg,
      restSec: e.restSec,
      note: e.note,
    })),
  };
}

export const toPayload = (s: RoutineFormState) => ({
  name: s.name.trim(),
  description: s.description || null,
  objective: s.objective || null,
  category: s.category || null,
  level: s.level,
  durationMin: s.durationMin === '' ? null : Number(s.durationMin),
  exercises: s.items.map(({ exerciseId, setTypes, reps, weightKg, restSec, note }) => ({
    exerciseId,
    sets: setTypes.length,
    setTypes,
    reps: Math.max(1, Number(reps) || 1),
    weightKg: weightKg === null ? null : normalizeWeightKg(weightKg),
    restSec,
    note,
  })),
});

function NumBox({
  label,
  value,
  onChange,
  step = 1,
  min,
  max,
  requiredOnBlur = false,
}: {
  label: string;
  value: number | null | '';
  onChange: (v: number | null | '') => void;
  step?: number;
  min: number;
  max: number;
  requiredOnBlur?: boolean;
}) {
  const inputId = useId();
  const adjust = (delta: number) => {
    const current = typeof value === 'number' ? value : min;
    onChange(step === 0.5
      ? adjustWeightKg(typeof value === 'number' ? value : null, delta)
      : Math.round(Math.min(max, Math.max(min, current + delta)) * 10) / 10);
  };
  return (
    <div>
      <label htmlFor={inputId} className="mb-1 block text-[11px] text-subtle">{label}</label>
      <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-1">
        <button type="button" className="grid h-11 place-items-center rounded-lg bg-surface-2 text-lg" aria-label={`Restar ${step} a ${label.toLowerCase()}`} onClick={() => adjust(-step)}>−</button>
        {step === 0.5 ? (
          <WeightInput
            id={inputId}
            value={typeof value === 'number' ? value : null}
            onChange={(next) => onChange(next ?? (requiredOnBlur ? min : null))}
            ariaLabel={label}
            className="h-11 w-full min-w-0 rounded-lg border border-line bg-surface-2 text-center text-sm font-semibold outline-none focus:border-brand"
          />
        ) : (
          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            step={step}
            min={min}
            max={max}
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
            onBlur={(e) => {
              if (e.target.value === '') {
                if (requiredOnBlur) onChange(min);
                else onChange(null);
                return;
              }
              const parsed = Number(e.target.value);
              onChange(Math.round(Math.min(max, Math.max(min, parsed)) * 10) / 10);
            }}
            className="h-11 w-full min-w-0 rounded-lg border border-line bg-surface-2 text-center text-sm font-semibold outline-none focus:border-brand"
          />
        )}
        <button type="button" className="grid h-11 place-items-center rounded-lg bg-surface-2 text-lg" aria-label={`Sumar ${step} a ${label.toLowerCase()}`} onClick={() => adjust(step)}>+</button>
      </div>
    </div>
  );
}

/** Formulario de rutina compartido por atleta (Mis Rutinas) y administración (plantillas y asignaciones). */
export function RoutineForm({ state, onChange, extra }: { state: RoutineFormState; onChange: (s: RoutineFormState) => void; extra?: ReactNode }) {
  const [picker, setPicker] = useState(false);
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const set = <K extends keyof RoutineFormState>(k: K, v: RoutineFormState[K]) => onChange({ ...state, [k]: v });
  const updateItem = (key: string, patch: Partial<RoutineFormItem>) =>
    set('items', state.items.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  const reorder = (sourceKey: string, targetKey: string) => {
    const sourceIndex = state.items.findIndex((item) => item.key === sourceKey);
    const targetIndex = state.items.findIndex((item) => item.key === targetKey);
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;
    const items = [...state.items];
    const [item] = items.splice(sourceIndex, 1);
    items.splice(targetIndex, 0, item);
    set('items', items);
  };
  const move = (idx: number, dir: -1 | 1) => {
    const target = state.items[idx + dir];
    if (target) reorder(state.items[idx].key, target.key);
  };

  return (
    <div className="space-y-5">
      {extra}
      <Field label="Nombre de la rutina">
        <Input value={state.name} onChange={(e) => set('name', e.target.value)} placeholder="Torso · Fuerza A" maxLength={100} />
      </Field>
      <Field label="Descripción">
        <Input value={state.description} onChange={(e) => set('description', e.target.value)} placeholder="Pecho, espalda y hombros" maxLength={300} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Categoría">
          <Input value={state.category} onChange={(e) => set('category', e.target.value)} placeholder="Torso" maxLength={60} />
        </Field>
        <Field label="Duración (min)" hint="Vacío = estimada">
          <Input type="number" value={state.durationMin} onChange={(e) => set('durationMin', e.target.value === '' ? '' : Number(e.target.value))} placeholder="45" />
        </Field>
      </div>
      <Field label="Nivel">
        <Select className="h-14 w-full rounded-2xl text-[15px]" value={state.level} onChange={(v) => set('level', v as Level)} options={Object.entries(LEVEL_LABEL).map(([value, label]) => ({ value, label }))} />
      </Field>

      <div className="flex items-end justify-between pt-2">
        <h2 className="display text-[26px]">Ejercicios</h2>
        <span className="pb-1 text-xs text-[#ff6f61]">{state.items.length} añadidos</span>
      </div>
      <p className="-mt-3 text-xs text-subtle">Peso total en barra y polea; peso por mancuerna en ejercicios de peso libre.</p>
      <p className="-mt-4 text-xs text-subtle">Arrastra el icono para ordenar; también puedes usar las flechas.</p>

      <div className="space-y-3">
        {state.items.map((it, idx) => (
          <div
            key={it.key}
            className={`card p-4 ${draggedKey === it.key ? 'opacity-50' : ''}`}
            onDragOver={(event) => {
              if (draggedKey && draggedKey !== it.key) {
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              const sourceKey = event.dataTransfer.getData('text/plain') || draggedKey;
              if (sourceKey) reorder(sourceKey, it.key);
              setDraggedKey(null);
            }}
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('text/plain', it.key);
                  setDraggedKey(it.key);
                }}
                onDragEnd={() => setDraggedKey(null)}
                className="touch-none cursor-grab text-subtle active:cursor-grabbing"
                aria-label={`Arrastrar ${it.exercise.name} para reordenar`}
                title="Arrastrar para reordenar"
              >
                <GripVertical className="size-5" />
              </button>
              <ExerciseThumb exercise={it.exercise} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="whitespace-normal break-words font-semibold">{it.exercise.name}</div>
                <div className="truncate text-xs text-muted">
                  {it.exercise.equipmentType}
                  {it.exercise.equipmentCode ? ` · ${it.exercise.equipmentCode}` : ''}
                </div>
                {!it.exercise.available && (
                  <div className="mt-0.5 text-xs text-warn">
                    {it.exercise.equipmentCode} en mantenimiento{it.exercise.alternativeName ? ` · usa ${it.exercise.alternativeName.toLowerCase()}` : ''}
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-1 text-subtle">
                <button type="button" disabled={idx === 0} onClick={() => move(idx, -1)} className="disabled:opacity-30" aria-label="Subir">
                  <ArrowUp className="size-4" />
                </button>
                <button type="button" disabled={idx === state.items.length - 1} onClick={() => move(idx, 1)} className="disabled:opacity-30" aria-label="Bajar">
                  <ArrowDown className="size-4" />
                </button>
              </div>
              <button type="button" onClick={() => set('items', state.items.filter((i) => i.key !== it.key))} className="text-subtle hover:text-danger" aria-label="Quitar">
                <Trash2 className="size-4" />
              </button>
            </div>
            <div className="mt-3">
              <div className="mb-2 text-[11px] text-subtle">Series · toca el tipo para cambiarlo</div>
              <p className="mb-2 text-[11px] text-subtle">Las dropsets se precargan con un 20 % menos de peso al iniciar el entrenamiento.</p>
              <div className="flex flex-wrap gap-2">
                {it.setTypes.map((setType, setIndex) => (
                  <div key={setIndex} className="flex h-11 items-center gap-1 rounded-xl bg-surface-2 px-2">
                    <span className="text-sm font-semibold text-muted">{setIndex + 1}</span>
                    <label className="relative grid size-9 place-items-center rounded-lg border border-line bg-surface-3 text-sm font-bold text-brand">
                      {shortSetType(setType)}
                      <select
                        value={setType}
                        onChange={(event) => {
                          const setTypes = [...it.setTypes];
                          setTypes[setIndex] = event.target.value as SetType;
                          updateItem(it.key, { setTypes });
                        }}
                        aria-label={`Tipo de la serie ${setIndex + 1} de ${it.exercise.name}`}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      >
                        {SET_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                      </select>
                    </label>
                    <button
                      type="button"
                      disabled={it.setTypes.length <= 1}
                      onClick={() => updateItem(it.key, { setTypes: it.setTypes.filter((_, index) => index !== setIndex) })}
                      className="grid size-8 place-items-center rounded-lg text-subtle hover:text-danger disabled:opacity-30"
                      aria-label={`Eliminar serie ${setIndex + 1} de ${it.exercise.name}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  disabled={it.setTypes.length >= 100}
                  onClick={() => updateItem(it.key, { setTypes: [...it.setTypes, 'NORMAL'] })}
                  className="flex h-11 items-center gap-1 rounded-xl bg-surface-2 px-3 text-sm font-semibold text-muted"
                >
                  <Plus className="size-4" /> Serie
                </button>
                <button
                  type="button"
                  disabled={it.setTypes.length >= 100}
                  onClick={() => updateItem(it.key, { setTypes: [...it.setTypes, 'DROPSET'] })}
                  className="flex h-11 items-center gap-1 rounded-xl bg-brand-soft px-3 text-sm font-semibold text-brand disabled:opacity-40"
                >
                  <Plus className="size-4" /> Dropset
                </button>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <NumBox label="Reps" value={it.reps} min={1} max={100} requiredOnBlur onChange={(v) => updateItem(it.key, { reps: v === null ? '' : v })} />
              <NumBox label="Peso · kg" value={it.weightKg} step={0.5} min={0} max={1000} onChange={(v) => updateItem(it.key, { weightKg: v === '' ? null : v })} />
              <NumBox label="Descanso s" value={it.restSec} step={15} min={0} max={900} onChange={(v) => updateItem(it.key, { restSec: v === '' ? null : v })} />
            </div>
          </div>
        ))}
        {!state.items.length && (
          <div className="card flex flex-col items-center gap-2 py-8 text-sm text-muted">
            <Dumbbell className="size-6" /> Añade el primer ejercicio
          </div>
        )}
      </div>
      <Button type="button" variant="secondary" block icon={<Plus className="size-4" />} onClick={() => setPicker(true)}>
        Añadir ejercicio
      </Button>

      <ExercisePicker
        open={picker}
        onClose={() => setPicker(false)}
        excludedExerciseIds={state.items.map((item) => item.exerciseId)}
        onPick={(e) =>
          set('items', [
            ...state.items,
            { key: `${e.id}-${Date.now()}`, exercise: e, exerciseId: e.id, setTypes: ['NORMAL', 'NORMAL', 'NORMAL'], reps: 10, weightKg: null, restSec: 90 },
          ])
        }
      />
    </div>
  );
}
