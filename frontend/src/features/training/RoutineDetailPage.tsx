import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BookmarkPlus, Check, ChevronDown, Clock, ExternalLink, MessageSquare, Pencil, Play, Timer } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useRoutine } from '@/api/hooks';
import { BackBar } from '@/components/layout/AppHeader';
import { Badge, Button, cx, ErrorBox, PhotoBackdrop, Spinner } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { fmtKg } from '@/lib/format';
import { DAY_LETTER, LEVEL_LABEL, MUSCLE_LABEL } from '@/lib/labels';
import { shortSetType } from './set-types';
import type { RoutineDetail } from '@/types/api';
import { ExerciseThumb, MaintenanceNotice } from './ExerciseRow';

export default function RoutineDetailPage() {
  const id = Number(useParams().id);
  const { data, isLoading, error } = useRoutine(id);
  const me = useAuth((s) => s.user);
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const [expandedExercise, setExpandedExercise] = useState<number | null>(null);
  const save = useMutation({
    mutationFn: () => api.post<RoutineDetail>(`/routines/${id}/save`).then((r) => r.data),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['routines'] });
      navigate(`/train/routines/${r.routine.id}`, { replace: true, state: location.state });
    },
  });

  if (isLoading) return <Spinner />;
  if (error || !data) return <ErrorBox message={apiError(error).message} />;

  const r = data.routine;
  const mine = r.owner.id === me?.id && r.kind === 'PERSONAL';
  const badge = r.kind === 'TEMPLATE' ? 'Admin · BerserkGym' : r.kind === 'ASSIGNED' ? `Entrenador · ${r.owner.fullName}` : mine ? 'Tu rutina' : `Comunidad · ${r.owner.nickname}`;

  return (
    <div className="pb-8">
      <BackBar label="Rutina" fallbackTo="/train" />
      <div className="card relative overflow-hidden">
        <div className="relative h-52">
          <PhotoBackdrop url={r.imageUrl} seed={r.id} />
          <div className="relative flex h-full flex-col justify-between p-5">
            <Badge tone={r.kind === 'ASSIGNED' ? 'brand' : 'neutral'} className="w-fit bg-black/50 text-ink backdrop-blur">
              {badge}
            </Badge>
            <div>
              {r.category && <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">{r.category}</div>}
              <h1 className="display text-[40px]">{r.name}</h1>
              {r.description && <p className="text-sm text-muted">{r.description}</p>}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-divider p-4 text-sm text-muted">
          <span className="flex items-center gap-1.5">
            <Clock className="size-4" /> {r.durationMin} min
          </span>
          <span>{data.exercises.length} ejercicios</span>
          <span>{LEVEL_LABEL[r.level]}</span>
          {r.scheduleDays.length > 0 && <span>Días: {r.scheduleDays.map((d) => DAY_LETTER[d]).join(' · ')}</span>}
        </div>
      </div>

      {data.coachNote && (
        <div className="card mt-4 flex gap-3 border-brand/30 p-4 text-sm">
          <MessageSquare className="mt-0.5 size-5 shrink-0 text-brand" />
          <p className="text-muted">«{data.coachNote}»</p>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button className="col-span-2" icon={<Play className="size-4" />} onClick={() => navigate(`/train/session?routine=${r.id}`)}>
          Empezar entrenamiento
        </Button>
        {mine ? (
          <Button variant="secondary" size="md" className="col-span-2" icon={<Pencil className="size-4" />} onClick={() => navigate(`/train/routines/${r.id}/edit`, { state: location.state })}>
            Editar rutina
          </Button>
        ) : r.kind !== 'ASSIGNED' ? (
          <Button variant="secondary" size="md" className="col-span-2" loading={save.isPending} icon={save.isSuccess ? <Check className="size-4" /> : <BookmarkPlus className="size-4" />} onClick={() => save.mutate()}>
            Guardar en Mis Rutinas
          </Button>
        ) : null}
      </div>
      <ErrorBox message={save.error ? apiError(save.error).message : null} />

      <h2 className="display mb-3 mt-8 text-[26px]">Ejercicios</h2>
      <div className="space-y-3">
        {data.exercises.map((e, i) => (
          <div key={e.id} className={cx('card p-4', !e.exercise.available && 'border-warn/20')}>
            <div className="flex items-center gap-4">
              <span className="display w-6 text-xl text-subtle">{String(i + 1).padStart(2, '0')}</span>
              <ExerciseThumb exercise={e.exercise} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{e.exercise.name}</div>
                <div className="text-xs text-muted">
                  {MUSCLE_LABEL[e.exercise.muscleGroup]} · {e.exercise.equipmentType}
                </div>
              </div>
              <div className="text-right text-sm">
                <div className="font-semibold">
                  {e.sets} × {e.reps}
                </div>
                <div className="text-xs text-muted">
                  {e.weightKg != null && e.weightKg > 0 ? fmtKg(e.weightKg, 1) : 'Sin carga añadida'}
                </div>
                <div className="text-[10px] text-subtle">{(e.setTypes ?? Array.from({ length: e.sets }, () => 'NORMAL' as const)).map(shortSetType).join(' · ')}</div>
              </div>
            </div>
            {e.restSec ? (
              <div className="mt-2 flex items-center gap-1.5 pl-10 text-xs text-subtle">
                <Timer className="size-3.5" /> Descanso {e.restSec} s
              </div>
            ) : null}
            <button
              type="button"
              aria-expanded={expandedExercise === e.id}
              onClick={() => setExpandedExercise((current) => current === e.id ? null : e.id)}
              className="mt-3 flex w-full items-center justify-between rounded-lg bg-surface-2 px-3 py-2 text-sm font-semibold text-muted"
            >
              <span>{expandedExercise === e.id ? 'Ocultar pasos' : 'Ver detalle y pasos'}</span>
              <ChevronDown className={cx('size-4 transition-transform', expandedExercise === e.id && 'rotate-180')} />
            </button>
            {expandedExercise === e.id && (
              <div className="mt-3 rounded-xl bg-surface-2 p-3">
                {e.exercise.description && <p className="mb-3 text-sm text-muted">{e.exercise.description}</p>}
                {e.exercise.instructionsEs ? (
                  <>
                    <div className="mb-2 text-xs font-bold uppercase tracking-wider text-brand">Ejecución paso a paso</div>
                    <ol className="list-inside list-decimal space-y-2 text-sm text-muted">
                      {e.exercise.instructionsEs.split('\n').filter(Boolean).map((instruction, index) => <li key={index}>{instruction}</li>)}
                    </ol>
                  </>
                ) : (
                  <p className="text-sm text-muted">Este ejercicio aún no tiene pasos detallados. Consulta al entrenador antes de realizarlo.</p>
                )}
                {e.exercise.videoUrl && (
                  e.exercise.videoUrl.startsWith('exercises/') ? (
                    <video controls playsInline src={api.getUri({ url: e.exercise.videoUrl })} className="mt-3 max-h-72 w-full rounded-lg bg-black" />
                  ) : (
                    <a
                      href={e.exercise.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white"
                    >
                      <Play className="size-4 fill-current" /> Ver video demostrativo <ExternalLink className="size-4" />
                    </a>
                  )
                )}
              </div>
            )}
            <MaintenanceNotice exercise={e.exercise} />
          </div>
        ))}
      </div>
    </div>
  );
}
