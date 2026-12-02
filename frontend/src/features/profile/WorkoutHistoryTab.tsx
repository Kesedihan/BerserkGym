import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePublicWorkoutHistory, useWorkoutDetail, useWorkoutHistory, useMe } from '@/api/hooks';
import { BodyMap } from '@/components/BodyMap';
import { Button, EmptyState, ErrorBox, Segmented, Spinner, cx } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtDate, fmtKg } from '@/lib/format';
import { MUSCLE_LABEL } from '@/lib/labels';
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
          <span className="mt-0.5 block text-xs text-muted">
            {fmtDate(workout.finishedAt)} · {workout.exerciseCount} ejercicios · {workout.durationMin} min
          </span>
        </span>
        <span className={cx('text-xl text-muted transition-transform', open && 'rotate-180')}>⌄</span>
      </button>

      {open && (
        <div className="border-t border-divider p-4">
          {detail.isLoading ? <Spinner className="py-5" /> : null}
          {detail.error ? <ErrorBox message={apiError(detail.error).message} /> : null}
          {detail.data && (
            <div className="space-y-4">
              {workout.note && <p className="text-sm text-muted">{workout.note}</p>}
              {!!muscles.length && (
                <section>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">Músculos trabajados</h3>
                    <Segmented
                      size="sm"
                      value={side}
                      onChange={setSide}
                      options={[
                        { value: 'front', label: 'Frente' },
                        { value: 'back', label: 'Espalda' },
                      ]}
                    />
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
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {muscles.map((muscle) => (
                      <span key={muscle} className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] text-muted">
                        {MUSCLE_LABEL[muscle]}
                      </span>
                    ))}
                  </div>
                </section>
              )}
              <section>
                <h3 className="mb-2 text-sm font-semibold">Ejercicios realizados</h3>
                <div className="divide-y divide-divider rounded-xl border border-line">
                  {detail.data.exercises.map((exercise) => (
                    <div key={exercise.exerciseId} className="px-3 py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-medium">{exercise.name}</span>
                        <span className="shrink-0 text-[11px] text-muted">{MUSCLE_LABEL[exercise.muscleGroup]}</span>
                      </div>
                      <p className="mt-1 text-xs text-subtle">
                        {exercise.sets.map((set) => `${set.reps} rep${set.reps === 1 ? '' : 's'}${set.weightKg > 0 ? ` · ${fmtKg(set.weightKg)}` : ''}`).join('  /  ')}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
