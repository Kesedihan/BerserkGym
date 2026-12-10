import { Award, Check, Flame, Info, Pause, Play, Plus, Repeat, Sparkles, Trash2, Trophy, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCompleteWorkout, useMe, useRanks, useRoutine, useWorkoutProgression } from '@/api/hooks';
import { BackBar } from '@/components/layout/AppHeader';
import { ImageGalleryUpload } from '@/components/ImageUpload';
import { WeightInput } from '@/components/WeightInput';
import { Button, cx, ErrorBox, Input, Sheet, Spinner, TextArea } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtKg, fmtNumber, pad2 } from '@/lib/format';
import { MUSCLE_LABEL } from '@/lib/labels';
import { hapticSuccess } from '@/lib/native';
import { adjustWeightKg, normalizeWeightKg } from '@/lib/weight-input';
import { useAuth } from '@/lib/auth-store';
import {
  deleteActiveWorkoutDraft,
  enqueueWorkout,
  getActiveWorkoutDraft,
  saveActiveWorkoutDraft,
  workoutDraftKey,
  type WorkoutDraft,
  type WorkoutDraftSet,
} from '@/lib/offline-storage';
import { requestWorkoutBackgroundSync } from '@/lib/offline-sync';
import type { CompleteWorkoutInput, Exercise, Medal, WorkoutCompleted } from '@/types/api';
import { SET_TYPE_OPTIONS, shortSetType } from './set-types';
import { ExercisePicker } from './ExercisePicker';
import { ExerciseDetailsSheet } from './ExerciseDetailsSheet';
import { ExerciseThumb } from './ExerciseRow';
import { dropsetWeightKg, exerciseWeightMode, replaceWorkoutBlock } from './workout-session';

function isBodyweight(exercise: Exercise) {
  return exercise.equipmentType.toLowerCase().includes('corporal') || exercise.equipmentType.toLowerCase() === 'body weight';
}

function adjustNumber(value: number | null, delta: number, min: number, max: number) {
  const next = Math.min(max, Math.max(min, (value ?? min) + delta));
  return Math.round(next * 10) / 10;
}

/** CU-02: registro en vivo de series, repeticiones y peso. El borrador se guarda por si se cierra la app. */
export default function WorkoutSessionPage() {
  const [params] = useSearchParams();
  const routineId = params.get('routine') ? Number(params.get('routine')) : null;
  const { data: routine, isLoading, error: routineError } = useRoutine(routineId ?? undefined);
  const { data: me, isLoading: meLoading } = useMe();
  const userId = useAuth((state) => state.user?.id);
  const [draft, setDraft] = useState<WorkoutDraft | null>(null);
  const [draftReady, setDraftReady] = useState(false);
  const [picker, setPicker] = useState(false);
  const [detailExerciseId, setDetailExerciseId] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [now, setNow] = useState(Date.now());
  const [result, setResult] = useState<WorkoutCompleted | null>(null);
  const [queuedOffline, setQueuedOffline] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [replacingBlockKey, setReplacingBlockKey] = useState<string | null>(null);
  const [pendingReplacement, setPendingReplacement] = useState<{ blockKey: string; exercise: Exercise } | null>(null);
  const [setError, setSetError] = useState<{ blockKey: string; index: number; message: string } | null>(null);
  const [restTimer, setRestTimer] = useState<{ blockKey: string; setNumber: number; until: number; pausedRemaining: number | null } | null>(null);
  const complete = useCompleteWorkout();
  const ranks = useRanks();
  const medalsBefore = useRef<Medal[] | null>(null);
  const completionStarted = useRef(false);
  const navigate = useNavigate();
  const exerciseIds = useMemo(() => [...new Set(draft?.blocks.map((block) => block.exercise.id) ?? [])], [draft]);
  const progressionQuery = useWorkoutProgression(exerciseIds);
  const progressionById = useMemo(
    () => new Map((progressionQuery.data ?? []).map((advice) => [advice.exerciseId, advice])),
    [progressionQuery.data],
  );

  useEffect(() => {
    let cancelled = false;
    setDraftReady(false);
    if (!userId || meLoading || (routineId && isLoading)) return;

    void getActiveWorkoutDraft(userId, routineId)
      .then((saved) => {
        if (cancelled) return;
        if (saved) {
          setDraft({
            ...saved.draft,
            blocks: saved.draft.blocks.map((block) => ({
              ...block,
              sets: block.sets.map((set) => ({ ...set, setType: set.setType ?? 'NORMAL' })),
            })),
          });
          setNote(saved.note);
          setPhotos(saved.photos);
        } else if (routineId && !routine) {
          setDraftReady(true);
          return;
        } else {
          setDraft({
            routineId,
            title: routine?.routine.name ?? 'Entrenamiento libre',
            startedAt: new Date().toISOString(),
            clientMutationId: crypto.randomUUID(),
            blocks: (routine?.exercises ?? []).map((e) => ({
              key: `${e.id}`,
              exercise: e.exercise,
              restSec: e.restSec,
              sets: Array.from({ length: e.sets }, (_, index) => {
                const setType = e.setTypes?.[index] ?? 'NORMAL';
                const initialWeight = e.weightKg ?? (isBodyweight(e.exercise) ? me?.weightKg ?? null : null);
                return {
                  reps: e.reps,
                  weightKg: initialWeight == null
                    ? null
                    : setType === 'DROPSET' ? dropsetWeightKg(initialWeight) : normalizeWeightKg(initialWeight),
                  done: false,
                  setType,
                };
              }),
            })),
          });
        }
        setDraftReady(true);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setStorageError(error instanceof Error ? error.message : 'No se pudo recuperar el entrenamiento guardado.');
          setDraftReady(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [routine, routineId, userId, me?.weightKg, meLoading, isLoading]);

  useEffect(() => {
    if (!completionStarted.current && !medalsBefore.current && ranks.data) medalsBefore.current = ranks.data.medals.map((medal) => ({ ...medal }));
  }, [ranks.data]);

  useEffect(() => {
    if (!draftReady || !draft || !userId || result || queuedOffline) return;
    setStorageError(null);
    void saveActiveWorkoutDraft({
      key: workoutDraftKey(userId, draft.routineId),
      userId,
      routineId: draft.routineId,
      draft,
      note,
      photos,
      updatedAt: new Date().toISOString(),
    }).catch((error: unknown) => {
      setStorageError(error instanceof Error ? error.message : 'No se pudo guardar el entrenamiento en este dispositivo.');
    });
  }, [draft, draftReady, note, photos, queuedOffline, result, userId]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (restTimer && restTimer.pausedRemaining === null && now >= restTimer.until) {
      hapticSuccess();
      setRestTimer(null);
    }
  }, [now, restTimer]);

  const stats = useMemo(() => {
    const done = draft?.blocks.flatMap((b) => b.sets.filter((s) => s.done)) ?? [];
    return { sets: done.length, volume: done.reduce((acc, s) => acc + (s.reps ?? 0) * (s.weightKg ?? 0), 0) };
  }, [draft]);

  if ((routineId && isLoading) || !draftReady || (meLoading && !userId)) return <Spinner />;
  if (!draft) {
    return (
      <div className="pb-10">
        <BackBar />
        <ErrorBox message={storageError ?? (routineId ? apiError(routineError).message : 'No se pudo iniciar el entrenamiento.')} />
      </div>
    );
  }

  const elapsed = Math.max(0, Math.floor((now - new Date(draft.startedAt).getTime()) / 1000));
  const update = (fn: (d: WorkoutDraft) => WorkoutDraft) => setDraft((d) => (d ? fn(structuredClone(d)) : d));
  const setField = (bi: number, si: number, patch: Partial<WorkoutDraftSet>) =>
    update((d) => {
      Object.assign(d.blocks[bi].sets[si], patch);
      return d;
    });

  const toggleSet = (bi: number, si: number) => {
    const block = draft.blocks[bi];
    const set = block.sets[si];
    const invalidReps = set.reps === null || set.reps < 1 || set.reps > 100;
    const invalidWeight = set.weightKg === null || set.weightKg < 0 || set.weightKg > 1000;
    const invalidWeightStep = set.weightKg !== null
      && Math.abs(set.weightKg * 2 - Math.round(set.weightKg * 2)) > 1e-8;
    if (!set.done && (invalidReps || invalidWeight || invalidWeightStep)) {
      setSetError({
        blockKey: block.key,
        index: si,
        message: invalidReps
          ? 'Registra entre 1 y 100 repeticiones.'
          : invalidWeight
            ? 'El peso debe estar entre 0 y 1000 kg.'
            : 'Usa incrementos de 0,5 kg.',
      });
      return;
    }
    setSetError(null);
    setField(bi, si, { done: !set.done });
    if (!set.done) {
      const seconds = block.restSec ?? 90;
      setRestTimer(seconds > 0 ? { blockKey: block.key, setNumber: si + 1, until: Date.now() + seconds * 1000, pausedRemaining: null } : null);
    } else if (restTimer?.blockKey === block.key && restTimer.setNumber === si + 1) {
      setRestTimer(null);
    }
  };

  const replaceExercise = (blockKey: string, exercise: Exercise, confirmed = false) => {
    const block = draft.blocks.find((item) => item.key === blockKey);
    if (!block) return;
    const resetLoads = exerciseWeightMode(block.exercise) !== exerciseWeightMode(exercise);
    if (resetLoads && !confirmed) {
      setPendingReplacement({ blockKey, exercise });
      return;
    }
    update((current) => ({
      ...current,
      blocks: replaceWorkoutBlock(
        current.blocks,
        blockKey,
        exercise,
        resetLoads,
        isBodyweight(exercise) ? me?.weightKg ?? null : null,
        `${block.key}:completed:${Date.now()}`,
      ),
    }));
    setSetError(null);
    setRestTimer((timer) => timer?.blockKey === blockKey ? null : timer);
    setReplacingBlockKey(null);
    setPendingReplacement(null);
  };

  const queueForOfflineSync = async (body: CompleteWorkoutInput) => {
    if (!userId) {
      setStorageError('Inicia sesión para guardar el entrenamiento pendiente.');
      return;
    }
    try {
      await enqueueWorkout(userId, body);
      await deleteActiveWorkoutDraft(userId, draft.routineId);
      requestWorkoutBackgroundSync();
      setQueuedOffline(true);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : 'No se pudo guardar la sesión para sincronizar.');
    }
  };

  const finish = () => {
    if (queuedOffline) return;
    completionStarted.current = true;
    const sets = draft.blocks.flatMap((block) =>
      block.sets.flatMap((set, index) =>
        set.done && (set.reps ?? 0) > 0
          ? [{ exerciseId: block.exercise.id, setNumber: index + 1, reps: set.reps ?? 0, weightKg: normalizeWeightKg(set.weightKg ?? 0), setType: set.setType ?? 'NORMAL' }]
          : [],
      ),
    );
    const body: CompleteWorkoutInput = {
      routineId: draft.routineId,
      title: draft.title,
      note: note || null,
      images: photos,
      startedAt: draft.startedAt,
      finishedAt: new Date().toISOString(),
      sets,
      clientMutationId: draft.clientMutationId,
    };
    if (!navigator.onLine) {
      void queueForOfflineSync(body);
      return;
    }
    complete.mutate(body, {
      onSuccess: async (response) => {
        try {
          if (userId) await deleteActiveWorkoutDraft(userId, draft.routineId);
          setResult(response);
          hapticSuccess();
        } catch (error) {
          setStorageError(error instanceof Error ? error.message : 'El entrenamiento se guardó, pero no se pudo limpiar el borrador local.');
          setResult(response);
        }
      },
      onError: (error) => {
        const status = apiError(error).status;
        if (status === 0 || status >= 500) void queueForOfflineSync(body);
      },
    });
  };

  const discard = async () => {
    if (!userId) {
      navigate(-1);
      return;
    }
    setDiscarding(true);
    setStorageError(null);
    try {
      await deleteActiveWorkoutDraft(userId, draft.routineId);
      navigate(-1);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : 'No se pudo descartar el borrador local.');
      setDiscarding(false);
    }
  };

  const timerRemaining = restTimer
    ? restTimer.pausedRemaining ?? Math.max(0, Math.ceil((restTimer.until - now) / 1000))
    : 0;
  const timerLabel = `${pad2(Math.floor(timerRemaining / 60))}:${pad2(timerRemaining % 60)}`;
  const adjustTimer = (seconds: number) => {
    setRestTimer((timer) => {
      if (!timer) return timer;
      const remaining = timer.pausedRemaining ?? Math.max(0, Math.ceil((timer.until - Date.now()) / 1000));
      const adjusted = Math.min(3600, Math.max(0, remaining + seconds));
      return timer.pausedRemaining === null
        ? { ...timer, until: Date.now() + adjusted * 1000 }
        : { ...timer, pausedRemaining: adjusted };
    });
  };

  return (
    <div className="pb-10">
      <BackBar
        label="Entrenamiento"
        onBack={() => setConfirmDiscard(true)}
        right={<button type="button" disabled={discarding} onClick={() => setConfirmDiscard(true)} className="text-sm text-muted hover:text-danger disabled:opacity-50">{discarding ? 'Descartando...' : 'Descartar'}</button>}
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div className="w-full min-w-0 sm:flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-brand">Entrenamiento en curso</div>
          <h1 className="display mt-1 break-words text-[clamp(2rem,8vw,40px)] leading-tight">{draft.title}</h1>
        </div>
        <div className="ml-auto shrink-0 text-right">
          <div className="display text-4xl tabular-nums">
            {pad2(Math.floor(elapsed / 3600))}:{pad2(Math.floor((elapsed % 3600) / 60))}:{pad2(elapsed % 60)}
          </div>
          <div className="text-xs text-muted">
            {stats.sets} series · {fmtKg(stats.volume)}
          </div>
        </div>
      </div>

      {restTimer && (
        <section className="card mt-4 flex flex-wrap items-center gap-3 border-brand/40 bg-brand-soft/30 p-4" aria-live="polite">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-brand">Descanso · serie {restTimer.setNumber}</div>
            <div className="display mt-1 text-4xl tabular-nums" aria-label={`${timerRemaining} segundos restantes`}>{timerLabel}</div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="grid size-9 place-items-center rounded-lg bg-surface-2 font-semibold" aria-label="Restar 15 segundos" onClick={() => adjustTimer(-15)}>−15</button>
            <button type="button" className="grid size-9 place-items-center rounded-lg bg-surface-2 font-semibold" aria-label="Sumar 15 segundos" onClick={() => adjustTimer(15)}>+15</button>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-lg bg-surface-2 text-brand"
              aria-label={restTimer.pausedRemaining === null ? 'Pausar descanso' : 'Reanudar descanso'}
              onClick={() => setRestTimer((timer) => {
                if (!timer) return timer;
                return timer.pausedRemaining === null
                  ? { ...timer, pausedRemaining: Math.max(0, Math.ceil((timer.until - Date.now()) / 1000)) }
                  : { ...timer, until: Date.now() + timer.pausedRemaining * 1000, pausedRemaining: null };
              })}
            >
              {restTimer.pausedRemaining === null ? <Pause className="size-4" /> : <Play className="size-4" />}
            </button>
            <button type="button" className="grid size-10 place-items-center rounded-lg bg-surface-2 text-muted" aria-label="Omitir descanso" onClick={() => setRestTimer(null)}>
              <X className="size-4" />
            </button>
          </div>
        </section>
      )}

      <div className="mt-6 space-y-4">
        {draft.blocks.map((b, bi) => {
          const advice = progressionById.get(b.exercise.id);
          return (
          <div key={b.key} className="card p-4">
            <div className="flex items-center gap-3">
              <ExerciseThumb exercise={b.exercise} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{b.exercise.name}</div>
                <div className="text-xs text-muted">
                  {MUSCLE_LABEL[b.exercise.muscleGroup]} · {b.exercise.equipmentType}
                </div>
                <button
                  type="button"
                  onClick={() => setDetailExerciseId(b.exercise.id)}
                  className="mt-1 flex items-center gap-1 text-xs font-semibold text-brand"
                >
                  <Info className="size-3.5" /> Ver detalles y pasos
                </button>
                {b.sessionOnly && (
                  <p className="mt-1 text-[11px] font-semibold text-brand">
                    Cambio temporal para esta sesión{b.replacesExerciseName ? ` · reemplaza ${b.replacesExerciseName}` : ''}; no modifica la rutina.
                  </p>
                )}
                <button type="button" onClick={() => { setReplacingBlockKey(b.key); setPicker(true); }} className="mt-1 block text-xs font-semibold text-brand">
                  Cambiar ejercicio
                </button>
              </div>
              <button type="button" onClick={() => update((d) => ({ ...d, blocks: d.blocks.filter((_, i) => i !== bi) }))} className="text-subtle hover:text-danger" aria-label="Quitar ejercicio">
                <X className="size-5" />
              </button>
            </div>
            {!b.exercise.available && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-warn-soft px-3 py-2 text-xs text-warn">
                <span>{b.exercise.equipmentCode} no disponible</span>
                {b.exercise.alternativeId && (
                  <button
                    type="button"
                    className="flex items-center gap-1 font-semibold"
                    onClick={() => replaceExercise(b.key, {
                      ...b.exercise,
                      id: b.exercise.alternativeId!,
                      name: b.exercise.alternativeName!,
                      available: true,
                      equipmentCode: null,
                    }, true)}
                  >
                    <Repeat className="size-3.5" /> Usar {b.exercise.alternativeName?.toLowerCase()}
                  </button>
                )}
              </div>
            )}
            <div className="mt-3 grid grid-cols-[52px_minmax(0,1fr)_minmax(0,1fr)_44px_32px] items-center gap-2 text-[11px] text-subtle">
              <span>Serie</span>
              <span className="text-center">{isBodyweight(b.exercise) ? 'Kg efectivos' : 'Kg'}</span>
              <span className="text-center">Reps</span>
              <span />
              <span />
            </div>
            {b.sets.map((s, si) => (
              <div key={si} className={cx('mt-2 grid grid-cols-[52px_minmax(0,1fr)_minmax(0,1fr)_44px_32px] items-center gap-2 rounded-xl transition', s.done && 'bg-brand-soft/60')}>
                <label className="relative grid h-11 grid-cols-[1fr_24px] items-center rounded-lg bg-surface-3 text-center text-sm font-semibold text-muted">
                  <span>{si + 1}</span>
                  <span className="text-xs text-brand">{shortSetType(s.setType)}</span>
                  <select
                    value={s.setType ?? 'NORMAL'}
                    onChange={(event) => setField(bi, si, { setType: event.target.value as WorkoutDraftSet['setType'] })}
                    aria-label={`Tipo de la serie ${si + 1}`}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  >
                    {SET_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </label>
                <div className="flex min-w-0 items-center gap-0.5">
                  <button type="button" className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-3" aria-label={`Restar 0,5 kg a la serie ${si + 1}`} onClick={() => setField(bi, si, { weightKg: adjustWeightKg(s.weightKg, -0.5) })}>−</button>
                  <WeightInput
                    value={s.weightKg}
                    onChange={(weightKg) => setField(bi, si, { weightKg })}
                    ariaLabel={`Peso de la serie ${si + 1}`}
                    className="h-11 w-full min-w-0 rounded-lg border border-line bg-surface-2 text-center font-semibold outline-none focus:border-brand"
                  />
                  <button type="button" className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-3" aria-label={`Sumar 0,5 kg a la serie ${si + 1}`} onClick={() => setField(bi, si, { weightKg: adjustWeightKg(s.weightKg, 0.5) })}>+</button>
                </div>
                <div className="flex min-w-0 items-center gap-0.5">
                  <button type="button" className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-3" aria-label={`Restar una repetición a la serie ${si + 1}`} onClick={() => setField(bi, si, { reps: adjustNumber(s.reps, -1, 1, 100) })}>−</button>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={100}
                    step={1}
                    value={s.reps ?? ''}
                    onChange={(e) => setField(bi, si, { reps: e.target.value === '' ? null : Number(e.target.value) })}
                    onBlur={(e) => {
                      if (e.target.value !== '') setField(bi, si, { reps: Math.min(100, Math.max(1, Number(e.target.value))) });
                    }}
                    className="h-11 w-full min-w-0 rounded-lg border border-line bg-surface-2 text-center font-semibold outline-none focus:border-brand"
                    placeholder="0"
                  />
                  <button type="button" className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-3" aria-label={`Sumar una repetición a la serie ${si + 1}`} onClick={() => setField(bi, si, { reps: adjustNumber(s.reps, 1, 1, 100) })}>+</button>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSet(bi, si)}
                  className={cx('grid h-11 place-items-center rounded-lg transition', s.done ? 'bg-brand text-white' : 'bg-surface-3 text-subtle')}
                  aria-label={s.done ? `Desmarcar serie ${si + 1}` : `Marcar serie ${si + 1} como completada`}
                  aria-pressed={s.done}
                >
                  <Check className="size-5" strokeWidth={3} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    update((d) => {
                      d.blocks[bi].sets.splice(si, 1);
                      return d;
                    });
                    setSetError(null);
                    setRestTimer((timer) => timer?.blockKey === b.key ? null : timer);
                  }}
                  className="grid size-8 place-items-center rounded-lg text-subtle hover:text-danger"
                  aria-label={`Eliminar serie ${si + 1}`}
                >
                  <Trash2 className="size-4" />
                </button>
                {setError?.blockKey === b.key && setError.index === si && <p className="col-span-5 text-xs text-danger">{setError.message}</p>}
              </div>
            ))}
            {isBodyweight(b.exercise) && (
              <p className="mt-2 text-[11px] text-subtle">Se propone tu peso corporal. Ajusta los kg si usas asistencia o carga externa.</p>
            )}
            {advice && (
              <details className="mt-3 rounded-xl border border-brand/30 bg-brand-soft/30">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-xs font-semibold text-[#ff8a80]">
                  <span>Sugerencia de progresión</span>
                  <span className="text-ink">Objetivo: {fmtKg(advice.suggestedWeightKg, 1)} × {advice.suggestedReps}</span>
                </summary>
                <div className="border-t border-brand/20 p-3">
                  <p className="text-xs text-muted">
                    Última vez ({new Date(advice.previousAt).toLocaleDateString('es-CO')}):{' '}
                    {advice.previousSets.map((set) => `${fmtKg(set.weightKg, 1)} × ${set.reps}`).join(' · ')}
                  </p>
                  <p className="mt-1 text-xs text-subtle">{advice.recommendation}</p>
                  <button
                    type="button"
                    className="mt-2 min-h-10 rounded-lg bg-surface-3 px-3 text-xs font-semibold"
                    onClick={() => update((d) => {
                      d.blocks[bi].sets = d.blocks[bi].sets.map((set) => ({
                        ...set, weightKg: advice.suggestedWeightKg, reps: advice.suggestedReps,
                      }));
                      return d;
                    })}
                  >
                    Aplicar objetivo
                  </button>
                </div>
              </details>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                update((d) => {
                  const last = d.blocks[bi].sets.at(-1);
                  d.blocks[bi].sets.push({ reps: last?.reps ?? 10, weightKg: last?.weightKg ?? null, done: false, setType: 'NORMAL' });
                  return d;
                })
                }
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-surface-2 px-2 py-2 text-sm font-semibold text-[#ff6f61]"
              >
                <Plus className="size-4" /> Añadir serie
              </button>
              <button
                type="button"
                onClick={() =>
                  update((d) => {
                    const last = d.blocks[bi].sets.at(-1);
                    const reducedWeight = dropsetWeightKg(last?.weightKg ?? null);
                    d.blocks[bi].sets.push({ reps: last?.reps ?? 10, weightKg: reducedWeight, done: false, setType: 'DROPSET' });
                    return d;
                  })
                }
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-surface-2 px-2 py-2 text-sm font-semibold text-brand"
              >
                <Plus className="size-4" /> + Dropset
              </button>
            </div>
          </div>
          );
        })}
      </div>

      <Button variant="secondary" block className="mt-4" icon={<Plus className="size-4" />} onClick={() => setPicker(true)}>
        Añadir ejercicio
      </Button>

      {draft.routineId === null && (
        <div className="mt-4">
          <Input value={draft.title} onChange={(e) => update((d) => ({ ...d, title: e.target.value }))} placeholder="Título del entrenamiento" />
        </div>
      )}
      <TextArea className="mt-4" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="¿Cómo te sentiste? (se verá en el feed de tus amigos)" maxLength={300} />
      <div className="mt-3">
        <ImageGalleryUpload value={photos} onChange={setPhotos} />
      </div>

      <div className="mt-6 space-y-3">
        <ErrorBox message={storageError} />
        <ErrorBox message={progressionQuery.error ? `No se pudo cargar la sugerencia: ${apiError(progressionQuery.error).message}` : null} />
        <ErrorBox message={complete.error ? apiError(complete.error).message : null} />
        <Button block loading={complete.isPending} disabled={stats.sets === 0 || queuedOffline} onClick={finish} icon={<Check className="size-4" />}>
          Completar entrenamiento
        </Button>
        {stats.sets === 0 && <p className="text-center text-xs text-subtle">Marca al menos una serie como completada.</p>}
      </div>

      <ExercisePicker
        open={picker}
        onClose={() => { setPicker(false); setReplacingBlockKey(null); }}
        title={replacingBlockKey ? 'Cambiar ejercicio' : 'Añadir ejercicio'}
        excludedExerciseIds={replacingBlockKey
          ? exerciseIds.filter((id) => id !== draft.blocks.find((block) => block.key === replacingBlockKey)?.exercise.id)
          : exerciseIds}
        onPick={(exercise) => {
          if (replacingBlockKey) {
            replaceExercise(replacingBlockKey, exercise);
            return;
          }
          update((current) => ({
            ...current,
            blocks: [...current.blocks, {
              key: `${exercise.id}-${Date.now()}`,
              exercise,
              restSec: 90,
              sets: [{
                reps: 10,
                weightKg: isBodyweight(exercise) && me?.weightKg != null ? normalizeWeightKg(me.weightKg) : null,
                done: false,
                setType: 'NORMAL',
              }],
            }],
          }));
        }}
      />

      <ExerciseDetailsSheet exerciseId={detailExerciseId} onClose={() => setDetailExerciseId(null)} onReturnToSet={() => setDetailExerciseId(null)} />

      <Sheet
        open={!!result}
        onClose={() => navigate('/')}
        title={result ? 'Victoria registrada.' : 'Entrenamiento completado'}
      >
        {result && <CompletionSummary result={result} medals={ranks.data?.medals ?? []} previousMedals={medalsBefore.current} onDone={() => navigate('/')} />}
      </Sheet>

      <Sheet open={confirmDiscard} onClose={() => setConfirmDiscard(false)} title="¿Descartar entrenamiento?" subtitle="Se perderán las series de esta sesión.">
        <ErrorBox message={discarding ? null : storageError} />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant="secondary" disabled={discarding} onClick={() => setConfirmDiscard(false)}>Continuar editando</Button>
          <Button variant="danger" loading={discarding} onClick={() => void discard()}>Descartar sesión</Button>
        </div>
      </Sheet>

      <Sheet
        open={pendingReplacement !== null}
        onClose={() => setPendingReplacement(null)}
        title="Cambiar ejercicio"
        subtitle="El peso se mide de forma distinta. Las series completadas quedarán registradas con el ejercicio original; solo se ajustará la carga de las series pendientes."
      >
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => setPendingReplacement(null)}>Cancelar</Button>
          <Button onClick={() => pendingReplacement && replaceExercise(pendingReplacement.blockKey, pendingReplacement.exercise, true)}>
            Continuar
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={queuedOffline}
        onClose={() => navigate('/train')}
        title="Entrenamiento guardado"
        subtitle="BerserkGym intentará sincronizarlo cuando vuelvas a abrir la app con conexión. Mantén tu sesión abierta y verifica la confirmación."
      >
        <div className="py-5 text-center">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand-soft text-brand">
            <Check className="size-8" />
          </div>
          <Button block className="mt-5" onClick={() => navigate('/train')}>Continuar</Button>
        </div>
      </Sheet>
    </div>
  );
}

/** Resumen tras completar: XP, racha, rangos subidos, récord, retos y medallas. */
function CompletionSummary({
  result,
  medals,
  previousMedals,
  onDone,
}: {
  result: WorkoutCompleted;
  medals: Medal[];
  previousMedals: Medal[] | null;
  onDone: () => void;
}) {
  const previousByCode = new Map((previousMedals ?? []).map((medal) => [medal.code, medal]));
  const newlyEarned = previousMedals
    ? medals.filter((medal) => medal.earned && !previousByCode.get(medal.code)?.earned)
    : [];
  const nextMedal = medals
    .filter((medal) => !medal.earned && medal.target > 0)
    .map((medal) => ({ medal, gained: Math.max(0, medal.progress - (previousByCode.get(medal.code)?.progress ?? medal.progress)) }))
    .sort((left, right) => right.gained - left.gained || right.medal.progress / right.medal.target - left.medal.progress / left.medal.target)[0];

  return (
    <div className="py-4 text-center">
      <div className="animate-pop mx-auto grid size-20 place-items-center rounded-3xl bg-gold-soft text-gold shadow-[var(--shadow-gold)]">
        <Trophy className="size-10" />
      </div>
      <p className="mt-1 text-muted">
        {result.durationMin} min · {fmtKg(result.totalVolumeKg)} levantados
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3 text-left">
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Sparkles className="size-4 text-gold" /> Experiencia
          </div>
          <div className="display mt-1 text-3xl text-gold">+{fmtNumber(result.xpGained)} XP</div>
          <div className="text-xs text-muted">
            {result.leveledUp ? '¡Subiste a ' : ''}
            {result.level.title} · Nivel {pad2(result.level.level)}
            {result.leveledUp ? '!' : ''}
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Flame className="size-4 text-brand" /> Racha
          </div>
          <div className="display mt-1 text-3xl">{result.streak.current} días</div>
          <div className="text-xs text-muted">Récord: {result.streak.best} días</div>
        </div>
      </div>
      {result.personalRecord && (
        <div className="card mt-3 border-gold/40 bg-gold-soft p-4 text-left">
          <div className="text-xs font-bold uppercase tracking-wider text-gold">Nuevo récord personal</div>
          <div className="mt-1 font-semibold">
            {result.personalRecord.exerciseName}: {fmtKg(result.personalRecord.weightKg, 1)}
            {result.personalRecord.previousKg ? <span className="text-muted"> (antes {fmtKg(result.personalRecord.previousKg, 1)})</span> : null}
          </div>
        </div>
      )}
      {result.rankUps.length > 0 && (
        <div className="card mt-3 border-gold/40 p-4 text-left">
          <div className="text-xs font-bold uppercase tracking-wider text-gold">¡Rango superado!</div>
          {result.rankUps.map((r) => (
            <div key={r.muscle} className="mt-1 text-sm">
              {MUSCLE_LABEL[r.muscle]}: nivel {pad2(r.from)} → <span className="font-bold text-gold">{pad2(r.to)}</span>
            </div>
          ))}
        </div>
      )}
      {result.completedChallenges.length > 0 && (
        <div className="card mt-3 p-4 text-left text-sm">
          <span className="font-semibold text-gold">Retos conquistados:</span> {result.completedChallenges.join(', ')}
        </div>
      )}
      <div className="card mt-3 flex items-start gap-3 p-4 text-left">
        <Award className="mt-0.5 size-5 shrink-0 text-gold" />
        <div className="min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider text-gold">Progreso de medallas</div>
          {newlyEarned.length ? (
            <p className="mt-1 text-sm font-semibold">¡Nueva medalla{newlyEarned.length > 1 ? 's' : ''}! {newlyEarned.map((medal) => medal.name).join(', ')}</p>
          ) : nextMedal ? (
            <>
              <p className="mt-1 text-sm">
                {nextMedal.gained > 0 ? `+${fmtNumber(nextMedal.gained)} de avance hacia ` : 'Próximo objetivo: '}
                <span className="font-semibold">{nextMedal.medal.name}</span>
              </p>
              <p className="mt-0.5 text-xs text-muted">{fmtNumber(nextMedal.medal.progress)} / {fmtNumber(nextMedal.medal.target)}</p>
            </>
          ) : (
            <p className="mt-1 text-sm text-muted">Consulta tus rangos para ver el estado de tus medallas.</p>
          )}
        </div>
      </div>
      <Button block className="mt-6" onClick={onDone}>
        Volver al Inicio
      </Button>
    </div>
  );
}
