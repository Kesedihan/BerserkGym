import { CalendarDays, Play } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCoach, useMyRoutines } from '@/api/hooks';
import { Button, cx, ErrorBox, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { DAY_LETTER, DAYS, DAY_SHORT, jsDayToDow } from '@/lib/labels';
import type { DayOfWeek, RoutineSummary } from '@/types/api';

type ScheduledRoutine = {
  routine: RoutineSummary;
  source: 'PERSONAL' | 'COACH';
};

export function WeeklyTrainingSchedule() {
  const navigate = useNavigate();
  const myRoutines = useMyRoutines();
  const coach = useCoach();
  const today = jsDayToDow(new Date().getDay());
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(today);
  const personal = myRoutines.data ?? [];
  const assigned = coach.data?.routines ?? [];
  const unassignedCoachRoutines = assigned.filter((routine) => routine.scheduleDays.length === 0);
  const schedule = (day: DayOfWeek): ScheduledRoutine[] => [
    ...personal
      .filter((routine) => routine.scheduleDays.includes(day))
      .map((routine) => ({ routine, source: 'PERSONAL' as const })),
    ...assigned
      .filter((routine) => routine.scheduleDays.includes(day))
      .map((routine) => ({ routine, source: 'COACH' as const })),
  ];
  const selectedRoutines = schedule(selectedDay);
  const unscheduledCount = personal.filter((routine) => routine.scheduleDays.length === 0).length;
  const hasLoadError = (!myRoutines.data && myRoutines.error) || (!coach.data && coach.error);

  if (myRoutines.isLoading && coach.isLoading && !myRoutines.data && !coach.data) {
    return <Spinner className="py-6" />;
  }

  return (
    <section className="card mt-6 p-4" aria-labelledby="weekly-training-title">
      <div className="flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
          <CalendarDays className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="weekly-training-title" className="font-semibold">Tu semana de entrenamiento</h2>
          <p className="mt-1 text-sm text-muted">Rutinas propias y asignadas, en un solo calendario.</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5" role="group" aria-label="Seleccionar día de entrenamiento">
        {DAYS.map((day) => {
          const count = schedule(day).length;
          const selected = selectedDay === day;
          const isToday = today === day;
          return (
            <button
              key={day}
              type="button"
              aria-pressed={selected}
              aria-label={`${DAY_SHORT[day]}${isToday ? ', hoy' : ''}${count ? `, ${count} rutinas` : ', sin rutinas'}`}
              onClick={() => setSelectedDay(day)}
              className={cx(
                'flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border text-xs font-semibold transition',
                selected ? 'border-brand bg-brand text-white' : 'border-line bg-surface-2 text-muted hover:border-brand/50',
                isToday && !selected && 'border-brand/50 text-brand',
              )}
            >
              <span>{DAY_LETTER[day]}</span>
              <span className={cx('text-[10px]', selected ? 'text-white/80' : 'text-subtle')}>
                {count ? count : isToday ? 'Hoy' : '—'}
              </span>
            </button>
          );
        })}
      </div>

      {hasLoadError && (
        <div className="mt-3">
          <ErrorBox
            message={[
              !myRoutines.data && myRoutines.error ? `Rutinas propias: ${apiError(myRoutines.error).message}` : null,
              !coach.data && coach.error ? `Rutinas asignadas: ${apiError(coach.error).message}` : null,
            ].filter(Boolean).join(' ')}
          />
        </div>
      )}

      <div className="mt-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">{DAY_SHORT[selectedDay]}{selectedDay === today ? ' · Hoy' : ''}</h3>
          <span className="text-xs text-muted">
            {selectedRoutines.length
              ? `${selectedRoutines.length} ${selectedRoutines.length === 1 ? 'rutina' : 'rutinas'}`
              : 'Día libre'}
          </span>
        </div>

        {selectedRoutines.length ? (
          <div className="mt-2 space-y-2">
            {selectedRoutines.length > 1 && (
              <p className="rounded-lg bg-warn-soft px-3 py-2 text-xs text-warn">
                Hay varias rutinas este día. Elige cuál quieres comenzar; las demás no se modificarán.
              </p>
            )}
            {selectedRoutines.map(({ routine, source }) => (
              <article key={`${source}-${routine.id}`} className="rounded-xl border border-line bg-surface-2 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                      {source === 'COACH' ? 'Asignada por entrenador' : 'Mi rutina'}
                    </div>
                    <div className="mt-1 break-words font-semibold">{routine.name}</div>
                    <div className="mt-1 text-xs text-muted">
                      {routine.exerciseCount} ejercicios · {routine.durationMin ?? '—'} min
                    </div>
                  </div>
                  <Button
                    size="md"
                    variant="secondary"
                    icon={<Play className="size-4" />}
                    aria-label={`Empezar ${routine.name}`}
                    onClick={() => navigate(`/train/session?routine=${routine.id}`)}
                  >
                    Empezar
                  </Button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-2 rounded-xl bg-surface-2 p-3 text-sm text-muted">
            {selectedDay === today ? 'Hoy no tienes una rutina programada.' : 'No tienes rutinas programadas para este día.'}
            {unscheduledCount > 0 && (
              <span className="mt-1 block">
                Tienes {unscheduledCount} {unscheduledCount === 1 ? 'rutina propia sin programar' : 'rutinas propias sin programar'}.
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {selectedRoutines.length === 0 && (
          <Button
            size="md"
            variant="secondary"
            icon={<Play className="size-4" />}
            onClick={() => navigate('/train/session')}
          >
            Entrenamiento libre
          </Button>
        )}
        {unscheduledCount > 0 && (
          <Button size="md" variant="secondary" onClick={() => navigate('/train?tab=mine')}>
            Programar mis rutinas
          </Button>
        )}
      </div>

      {unassignedCoachRoutines.length > 0 && (
        <div className="mt-5 border-t border-divider pt-4">
          <h3 className="font-semibold">Rutinas del entrenador sin día asignado</h3>
          <p className="mt-1 text-xs text-muted">Puedes empezarlas aquí; el calendario no cambia la programación del entrenador.</p>
          <div className="mt-2 space-y-2">
            {unassignedCoachRoutines.map((routine) => (
              <div key={routine.id} className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 p-3">
                <span className="min-w-0 break-words text-sm font-medium">{routine.name}</span>
                <Button
                  size="md"
                  variant="secondary"
                  icon={<Play className="size-4" />}
                  aria-label={`Empezar ${routine.name}`}
                  onClick={() => navigate(`/train/session?routine=${routine.id}`)}
                >
                  Empezar
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
