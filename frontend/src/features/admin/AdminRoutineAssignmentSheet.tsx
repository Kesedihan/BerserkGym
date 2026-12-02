import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Search, Send } from 'lucide-react';
import { useDeferredValue, useEffect, useState } from 'react';
import { useAdminUsers, usePlans } from '@/api/hooks';
import { Avatar, Button, cx, ErrorBox, Field, Input, Select, Sheet, Spinner, TextArea } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { DAY_LETTER, DAYS } from '@/lib/labels';
import type { DayOfWeek, RoutineSummary, UserSummary } from '@/types/api';

export function AdminRoutineAssignmentSheet({
  routine,
  onClose,
}: {
  routine: RoutineSummary | null;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [athlete, setAthlete] = useState<UserSummary | null>(null);
  const [planId, setPlanId] = useState<number | null>(null);
  const [days, setDays] = useState<DayOfWeek[]>([]);
  const [note, setNote] = useState('');
  const deferredQuery = useDeferredValue(query);
  const { data: users, isLoading: usersLoading, error: usersError } = useAdminUsers('ALL', deferredQuery, 0);
  const { data: plans } = usePlans(athlete?.id);
  const queryClient = useQueryClient();

  useEffect(() => {
    setPlanId(plans?.find((plan) => plan.active)?.id ?? null);
  }, [plans]);

  const assign = useMutation({
    mutationFn: () => {
      if (!routine || !athlete) return Promise.reject(new Error('Selecciona una rutina y un atleta.'));
      return api.post(`/admin/routines/${routine.id}/assign`, {
        assignedToId: athlete.id,
        planId,
        scheduleDays: days,
        coachNote: note.trim() || null,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'routines'] }),
        queryClient.invalidateQueries({ queryKey: ['coach', athlete?.id] }),
      ]);
      onClose();
    },
  });

  return (
    <Sheet
      open={!!routine}
      onClose={onClose}
      title="Asignar rutina existente"
      eyebrow="Reutilizar rutina"
      subtitle={routine ? `Se asignará «${routine.name}» sin volver a crear sus ejercicios.` : undefined}
    >
      {routine && (
        <div className="space-y-4">
          {!athlete ? (
            <>
              <Input icon={<Search className="size-5" />} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar atleta por nombre, apodo o ID" />
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {usersLoading ? <Spinner /> : usersError ? <ErrorBox message={apiError(usersError).message} /> : users?.items.map((item) => (
                  <button
                    key={item.user.id}
                    type="button"
                    onClick={() => setAthlete(item.user)}
                    className="flex min-h-16 w-full items-center gap-3 rounded-xl border border-line bg-surface-2 p-3 text-left transition hover:border-brand/50 hover:bg-surface-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    <Avatar initials={item.user.initials} url={item.user.avatarUrl} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{item.user.fullName}</span>
                      <span className="block truncate text-xs text-muted">{item.user.nickname} · {item.user.memberCode}</span>
                    </span>
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface text-muted">
                      <ChevronRight className="size-4" />
                    </span>
                  </button>
                ))}
                {!usersLoading && !usersError && !users?.items.length && <p className="py-4 text-sm text-muted">No se encontraron atletas.</p>}
              </div>
            </>
          ) : (
            <>
              <div className="card flex items-center gap-3 p-3">
                <Avatar initials={athlete.initials} url={athlete.avatarUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{athlete.fullName}</div>
                  <div className="truncate text-xs text-muted">{athlete.nickname}</div>
                </div>
                <button type="button" className="text-xs font-semibold text-brand" onClick={() => setAthlete(null)}>Cambiar</button>
              </div>
              <Field label="Plan del atleta (opcional)">
                <Select
                  value={String(planId ?? '')}
                  onChange={(value) => setPlanId(value ? Number(value) : null)}
                  options={[{ value: '', label: 'Sin plan (rutina suelta)' }, ...(plans ?? []).map((plan) => ({ value: String(plan.id), label: `${plan.name} · ${plan.coach.fullName}` }))]}
                />
              </Field>
              <Field label="Días programados (opcional)">
                <div className="grid grid-cols-7 gap-1.5">
                  {DAYS.map((day) => (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={days.includes(day)}
                      onClick={() => setDays((current) => current.includes(day) ? current.filter((value) => value !== day) : [...current, day])}
                      className={cx('h-10 rounded-lg border text-sm font-semibold', days.includes(day) ? 'border-brand bg-brand-soft text-[#ff8a80]' : 'border-line bg-surface-2 text-muted')}
                    >
                      {DAY_LETTER[day]}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Nota del entrenador (opcional)">
                <TextArea rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
              </Field>
            </>
          )}
          <ErrorBox message={assign.error ? apiError(assign.error).message : null} />
          {athlete && (
            <Button block loading={assign.isPending} onClick={() => assign.mutate()} icon={<Send className="size-4" />}>
              Asignar a {athlete.nickname}
            </Button>
          )}
        </div>
      )}
    </Sheet>
  );
}
