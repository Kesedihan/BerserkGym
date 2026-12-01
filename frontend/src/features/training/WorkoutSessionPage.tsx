import { Check, Flame, Info, Plus, Repeat, Sparkles, Trophy, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCompleteWorkout, useMe, useRoutine, useWorkoutProgression } from '@/api/hooks';
import { BackBar } from '@/components/layout/AppHeader';
import { ImageGalleryUpload } from '@/components/ImageUpload';
import { Button, cx, ErrorBox, Input, Sheet, Spinner, TextArea } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtKg, fmtNumber, pad2 } from '@/lib/format';
import { MUSCLE_LABEL } from '@/lib/labels';
import { hapticSuccess } from '@/lib/native';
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
import type { CompleteWorkoutInput, Exercise, WorkoutCompleted } from '@/types/api';
import { ExercisePicker } from './ExercisePicker';
import { ExerciseDetailsSheet } from './ExerciseDetailsSheet';
import { ExerciseThumb } from './ExerciseRow';

function isBodyweight(exercise: Exercise) {
  return exercise.equipmentType.toLowerCase().includes('corporal') || exercise.equipmentType.toLowerCase() === 'body weight';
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
  const complete = useCompleteWorkout();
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
          setDraft(saved.draft);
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
              sets: Array.from({ length: e.sets }, () => ({
                reps: e.reps,
                weightKg: e.weightKg ?? (isBodyweight(e.exercise) ? me?.weightKg ?? null : null),
                done: false,
              })),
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
    const sets = draft.blocks.flatMap((block) =>
      block.sets.flatMap((set, index) =>
        set.done && (set.reps ?? 0) > 0
          ? [{ exerciseId: block.exercise.id, setNumber: index + 1, reps: set.reps ?? 0, weightKg: set.weightKg ?? 0 }]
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

  return (
    <div className="pb-10">
      <BackBar right={<button type="button" disabled={discarding} onClick={() => void discard()} className="text-sm text-muted hover:text-danger disabled:opacity-50">{discarding ? 'Descartando...' : 'Descartar'}</button>} />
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
              </div>
              <button onClick={() => update((d) => ({ ...d, blocks: d.blocks.filter((_, i) => i !== bi) }))} className="text-subtle hover:text-danger" aria-label="Quitar ejercicio">
                <X className="size-5" />
              </button>
            </div>
            {!b.exercise.available && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-warn-soft px-3 py-2 text-xs text-warn">
                <span>{b.exercise.equipmentCode} no disponible</span>
                {b.exercise.alternativeId && (
                  <button
                    className="flex items-center gap-1 font-semibold"
                    onClick={() =>
                      update((d) => {
                        d.blocks[bi].exercise = { ...b.exercise, id: b.exercise.alternativeId!, name: b.exercise.alternativeName!, available: true, equipmentCode: null };
                        return d;
                      })
                    }
                  >
                    <Repeat className="size-3.5" /> Usar {b.exercise.alternativeName?.toLowerCase()}
                  </button>
                )}
              </div>
            )}
            <div className="mt-3 grid grid-cols-[28px_minmax(0,1fr)_minmax(0,1fr)_44px] items-center gap-2 text-[11px] text-subtle">
              <span>Serie</span>
              <span className="text-center">{isBodyweight(b.exercise) ? 'Kg efectivos' : 'Kg'}</span>
              <span className="text-center">Reps</span>
              <span />
            </div>
            {b.sets.map((s, si) => (
              <div key={si} className={cx('mt-2 grid grid-cols-[28px_minmax(0,1fr)_minmax(0,1fr)_44px] items-center gap-2 rounded-xl transition', s.done && 'bg-brand-soft/60')}>
                <span className="text-center text-sm font-semibold text-muted">{si + 1}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  value={s.weightKg ?? ''}
                  onChange={(e) => setField(bi, si, { weightKg: e.target.value === '' ? null : Number(e.target.value) })}
                  className="h-11 w-full min-w-0 rounded-lg border border-line bg-surface-2 text-center font-semibold outline-none focus:border-brand"
                  placeholder="0"
                />
                <input
                  type="number"
                  inputMode="numeric"
                  value={s.reps ?? ''}
                  onChange={(e) => setField(bi, si, { reps: e.target.value === '' ? null : Number(e.target.value) })}
                  className="h-11 w-full min-w-0 rounded-lg border border-line bg-surface-2 text-center font-semibold outline-none focus:border-brand"
                  placeholder="0"
                />
                <button
                  onClick={() => setField(bi, si, { done: !s.done })}
                  className={cx('grid h-11 place-items-center rounded-lg transition', s.done ? 'bg-brand text-white' : 'bg-surface-3 text-subtle')}
                  aria-label="Serie completada"
                >
                  <Check className="size-5" strokeWidth={3} />
                </button>
              </div>
            ))}
            {isBodyweight(b.exercise) && (
              <p className="mt-2 text-[11px] text-subtle">Se propone tu peso corporal. Ajusta los kg si usas asistencia o carga externa.</p>
            )}
            {advice && (
              <div className="mt-3 rounded-xl border border-brand/30 bg-brand-soft/30 p-3">
                <div className="text-xs font-semibold text-[#ff8a80]">Sobrecarga progresiva</div>
                <p className="mt-1 text-xs text-muted">
                  Última vez ({new Date(advice.previousAt).toLocaleDateString('es-CO')}):{' '}
                  {advice.previousSets.map((set) => `${fmtKg(set.weightKg, 1)} × ${set.reps}`).join(' · ')}
                </p>
                <p className="mt-1 text-xs text-subtle">{advice.recommendation}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">
                    Objetivo: {fmtKg(advice.suggestedWeightKg, 1)} × {advice.suggestedReps}
                  </span>
                  <button
                    className="shrink-0 rounded-lg bg-surface-3 px-3 py-2 text-xs font-semibold"
                    onClick={() => update((d) => {
                      d.blocks[bi].sets = d.blocks[bi].sets.map((set) => ({
                        ...set, weightKg: advice.suggestedWeightKg, reps: advice.suggestedReps,
                      }));
                      return d;
                    })}
                  >
                    Usar objetivo
                  </button>
                </div>
              </div>
            )}
            <button
              onClick={() =>
                update((d) => {
                  const last = d.blocks[bi].sets.at(-1);
                  d.blocks[bi].sets.push({ reps: last?.reps ?? 10, weightKg: last?.weightKg ?? null, done: false });
                  return d;
                })
              }
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold text-[#ff6f61] hover:bg-surface-2"
            >
              <Plus className="size-4" /> Añadir serie
            </button>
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
        onClose={() => setPicker(false)}
        excludedExerciseIds={exerciseIds}
        onPick={(e) => update((d) => ({
          ...d,
          blocks: [...d.blocks, {
            key: `${e.id}-${Date.now()}`,
            exercise: e,
            sets: [{ reps: 10, weightKg: isBodyweight(e) ? me?.weightKg ?? null : null, done: false }],
          }],
        }))}
      />

      <ExerciseDetailsSheet exerciseId={detailExerciseId} onClose={() => setDetailExerciseId(null)} />

      <Sheet open={!!result} onClose={() => navigate('/')}>
        {result && <CompletionSummary result={result} onDone={() => navigate('/')} />}
      </Sheet>

      <Sheet open={queuedOffline} onClose={() => navigate('/train')}>
        <div className="py-5 text-center">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand-soft text-brand">
            <Check className="size-8" />
          </div>
          <h2 className="display mt-4 text-3xl">Entrenamiento guardado</h2>
          <p className="mt-2 text-sm text-muted">
            Si cierras la app, se sincronizará cuando vuelvas a abrir BerserkGym con conexión. No cierres sesión antes de que termine.
          </p>
          <Button block className="mt-5" onClick={() => navigate('/train')}>Continuar</Button>
        </div>
      </Sheet>
    </div>
  );
}

/** Resumen tras completar (CU-02 paso 6): XP, racha, rangos subidos, récord y retos. */
function CompletionSummary({ result, onDone }: { result: WorkoutCompleted; onDone: () => void }) {
  return (
    <div className="py-4 text-center">
      <div className="animate-pop mx-auto grid size-20 place-items-center rounded-3xl bg-gold-soft text-gold shadow-[var(--shadow-gold)]">
        <Trophy className="size-10" />
      </div>
      <h2 className="display mt-5 text-[40px]">Victoria registrada.</h2>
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
      <Button block className="mt-6" onClick={onDone}>
        Volver al Inicio
      </Button>
    </div>
  );
}
