import { ArrowRight, BadgeCheck, Lock, MessageSquare, UserRound } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCoach } from '@/api/hooks';
import { Avatar, Badge, Button, cx, EmptyState, ErrorBox, ProgressBar, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtDate, fmtKg } from '@/lib/format';
import { DAY_LETTER, DAYS } from '@/lib/labels';
import { useAuth } from '@/lib/auth-store';

/** HU-05: rutinas personalizadas que el entrenador asignó al atleta. */
export function CoachTab() {
  const { data, isLoading, error } = useCoach();
  const navigate = useNavigate();
  const location = useLocation();
  const me = useAuth((s) => s.user);

  if (isLoading) return <Spinner />;
  if (error && !data) return <ErrorBox message={apiError(error).message} />;
  if (!data || (!data.plan && !data.routines.length)) {
    return (
      <EmptyState
        icon={<UserRound className="size-6" />}
        title="Aún no tienes un plan personalizado"
        text="Pide en recepción una asesoría: tu entrenador publicará aquí tus rutinas, días y cargas."
      />
    );
  }

  const { plan, today, coach } = data;
  const schedule = DAYS.flatMap((d) => data.routines.filter((r) => r.scheduleDays.includes(d)).map((r) => ({ day: d, routine: r })));
  const firstName = me?.nickname.split(' ')[0];

  return (
    <div className="space-y-4">
      {coach && (
        <div className="card flex items-center gap-4 p-4">
          <Avatar initials={coach.initials} url={coach.avatarUrl} />
          <div className="flex-1">
            <div className="font-semibold">{coach.fullName}</div>
            <div className="text-sm text-muted">Entrenador · Administración BerserkGym</div>
          </div>
          <BadgeCheck className="size-6 text-brand" />
        </div>
      )}

      {plan && (
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <Badge tone="brand">
              <Lock className="size-3" /> Exclusivo para {firstName}
            </Badge>
            <span className="text-xs text-muted">
              {fmtDate(plan.startDate, { day: 'numeric' })}–{fmtDate(plan.endDate, { day: 'numeric', month: 'short' })}
            </span>
          </div>
          <h2 className="display mt-4 text-[34px]">{plan.name}</h2>
          {plan.objective && <p className="mt-1 text-sm text-muted">{plan.objective}</p>}
          <div className="mt-5 flex justify-between text-sm">
            <span>
              Semana {plan.currentWeek} de {plan.totalWeeks}
            </span>
            <span className="text-muted">
              {plan.sessionsDone} / {plan.sessionsTotal} sesiones
            </span>
          </div>
          <ProgressBar className="mt-2" value={(plan.sessionsDone / Math.max(1, plan.sessionsTotal)) * 100} />
          {schedule.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {schedule.map(({ day, routine }) => (
                <span
                  key={day + routine.id}
                  className={cx(
                    'truncate rounded-lg px-2 py-2 text-center text-xs',
                    day === data.todayDay ? 'bg-brand-soft text-[#ff8a80]' : 'bg-surface-2 text-muted',
                  )}
                >
                  {DAY_LETTER[day]} · {routine.category ?? routine.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {today && (
        <>
          <div className="flex items-end justify-between pt-4">
            <h2 className="display text-[26px]">
              {today.routine.scheduleDays.includes(data.todayDay) ? 'Hoy' : 'Próxima'} · {today.routine.name}
            </h2>
            <span className="pb-1 text-xs text-muted">
              {today.routine.durationMin} min · {today.exercises.length} ejercicios
            </span>
          </div>
          <div className="card p-4">
            <ul className="divide-y divide-divider">
              {today.exercises.slice(0, 3).map((e) => (
                <li key={e.id} className="flex justify-between gap-3 py-3 text-sm">
                  <span className={cx(!e.exercise.available && 'text-warn')}>{e.exercise.name}</span>
                  <span className="shrink-0 text-muted">
                    {e.sets} × {e.reps}
                    {e.weightKg ? ` · ${fmtKg(e.weightKg)}` : ''}
                  </span>
                </li>
              ))}
              {today.exercises.length > 3 && (
                <li className="py-3 text-sm text-muted">+ {today.exercises.length - 3} ejercicios más</li>
              )}
            </ul>
            <Button block className="mt-3" icon={<ArrowRight className="size-4" />} onClick={() => navigate(`/train/routines/${today.routine.id}`, { state: { returnTo: `${location.pathname}${location.search}${location.hash}` } })}>
              Ver mi sesión de hoy
            </Button>
          </div>
        </>
      )}

      {data.latestNote && (
        <div className="flex gap-3 px-1 text-sm text-muted">
          <MessageSquare className="mt-0.5 size-5 shrink-0 text-brand" />
          <p>
            «{data.latestNote}» — {coach?.fullName.split(' ')[0]}
          </p>
        </div>
      )}
    </div>
  );
}
