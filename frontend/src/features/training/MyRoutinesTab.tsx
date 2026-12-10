import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Dumbbell, Footprints, Globe, Lock, MoreVertical, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMyRoutines } from '@/api/hooks';
import { Button, Card, cx, EmptyState, ErrorBox, Sheet, Spinner } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { DAYS, DAY_SHORT } from '@/lib/labels';
import type { DayOfWeek, RoutineDetail, RoutineSummary } from '@/types/api';

export function MyRoutinesTab() {
  const { data, isLoading, error } = useMyRoutines();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  const [menu, setMenu] = useState<RoutineSummary | null>(null);
  const [scheduleRoutine, setScheduleRoutine] = useState<RoutineSummary | null>(null);
  const qc = useQueryClient();
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/routines/${id}`),
    onSuccess: () => {
      setMenu(null);
      qc.invalidateQueries({ queryKey: ['routines'] });
    },
  });
  const schedule = useMutation({
    mutationFn: ({ id, scheduleDays }: { id: number; scheduleDays: DayOfWeek[] }) =>
      api.patch<RoutineDetail>(`/routines/${id}/schedule`, { scheduleDays }).then((r) => r.data),
    onSuccess: (_, variables) => {
      setScheduleRoutine(null);
      qc.invalidateQueries({ queryKey: ['routines'] });
      qc.invalidateQueries({ queryKey: ['routine', variables.id] });
    },
  });

  const toggleScheduleDay = (day: DayOfWeek) => {
    setScheduleRoutine((current) => {
      if (!current) return current;
      const selected = new Set(current.scheduleDays);
      if (selected.has(day)) selected.delete(day);
      else selected.add(day);
      return { ...current, scheduleDays: DAYS.filter((candidate) => selected.has(candidate)) };
    });
  };

  if (isLoading) return <Spinner />;
  if (error && !data) return <div className="card p-4 text-sm text-danger">{apiError(error).message}</div>;

  return (
    <div>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="display text-[26px]">Mis rutinas</h2>
        <span className="pb-1 text-xs text-muted">{data?.length ?? 0} creadas por ti</span>
      </div>

      {!data?.length ? (
        <EmptyState
          icon={<Dumbbell className="size-6" />}
          title="Aún no tienes rutinas"
          text="Crea la tuya o guarda una plantilla del gimnasio para empezar."
          action={
            <Button size="md" onClick={() => navigate('/train/routines/new')} icon={<Plus className="size-4" />}>
              Crear rutina
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {data.map((r) => (
            <Card key={r.id} className="flex items-center gap-2 p-3 sm:gap-4 sm:p-4">
              <button onClick={() => navigate(`/train/routines/${r.id}`, { state: { returnTo } })} className="flex min-w-0 flex-1 items-center gap-3 text-left sm:gap-4">
                <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-surface-2 text-muted">
                  {r.imageUrl ? (
                    <img src={r.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" />
                  ) : r.category?.toLowerCase().includes('pierna') ? (
                    <Footprints className="size-5" />
                  ) : (
                    <Dumbbell className="size-5" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{r.name}</div>
                  <div className="text-sm text-muted">{r.exerciseCount} ejercicios · {r.durationMin ?? '—'} min</div>
                  <div className="truncate text-xs text-subtle">
                    {r.lastPerformedAt ? `Última vez: ${fmtDate(r.lastPerformedAt, { day: 'numeric', month: 'short' })}` : 'Sin estrenar'}
                    {' · '}{r.visibility === 'PUBLIC' ? 'Pública' : 'Privada'}
                  </div>
                  <div className="mt-1 truncate text-xs text-brand">
                    {r.scheduleDays.length ? `Programada: ${r.scheduleDays.map((day) => DAY_SHORT[day]).join(' · ')}` : 'Sin días programados'}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  schedule.reset();
                  setScheduleRoutine(r);
                }}
                className="grid size-10 shrink-0 place-items-center rounded-xl border border-line text-muted hover:bg-surface-2 hover:text-brand"
                aria-label={`Asignar días a ${r.name}`}
                title="Asignar días"
              >
                <CalendarDays className="size-4" />
              </button>
              <button
                onClick={() => navigate(`/train/session?routine=${r.id}`)}
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-white"
                aria-label={`Empezar ${r.name}`}
              >
                <Play className="size-4" />
              </button>
              <button onClick={() => setMenu(r)} className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-2" aria-label={`Opciones de ${r.name}`}>
                <MoreVertical className="size-5" />
              </button>
            </Card>
          ))}
        </div>
      )}

      <Button variant="secondary" block className="mt-5" icon={<Plus className="size-4" />} onClick={() => navigate('/train/routines/new')}>
        Crear nueva rutina
      </Button>

      <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.name} eyebrow="Rutina">
        {menu && (
          <div className="grid gap-2">
            <Button variant="primary" size="md" icon={<Play className="size-4" />} onClick={() => navigate(`/train/session?routine=${menu.id}`)}>
              Empezar
            </Button>
            <Button variant="secondary" size="md" icon={<Pencil className="size-4" />} onClick={() => navigate(`/train/routines/${menu.id}/edit`)}>
              Editar
            </Button>
            <div className="flex items-center gap-2 px-1 py-2 text-xs text-muted">
              {menu.visibility === 'PUBLIC' ? <Globe className="size-4" /> : <Lock className="size-4" />}
              {menu.visibility === 'PUBLIC' ? 'Pública: aparece en Plantillas › Comunidad' : 'Privada: solo tú la ves'}
            </div>
            <Button variant="danger" size="md" loading={remove.isPending} icon={<Trash2 className="size-4" />} onClick={() => remove.mutate(menu.id)}>
              Eliminar
            </Button>
          </div>
        )}
      </Sheet>

      <Sheet
        open={!!scheduleRoutine}
        onClose={() => setScheduleRoutine(null)}
        title="Programar rutina"
        eyebrow={scheduleRoutine?.name}
        subtitle="Elige los días de la semana en que quieres entrenarla."
      >
        {scheduleRoutine && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {DAYS.map((day) => {
                const selected = scheduleRoutine.scheduleDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleScheduleDay(day)}
                    className={cx(
                      'min-h-12 rounded-xl border text-sm font-semibold transition',
                      selected
                        ? 'border-brand bg-brand text-white'
                        : 'border-line bg-surface-2 text-muted hover:border-brand/50',
                    )}
                  >
                    {DAY_SHORT[day]}
                  </button>
                );
              })}
            </div>
            <p className="text-xs leading-relaxed text-muted">
              Esta programación solo modifica esta rutina en tus rutinas guardadas. Si la copiaste de una plantilla pública, no cambiará la plantilla ni las copias de otros usuarios.
            </p>
            <ErrorBox message={schedule.error ? apiError(schedule.error).message : null} />
            <Button
              block
              loading={schedule.isPending}
              onClick={() => schedule.mutate({ id: scheduleRoutine.id, scheduleDays: scheduleRoutine.scheduleDays })}
            >
              Guardar días
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
