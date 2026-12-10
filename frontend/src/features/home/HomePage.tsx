import { AlertCircle, ArrowUpRight, CalendarDays, CheckCircle2, ChevronRight, Clock, Flame, Play, QrCode, Quote, RotateCcw } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAccessMode, useHome, useWorkoutHistory } from '@/api/hooks';
import { AppHeader } from '@/components/layout/AppHeader';
import { NotificationsButton } from '@/components/NotificationsButton';
import { LevelCard, RoutinePhotoCard, StreakWeek } from '@/components/gamification';
import { Button, cx, EmptyState, ErrorBox, Spinner } from '@/components/ui';
import { useAuth } from '@/lib/auth-store';
import { apiError } from '@/lib/api';
import { fmtDate, fmtDayHeader, fmtKg } from '@/lib/format';
import { getActiveWorkoutDrafts } from '@/lib/offline-storage';
import type { SubscriptionView } from '@/types/api';
import { WeeklyTrainingSchedule } from '@/features/training/WeeklyTrainingSchedule';

/** RF-04: barra inteligente de suscripción (al día / por vencer / vencida). */
function SubscriptionBar({ sub, onClick }: { sub: SubscriptionView; onClick: () => void }) {
  const styles = {
    ACTIVE: { box: 'bg-surface border-line', icon: <CheckCircle2 className="size-5 text-muted" />, title: 'Suscripción al día', tone: 'text-ink', trail: <ChevronRight className="size-5 text-subtle" /> },
    EXPIRING: { box: 'bg-warn-soft border-warn/20', icon: <Clock className="size-5 text-warn" />, title: sub.message, tone: 'text-warn', trail: <ArrowUpRight className="size-5 text-warn" /> },
    EXPIRED: { box: 'bg-danger-soft border-danger/25', icon: <AlertCircle className="size-5 text-danger" />, title: 'Tu suscripción ha vencido', tone: 'text-danger', trail: <ArrowUpRight className="size-5 text-danger" /> },
  }[sub.status];
  const detail =
    sub.status === 'ACTIVE'
      ? `Vigente hasta el ${fmtDate(sub.expiresAt, { day: 'numeric', month: 'short', year: 'numeric' })}`
      : sub.status === 'EXPIRING'
        ? `Hasta el ${fmtDate(sub.expiresAt, { day: 'numeric', month: 'short' })} · Renovar ahora`
        : 'Sin acceso al gimnasio · Renovar en recepción';
  return (
    <button onClick={onClick} className={cx('flex w-full items-center gap-4 rounded-2xl border px-5 py-4 text-left transition active:scale-[0.99]', styles.box)}>
      {styles.icon}
      <div className="min-w-0 flex-1">
        <div className={cx('font-semibold', styles.tone)}>{styles.title}</div>
        <div className={cx('text-sm', sub.status === 'ACTIVE' ? 'text-muted' : styles.tone, 'opacity-80')}>{detail}</div>
      </div>
      {styles.trail}
    </button>
  );
}

export default function HomePage() {
  const { data, isLoading, error } = useHome();
  const accessMode = useAccessMode();
  const userId = useAuth((state) => state.user?.id);
  const history = useWorkoutHistory(0, 3);
  const draftQuery = useQuery({
    queryKey: ['active-workout-drafts', userId],
    queryFn: () => getActiveWorkoutDrafts(userId!),
    enabled: !!userId,
    refetchOnWindowFocus: true,
  });
  const navigate = useNavigate();
  const scroller = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);

  const drafts = draftQuery.data ?? [];
  const activeDraft = drafts[drafts.length - 1];
  const recentWorkouts = history.data ?? [];
  const recentVolume = recentWorkouts.reduce((total, workout) => total + workout.totalVolumeKg, 0);

  if (isLoading && !data && navigator.onLine) return <Spinner />;
  if (!data) {
    return (
      <div>
        <AppHeader sticky action={<NotificationsButton />} />
        {error ? (
          <ErrorBox message={`No se pudo cargar el inicio: ${apiError(error).message}`} />
        ) : (
          <div className="card mt-3 p-4 text-sm text-muted" role="status">
            Sin conexión. Puedes continuar una sesión guardada o empezar un entrenamiento libre.
          </div>
        )}
        <div className="mt-4 space-y-3">
          {activeDraft && (
            <Button
              block
              icon={<RotateCcw className="size-4" />}
              onClick={() => navigate(`/train/session${activeDraft.routineId ? `?routine=${activeDraft.routineId}` : ''}`)}
            >
              Continuar sesión guardada: {activeDraft.draft.title}
            </Button>
          )}
          <Button
            block
            variant={activeDraft ? 'secondary' : 'primary'}
            icon={<Play className="size-4" />}
            onClick={() => navigate('/train/session')}
          >
            Empezar entrenamiento libre
          </Button>
          {draftQuery.error && <ErrorBox message={`No se pudieron leer las sesiones guardadas: ${apiError(draftQuery.error).message}`} />}
        </div>
        <WeeklyTrainingSchedule />
      </div>
    );
  }

  const expired = data.subscription.status === 'EXPIRED';
  const firstName = data.user.nickname.split(' ')[0];

  return (
    <div>
      <AppHeader
        sticky
        action={
          <NotificationsButton />
        }
      />

      <SubscriptionBar sub={data.subscription} onClick={() => navigate('/pass')} />
      <Button
        variant="secondary"
        block
        className="mt-3"
        icon={<QrCode className={cx('size-5', expired && accessMode.data === 'PERSONAL_USER' && 'opacity-50')} />}
        onClick={() => navigate('/pass')}
      >
        {accessMode.data === 'STATIC_VENUE'
          ? 'Escanear QR de recepción'
          : accessMode.data === 'PERSONAL_USER' ? 'Mostrar mi pase' : 'Pase de ingreso'}
      </Button>

      <div className="mt-6 animate-fade-up">
        <div className="text-xs font-semibold tracking-wider text-muted">{fmtDayHeader(data.today)}</div>
        <h1 className="display mt-2 text-[44px]">A por más, {firstName}.</h1>
      </div>
      <section className="card mt-4 flex items-start gap-3 border-brand/20 p-4">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
          <Quote className="size-5" />
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">Frase motivacional</div>
          <p className="mt-1 text-[15px] font-medium leading-relaxed text-ink">{data.motivationalMessage}</p>
        </div>
      </section>

      {activeDraft && (
        <section className="card mt-6 border-brand/30 p-4" aria-label="Sesión pendiente">
          <div className="flex items-start gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
              <RotateCcw className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold">Tienes una sesión sin terminar</h2>
              <p className="mt-1 text-sm text-muted">
                {activeDraft.draft.title} · Guardada {fmtDate(activeDraft.updatedAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
          <Button
            block
            className="mt-3"
            icon={<Play className="size-4" />}
            onClick={() => navigate(`/train/session${activeDraft.routineId ? `?routine=${activeDraft.routineId}` : ''}`)}
          >
            Continuar entrenamiento
          </Button>
        </section>
      )}

      <WeeklyTrainingSchedule />

      <section className="mt-8" aria-labelledby="recent-activity-title">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 id="recent-activity-title" className="display text-[26px]">Actividad reciente</h2>
            <p className="text-xs text-muted">
              {recentWorkouts.length
                ? `Últimos ${recentWorkouts.length} · ${fmtKg(recentVolume)} de volumen`
                : 'Tus últimas sesiones aparecerán aquí'}
            </p>
          </div>
          {recentWorkouts.length > 0 && (
            <button type="button" className="min-h-11 px-2 text-sm font-semibold text-brand" onClick={() => navigate('/profile')}>
              Ver historial
            </button>
          )}
        </div>
        {history.isLoading ? (
          <div className="mt-3 rounded-xl bg-surface-2 p-4 text-sm text-muted" role="status">Cargando actividad reciente…</div>
        ) : history.error ? (
          <div className="mt-3"><ErrorBox message={`No se pudo cargar la actividad reciente: ${apiError(history.error).message}`} /></div>
        ) : recentWorkouts.length ? (
          <div className="mt-3 divide-y divide-divider rounded-2xl border border-line bg-surface px-4">
            {recentWorkouts.map((workout) => (
              <div key={workout.id} className="flex min-h-16 items-center gap-3 py-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-muted">
                  <CalendarDays className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{workout.title}</div>
                  <div className="mt-1 text-xs text-muted">
                    {fmtDate(workout.finishedAt, { day: 'numeric', month: 'short' })} · {workout.durationMin} min · {workout.exerciseCount} ejercicios
                  </div>
                </div>
                <span className="shrink-0 text-xs text-muted">{fmtKg(workout.totalVolumeKg)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-3 rounded-xl bg-surface-2 p-4 text-sm text-muted">
            Aún no hay entrenamientos completados. Empieza una sesión y aquí podrás seguir tu actividad.
          </div>
        )}
      </section>

      <div className="mt-8 flex items-end justify-between">
        <div>
          <h2 className="display text-[28px]">Entrenamientos</h2>
          <p className="text-xs text-muted">Predeterminados · Por tu gimnasio</p>
        </div>
        {data.featured.length > 0 && (
          <span className="text-xs text-muted">
            {String(slide + 1).padStart(2, '0')} / {String(data.featured.length).padStart(2, '0')}
          </span>
        )}
      </div>
      {data.featured.length === 0 ? (
        <div className="mt-3">
          <EmptyState title="Sin entrenamientos destacados" text="Tu gimnasio publicará aquí rutinas generales." />
        </div>
      ) : (
        <div
          ref={scroller}
          onScroll={(e) => {
            const el = e.currentTarget;
            setSlide(Math.round(el.scrollLeft / (el.firstElementChild?.clientWidth ?? 1)));
          }}
          className="no-scrollbar -mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 sm:mx-0 sm:px-0"
        >
          {data.featured.map((r) => (
            <RoutinePhotoCard key={r.id} routine={r} className="w-[85%] shrink-0 snap-start sm:w-[calc(50%-6px)]" />
          ))}
        </div>
      )}

      <button onClick={() => navigate('/community?tab=competition&board=STREAK')} className="card mt-6 block w-full p-5 text-left">
        <div className="flex items-center gap-4">
          <div className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
            <Flame className="size-6" />
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Racha actual</div>
            <div className="text-2xl font-bold">
              {data.streak.current} {data.streak.current === 1 ? 'día imparable' : 'días imparables'}
            </div>
          </div>
        </div>
        <StreakWeek week={data.week} />
      </button>

      <button onClick={() => navigate('/ranks')} className="mt-4 block w-full text-left">
        <LevelCard level={data.level} />
      </button>
    </div>
  );
}
