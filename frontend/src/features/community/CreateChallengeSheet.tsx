import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, CalendarCheck, CalendarDays, Dumbbell, Flame, Search, Users, Weight } from 'lucide-react';
import { useState } from 'react';
import { ImageUploadField } from '@/components/ImageUpload';
import { Button, cx, ErrorBox, Field, Input, Segmented, Sheet, TextArea, Toggle } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { addDays, fmtDate, toIsoDate } from '@/lib/format';
import { useAuth } from '@/lib/auth-store';
import { useExercises } from '@/api/hooks';
import { GOAL_LABEL } from '@/lib/labels';
import type { GoalType } from '@/types/api';

const GOAL_ICONS: Record<GoalType, typeof Weight> = {
  VOLUME_KG: Weight,
  DAYS_TRAINED: CalendarCheck,
  ONE_RM: Dumbbell,
  CONSECUTIVE_ATTENDANCE: Flame,
};

/** CU-03: formulario modal "Crear Nuevo Reto". */
export function CreateChallengeSheet({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated?: () => void }) {
  const today = new Date();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [goal, setGoal] = useState<GoalType>('VOLUME_KG');
  const [target, setTarget] = useState('10000');
  const [exerciseId, setExerciseId] = useState('');
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [showExerciseOptions, setShowExerciseOptions] = useState(true);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const { data: exercises } = useExercises();
  const { user } = useAuth();
  const canCreateOfficial = user?.role === 'ADMIN' || user?.role === 'TRAINER';
  const [duration, setDuration] = useState<'WEEK' | 'MONTH' | 'CUSTOM'>('WEEK');
  const [start, setStart] = useState(toIsoDate(today));
  const [end, setEnd] = useState(toIsoDate(addDays(today, 7)));
  const [isPublic, setIsPublic] = useState(true);
  const qc = useQueryClient();

  const range =
    duration === 'WEEK'
      ? { start: toIsoDate(today), end: toIsoDate(addDays(today, 7)) }
      : duration === 'MONTH'
        ? { start: toIsoDate(today), end: toIsoDate(addDays(today, 30)) }
        : { start, end };
  const days = Math.round((new Date(range.end).getTime() - new Date(range.start).getTime()) / 86_400_000);
  const matchingExercises = [...(exercises ?? [])]
    .filter((exercise) => String(exercise.id) !== exerciseId
      && exercise.name.toLocaleLowerCase('es').includes(exerciseSearch.trim().toLocaleLowerCase('es')))
    .sort((left, right) => left.name.localeCompare(right.name, 'es'))
    .slice(0, 100);
  const selectedExercise = exercises?.find((exercise) => String(exercise.id) === exerciseId);

  const create = useMutation({
    mutationFn: () =>
      api.post('/challenges', {
        name: name.trim(),
        description: description.trim() || null,
        goalType: goal,
        targetValue: goal === 'ONE_RM' ? null : Number(target),
        exerciseId: goal === 'ONE_RM' ? Number(exerciseId) : null,
        imageUrl,
        startDate: range.start,
        endDate: range.end,
        visibility: isPublic ? 'PUBLIC' : 'FRIENDS',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['challenges'] });
      setName('');
      setDescription('');
      setImageUrl(null);
      onCreated?.();
      onClose();
    },
  });

  return (
    <Sheet
      open={open}
      onClose={() => { if (!isProcessingImage) onClose(); }}
      eyebrow="Tu gimnasio. Tus reglas."
      title="Crear Nuevo Reto"
      subtitle={canCreateOfficial
        ? 'Publica un reto oficial para todo el gimnasio.'
        : goal === 'ONE_RM' ? 'Compite por la marca más alta.' : 'Pon la meta. Despierta a tu comunidad.'}
      footer={
        <>
          <ErrorBox message={create.error ? apiError(create.error).message : null} />
          <Button
            block
            className="mt-2"
            loading={create.isPending}
            disabled={!name.trim() || (goal === 'ONE_RM' ? !exerciseId : !(Number(target) > 0)) || days < 1 || isProcessingImage}
            onClick={() => create.mutate()}
            icon={<ArrowUpRight className="size-4" />}
          >
            Lanzar Reto
          </Button>
          <p className="mt-2 text-center text-xs text-subtle">La comunidad verá tu reto al instante.</p>
        </>
      }
    >
      <div className="space-y-5">
        <Field label="Nombre" right={`${name.length} / 40`}>
          <Input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Duelo de Peso Muerto" />
        </Field>

        <Field label="Descripción (opcional)" right={`${description.length} / 200`}>
          <TextArea
            value={description}
            maxLength={200}
            rows={3}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Explica las reglas y qué deben hacer los participantes."
          />
        </Field>

        <div>
          <div className="mb-2 text-sm font-medium">Tipo de objetivo</div>
          <div className="grid grid-cols-2 gap-3">
            {(Object.keys(GOAL_LABEL) as GoalType[]).map((g) => {
              const Icon = GOAL_ICONS[g];
              const active = g === goal;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setGoal(g);
                    if (g !== 'ONE_RM') setExerciseId('');
                    setShowExerciseOptions(true);
                  }}
                  className={cx('relative rounded-2xl border p-4 text-left transition', active ? 'border-brand bg-brand-soft' : 'border-line bg-surface')}
                >
                  <Icon className={cx('size-5', active ? 'text-brand' : 'text-muted')} />
                  <span className={cx('absolute right-4 top-4 grid size-4 place-items-center rounded-full border', active ? 'border-brand' : 'border-subtle')}>
                    {active && <span className="size-2 rounded-full bg-brand" />}
                  </span>
                  <div className="mt-3 text-sm font-semibold">{GOAL_LABEL[g].title}</div>
                  <div className="text-xs text-muted">{GOAL_LABEL[g].hint}</div>
                </button>
              );
            })}
          </div>
        </div>

        {goal === 'ONE_RM' ? (
          <div className="space-y-3">
            <div>
              <div className="mb-2 text-sm font-medium">Ejercicio</div>
              {selectedExercise && (
                <div className="card flex items-center gap-3 p-3">
                  <Dumbbell className="size-4 shrink-0 text-brand" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{selectedExercise.name}</span>
                  <button type="button" className="text-xs font-semibold text-brand" onClick={() => setShowExerciseOptions((open) => !open)}>
                    {showExerciseOptions ? 'Ocultar' : 'Cambiar'}
                  </button>
                  <button
                    type="button"
                    className="text-xs text-muted"
                    onClick={() => {
                      setExerciseId('');
                      setExerciseSearch('');
                      setShowExerciseOptions(true);
                    }}
                  >
                    Quitar
                  </button>
                </div>
              )}
              {(!selectedExercise || showExerciseOptions) && (
                <>
                  <Input
                    icon={<Search className="size-4" />}
                    value={exerciseSearch}
                    onChange={(event) => setExerciseSearch(event.target.value)}
                    placeholder="Buscar ejercicio por nombre"
                    aria-label="Buscar ejercicio"
                  />
                  <div className="mt-2 max-h-52 overflow-y-auto overscroll-contain rounded-xl border border-line bg-surface">
                    {matchingExercises.map((exercise) => (
                      <button
                        type="button"
                        key={exercise.id}
                        onClick={() => {
                          setExerciseId(String(exercise.id));
                          setExerciseSearch('');
                          setShowExerciseOptions(false);
                        }}
                        className="block w-full break-words px-3 py-2.5 text-left text-sm text-muted hover:bg-surface-2"
                      >
                        {exercise.name}
                      </button>
                    ))}
                    {!matchingExercises.length && <p className="px-3 py-3 text-sm text-muted">No se encontraron ejercicios.</p>}
                  </div>
                </>
              )}
              <p className="mt-1.5 text-xs text-subtle">
                {exerciseId ? 'El ejercicio elegido ya no aparece en las opciones.' : 'Todos compiten en el mismo movimiento.'}
              </p>
            </div>
            <p className="rounded-xl bg-surface-2 p-3 text-sm text-muted">
              No hay una meta fija: gana quien registre el peso real más alto de este ejercicio.
            </p>
          </div>
        ) : (
          <Field label="Meta numérica">
            <Input
              type="number"
              inputMode="decimal"
              min={1}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="[&_input]:display [&_input]:text-3xl"
              trailing={<span className="text-sm font-semibold text-muted">{GOAL_LABEL[goal].unit}</span>}
            />
          </Field>
        )}

        <ImageUploadField
          label="Imagen del reto (opcional)"
          value={imageUrl}
          onChange={setImageUrl}
          onProcessingChange={setIsProcessingImage}
          cropAspectRatio={16 / 9}
        />

        <div>
          <div className="mb-2 text-sm font-medium">Duración</div>
          <Segmented
            size="sm"
            value={duration}
            onChange={setDuration}
            options={[
              { value: 'WEEK', label: '1 Semana' },
              { value: 'MONTH', label: '1 Mes' },
              { value: 'CUSTOM', label: 'Personalizado' },
            ]}
          />
          {duration === 'CUSTOM' && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Input type="date" value={start} min={toIsoDate(today)} onChange={(e) => setStart(e.target.value)} />
              <Input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
            </div>
          )}
          <div className="mt-3 flex items-center justify-between text-xs text-muted">
            <span className="flex items-center gap-2">
              <CalendarDays className="size-4" /> {fmtDate(range.start)} → {fmtDate(range.end)}
            </span>
            <span>{days} días</span>
          </div>
        </div>

        <div>
          <div className="mb-2 text-sm font-medium">Privacidad</div>
          <div className="card flex items-center gap-3 p-4">
            <Users className="size-5 text-muted" />
            <div className="flex-1">
              <div className="text-sm font-semibold">{isPublic ? 'Público para Gimnasio' : 'Solo Amigos'}</div>
              <div className="text-xs text-muted">{isPublic ? 'Solo Amigos al desactivar' : 'Público al activar'}</div>
            </div>
            <Toggle checked={isPublic} onChange={setIsPublic} />
          </div>
        </div>
      </div>
    </Sheet>
  );
}
