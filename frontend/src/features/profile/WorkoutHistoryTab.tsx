import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePublicWorkoutHistory, useWorkoutDetail, useWorkoutHistory, useMe } from '@/api/hooks';
import { BodyMap, muscleVisibleOnSide } from '@/components/BodyMap';
import { Button, EmptyState, ErrorBox, Spinner, cx } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtDate, fmtKg } from '@/lib/format';
import { MUSCLE_LABEL } from '@/lib/labels';
import { shortSetType } from '@/features/training/set-types';
import type { WorkoutSummary } from '@/types/api';

const noop = () => {};
const PAGE_SIZE = 20;

export function WorkoutHistoryTab({ profileId, sex }: { profileId?: number; sex?: 'M' | 'F' | null }) {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [loaded, setLoaded] = useState<WorkoutSummary[]>([]);
  const ownHistory = useWorkoutHistory(page, PAGE_SIZE, profileId === undefined);
  const publicHistory = usePublicWorkoutHistory(profileId, page, PAGE_SIZE);
  const me = useMe(profileId === undefined);
  const history = profileId === undefined ? ownHistory : publicHistory;

  useEffect(() => {
    setPage(0);
    setLoaded([]);
  }, [profileId]);

  useEffect(() => {
    if (history.data) {
      setLoaded((previous) => page === 0 ? history.data! : [...previous, ...history.data!]);
    }
  }, [history.data, page]);

  if (history.isLoading && loaded.length === 0) return <Spinner className="py-10" />;
  if (history.error) return <ErrorBox message={apiError(history.error).message} />;
  if (!loaded.length && page === 0) {
    return (
      <EmptyState
        title="Aún no hay entrenamientos"
        text="Cuando completes una sesión, aquí verás la fecha, los músculos trabajados y cada ejercicio."
        action={profileId === undefined ? <Button onClick={() => navigate('/train')}>Empezar entrenamiento</Button> : undefined}
      />
    );
  }

  return (
    <div className="space-y-3">
      {loaded.map((workout) => (
        <WorkoutHistoryCard
          key={workout.id}
          workout={workout}
          profileId={profileId}
          sex={sex ?? me.data?.strengthReferenceSex ?? 'M'}
        />
      ))}
      {history.data?.length === PAGE_SIZE && (
        <button
          type="button"
          disabled={history.isLoading}
          className="w-full rounded-xl border border-line bg-surface py-3 text-sm font-semibold text-muted hover:text-ink"
          onClick={() => setPage((current) => current + 1)}
        >
          {history.isLoading ? 'Cargando…' : 'Ver entrenamientos anteriores'}
        </button>
      )}
    </div>
  );
}

function WorkoutHistoryCard({
  workout,
  profileId,
  sex,
}: {
  workout: WorkoutSummary;
  profileId?: number;
  sex: 'M' | 'F';
}) {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<'front' | 'back'>('front');
  const detail = useWorkoutDetail(open ? workout.id : undefined, profileId);
  const muscles = [...new Set(detail.data?.exercises.map((exercise) => exercise.muscleGroup)
    .filter((muscle) => muscle !== 'CARDIO') ?? [])];

  return (
    <article className="card overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-3 p-4 text-left"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-[#ff6f61]">
          <span className="text-center text-xs font-bold">{fmtDate(workout.finishedAt, { day: 'numeric', month: 'short' })}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{workout.title}</span>
          <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
            <span>{workout.durationMin} min</span>
            <span>{workout.exerciseCount} ejercicios</span>
            <span>{fmtKg(workout.totalVolumeKg)} volumen</span>
          </span>
        </span>
        <span className={cx('text-xl text-muted transition-transform', open && 'rotate-180')}>⌄</span>
      </button>

      {open && (
        <div className="border-t border-divider p-3 sm:p-4">
          {detail.isLoading ? <Spinner className="py-5" /> : null}
          {detail.error ? <ErrorBox message={apiError(detail.error).message} /> : null}
          {detail.data && (
            <div className="space-y-3">
              {workout.note && <p className="text-sm text-muted">{workout.note}</p>}
              {!!muscles.length && (
                <details className="group rounded-xl border border-line bg-surface-2">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 p-3 [&::-webkit-details-marker]:hidden">
                    <span className="text-sm font-semibold">Músculos trabajados ({muscles.length})</span>
                    <span className="text-xs text-muted transition-transform group-open:rotate-180">⌄</span>
                    <span className="flex w-full flex-wrap gap-1.5">
                      {muscles.map((muscle) => (
                        <span key={muscle} className="rounded-full bg-surface px-2 py-1 text-[10px] leading-tight text-muted">
                          {MUSCLE_LABEL[muscle]}
                        </span>
                      ))}
                    </span>
                  </summary>
                  <div className="border-t border-divider p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-muted">Mapa muscular</h3>
                      <div className="flex items-center gap-1 rounded-lg bg-surface p-0.5">
                        {(['front', 'back'] as const).map((bodySide) => {
                          const hasOppositeOnly = muscles.some((muscle) =>
                            muscleVisibleOnSide(muscle, bodySide === 'front' ? 'back' : 'front')
                            && !muscleVisibleOnSide(muscle, bodySide),
                          );
                          return (
                            <button
                              key={bodySide}
                              type="button"
                              onClick={() => setSide(bodySide)}
                              aria-pressed={side === bodySide}
                              className={cx('relative min-h-8 rounded-md px-2 text-[10px] font-semibold', side === bodySide ? 'bg-surface-3 text-ink' : 'text-muted')}
                            >
                              {bodySide === 'front' ? 'Frente' : 'Espalda'}
                              {hasOppositeOnly && <span className="absolute right-0.5 top-0.5 size-1 rounded-full bg-brand" aria-label="Hay músculos en la vista opuesta" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="mx-auto max-w-[220px]">
                      <BodyMap
                        ranks={[]}
                        side={side}
                        sex={sex}
                        activeMuscle={null}
                        onActiveMuscleChange={noop}
                        onMuscleClick={noop}
                        highlightedMuscles={muscles}
                        compact
                        compactTall
                      />
                    </div>
                  </div>
                </details>
              )}
              <details open className="min-w-0">
                <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 font-semibold [&::-webkit-details-marker]:hidden">
                  <span className="text-sm">Ejercicios realizados</span>
                  <span className="text-xs font-normal text-muted">{detail.data.exercises.length} ejercicios · toca uno para ver series</span>
                </summary>
                <div className="mt-2 space-y-1.5">
                  {detail.data.exercises.map((exercise) => {
                    const totalReps = exercise.sets.reduce((sum, set) => sum + set.reps, 0);
                    const maxWeight = Math.max(0, ...exercise.sets.map((set) => set.weightKg));
                    return (
                      <details key={exercise.exerciseId} className="group rounded-xl border border-line bg-surface-2">
                        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 py-2 [&::-webkit-details-marker]:hidden">
                          <span className="min-w-0 flex-1 text-sm font-medium leading-tight">{exercise.name}</span>
                          <span className="shrink-0 text-right text-[10px] tabular-nums text-muted">
                            {exercise.sets.length} series · {totalReps} reps{maxWeight > 0 ? ` · máx. ${fmtKg(maxWeight)}` : ''}
                          </span>
                          <span className="text-xs text-muted transition-transform group-open:rotate-180">⌄</span>
                        </summary>
                        <div className="flex flex-wrap gap-1.5 border-t border-divider p-2.5">
                          {exercise.sets.map((set) => (
                            <span key={set.setNumber} className="rounded-lg bg-surface px-2 py-1.5 text-[10px] tabular-nums text-muted">
                              <span className="font-semibold text-ink">{set.setNumber}</span>
                              {' · '}{shortSetType(set.setType)}{' · '}{set.reps} reps{' · '}{fmtKg(set.weightKg)}
                            </span>
                          ))}
                        </div>
                      </details>
                    );
                  })}
                </div>
              </details>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
