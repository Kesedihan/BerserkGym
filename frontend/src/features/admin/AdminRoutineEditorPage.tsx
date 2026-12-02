import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Plus, Search, Send } from 'lucide-react';
import { useDeferredValue, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAdminUser, useAdminUsers, usePlans, useRoutine } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { Avatar, Badge, Button, cx, ErrorBox, Field, Input, PageTitle, Segmented, Select, Sheet, Spinner, TextArea, Toggle } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { addDays, fmtDate, toIsoDate } from '@/lib/format';
import { DAY_LETTER, DAY_LONG, DAYS } from '@/lib/labels';
import type { DayOfWeek, PlanDto, RoutineDetail, RoutineKind, UserSummary } from '@/types/api';
import { emptyRoutine, fromDetail, RoutineForm, toPayload, type RoutineFormState } from '../training/RoutineForm';
import { UnsavedRoutineChangesSheet, useUnsavedRoutineChanges } from '../training/use-unsaved-routine-changes';
import { AdminMenu } from './AdminMenu';

/** HU-13 / RF-19: "Diseña su próxima victoria" — crear plantillas o rutinas asignadas a un atleta. */
export default function AdminRoutineEditorPage() {
  const { id } = useParams();
  const routineId = id ? Number(id) : undefined;
  const [params] = useSearchParams();
  const { data: existing, isLoading } = useRoutine(routineId);
  const [kind, setKind] = useState<RoutineKind>((params.get('kind') as RoutineKind) || 'ASSIGNED');
  const [state, setState] = useState<RoutineFormState>(emptyRoutine());
  const [athlete, setAthlete] = useState<UserSummary | null>(null);
  const [planId, setPlanId] = useState<number | null>(null);
  const [days, setDays] = useState<DayOfWeek[]>([]);
  const [note, setNote] = useState('');
  const [featured, setFeatured] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [newPlan, setNewPlan] = useState(false);
  const preselected = useAdminUser(params.get('athlete') ? Number(params.get('athlete')) : undefined);
  const { data: plans } = usePlans(athlete?.id);
  const navigate = useNavigate();
  const qc = useQueryClient();

  useEffect(() => {
    if (preselected.data && !athlete) setAthlete(preselected.data.user);
  }, [preselected.data, athlete]);

  useEffect(() => {
    if (!existing) return;
    const loadedState = fromDetail(existing);
    const loadedKind = existing.routine.kind === 'PERSONAL' ? 'TEMPLATE' : existing.routine.kind;
    setState(loadedState);
    setKind(loadedKind);
    setAthlete(existing.routine.assignedTo);
    setPlanId(existing.planId);
    setDays(existing.routine.scheduleDays);
    setNote(existing.coachNote ?? '');
    setFeatured(existing.routine.featured);
    setInitialSnapshot(JSON.stringify({
      kind: loadedKind,
      state: loadedState,
      athleteId: existing.routine.assignedTo?.id ?? null,
      planId: existing.planId,
      days: existing.routine.scheduleDays,
      note: existing.coachNote ?? '',
      featured: existing.routine.featured,
    }));
  }, [existing]);

  useEffect(() => {
    if (!planId && plans?.length) setPlanId(plans.find((p) => p.active)?.id ?? null);
  }, [plans, planId]);

  useEffect(() => {
    if (routineId || existing || preselected.isLoading) return;
    const initialAthlete = preselected.data?.user ?? null;
    if (initialAthlete && plans === undefined) return;
    setInitialSnapshot(JSON.stringify({
      kind,
      state: emptyRoutine(),
      athleteId: initialAthlete?.id ?? null,
      planId: initialAthlete ? plans?.find((p) => p.active)?.id ?? null : null,
      days: [],
      note: '',
      featured: false,
    }));
  }, [existing, kind, plans, preselected.data, preselected.isLoading, routineId]);

  const currentSnapshot = JSON.stringify({
    kind,
    state,
    athleteId: athlete?.id ?? null,
    planId,
    days,
    note,
    featured,
  });
  const isDirty = initialSnapshot !== null && currentSnapshot !== initialSnapshot;
  const exitGuard = useUnsavedRoutineChanges(isDirty);

  const save = useMutation({
    mutationFn: (input: { draft: boolean; snapshot: string }) => {
      const body = {
        ...toPayload(state),
        kind,
        draft: input.draft,
        featured: kind === 'TEMPLATE' && featured,
        assignedToId: kind === 'ASSIGNED' ? athlete?.id : null,
        planId: kind === 'ASSIGNED' ? planId : null,
        scheduleDays: kind === 'ASSIGNED' ? days : [],
        coachNote: note || null,
      };
      return (routineId ? api.put<RoutineDetail>(`/admin/routines/${routineId}`, body) : api.post<RoutineDetail>('/admin/routines', body)).then((r) => r.data);
    },
    onSuccess: (r, input) => {
      qc.invalidateQueries({ queryKey: ['admin', 'routines'] });
      qc.invalidateQueries({ queryKey: ['routine', r.routine.id] });
      if (input.draft) {
        setInitialSnapshot(input.snapshot);
        navigate(`/admin/routines/${r.routine.id}/edit`, { replace: true });
      } else navigate('/admin/routines');
    },
  });

  if (routineId && isLoading) return <Spinner />;
  const plan = plans?.find((p) => p.id === planId);
  const valid = state.name.trim() && state.items.length && (kind === 'TEMPLATE' || athlete);

  return (
    <div className="pb-6">
      <AdminHeader action={<AdminMenu onBeforeLeave={exitGuard.guard} />} back={{ label: 'Rutinas', onBack: () => exitGuard.guard(() => navigate('/admin/routines')) }} />
      <PageTitle title="Diseña su próxima victoria." subtitle="Crea una sesión y asígnala a su plan personal." />
      <div className="mt-4 flex items-center justify-between">
        <Badge tone="brand">{existing?.routine.draft || !routineId ? 'Borrador' : 'Publicada'}</Badge>
        <button type="button" disabled={!state.name.trim() || !state.items.length || save.isPending} onClick={() => save.mutate({ draft: true, snapshot: currentSnapshot })} className="text-sm font-semibold text-[#ff6f61] disabled:opacity-40">
          Guardar borrador
        </button>
      </div>

      <Segmented
        className="mt-5"
        value={kind}
        onChange={setKind}
        options={[
          { value: 'ASSIGNED', label: 'Asignar a atleta' },
          { value: 'TEMPLATE', label: 'Plantilla del gimnasio' },
        ]}
      />

      <div className="mt-6">
        <RoutineForm
          state={state}
          onChange={setState}
          extra={
            kind === 'ASSIGNED' ? (
              <>
                <Field label="Asignar a">
                  <button type="button" onClick={() => setPicking(true)} className="card flex w-full items-center gap-3 p-3 text-left">
                    {athlete ? (
                      <>
                        <Avatar initials={athlete.initials} url={athlete.avatarUrl} />
                        <div className="flex-1">
                          <div className="font-semibold">{athlete.fullName}</div>
                          <div className="text-xs text-muted">
                            {athlete.nickname} · {athlete.memberCode}
                          </div>
                        </div>
                      </>
                    ) : (
                      <span className="flex-1 py-2 text-muted">Elige un atleta</span>
                    )}
                    <ChevronDown className="size-5 text-subtle" />
                  </button>
                </Field>
                {athlete && (
                  <Field label="Plan de entrenamiento" right={<button type="button" className="text-[#ff6f61]" onClick={() => setNewPlan(true)}>+ Nuevo plan</button>}>
                    <Select
                      className="h-14 w-full rounded-2xl text-[15px]"
                      value={String(planId ?? '')}
                      onChange={(v) => setPlanId(v ? Number(v) : null)}
                      options={[{ value: '', label: 'Sin plan (rutina suelta)' }, ...(plans ?? []).map((p) => ({ value: String(p.id), label: `${p.name} · ${p.coach.fullName}` }))]}
                    />
                  </Field>
                )}
              </>
            ) : (
              <div className="card flex items-center justify-between gap-4 p-4">
                <div>
                  <div className="font-semibold">Destacar en Inicio</div>
                  <div className="text-xs text-muted">Aparece en "Entrenamientos predeterminados" de todos los atletas</div>
                </div>
                <Toggle checked={featured} onChange={setFeatured} />
              </div>
            )
          }
        />
      </div>

      {kind === 'ASSIGNED' && (
        <>
          <h2 className="display mb-3 mt-8 text-[26px]">Programación</h2>
          <div className="card p-4">
            {plan && (
              <div className="mb-3 space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-muted">Bloque actual</span><span className="font-semibold">{fmtDate(plan.startDate, { day: 'numeric' })}–{fmtDate(plan.endDate)}</span></div>
                <div className="flex justify-between"><span className="text-muted">Semana</span><span className="font-semibold">{plan.currentWeek} de {plan.totalWeeks}</span></div>
              </div>
            )}
            <div className="grid grid-cols-7 gap-1.5">
              {DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}
                  className={cx('h-10 rounded-lg border text-sm font-semibold', days.includes(d) ? 'border-brand bg-brand-soft text-[#ff8a80]' : 'border-line bg-surface-2 text-muted')}
                >
                  {DAY_LETTER[d]}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">
              {days.length ? DAYS.filter((d) => days.includes(d)).map((d) => DAY_LONG[d]).join(' y ').replace(/^./, (c) => c.toUpperCase()) : 'Sin días fijos: aparecerá como próxima sesión.'}
            </p>
          </div>
        </>
      )}

      <Field label="Nota del entrenador">
        <TextArea className="mt-6" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Controla la bajada. Deja 2 repeticiones en reserva y prioriza la técnica." />
      </Field>

      {kind === 'ASSIGNED' && athlete && state.name && (
        <div className="card mt-6 p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#ff6f61]">Vista previa · pestaña «Entrenador»</div>
          <div className="display mt-2 text-[30px]">{state.name}</div>
          <div className="text-xs text-muted">
            Exclusivo para {athlete.nickname.split(' ')[0]}
            {plan ? ` · ${plan.name}` : ''} · {state.items.length} ejercicios
          </div>
          <p className="mt-3 text-sm text-muted">Al asignar, aparecerá en su pestaña «Entrenador» con los días, cargas y nota indicados, y recibirá una notificación.</p>
        </div>
      )}

      <ErrorBox message={save.error ? apiError(save.error).message : null} />
      <Button block className="mt-6" disabled={!valid} loading={save.isPending} onClick={() => save.mutate({ draft: false, snapshot: currentSnapshot })} icon={<Send className="size-4" />}>
        {kind === 'ASSIGNED'
          ? athlete ? `Asignar a ${athlete.fullName.split(' ')[0]}` : 'Asignar rutina al atleta'
          : 'Publicar plantilla'}
      </Button>

      <AthletePicker open={picking} onClose={() => setPicking(false)} onPick={(u) => { setAthlete(u); setPlanId(null); }} />
      {athlete && <NewPlanSheet open={newPlan} athleteId={athlete.id} onClose={() => setNewPlan(false)} onCreated={(p) => setPlanId(p.id)} />}
      <UnsavedRoutineChangesSheet open={exitGuard.confirmOpen} onContinue={exitGuard.continueEditing} onDiscard={exitGuard.discardAndLeave} />
    </div>
  );
}

function AthletePicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (u: UserSummary) => void }) {
  const [q, setQ] = useState('');
  const deferred = useDeferredValue(q);
  const { data, isLoading } = useAdminUsers('ALL', deferred, 0);
  return (
    <Sheet open={open} onClose={onClose} title="Elegir atleta" eyebrow="Asignar rutina">
      <Input icon={<Search className="size-5" />} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre, apodo, teléfono o ID" autoFocus />
      <div className="mt-3 divide-y divide-divider">
        {isLoading ? <Spinner /> : data?.items.map((u) => (
          <button key={u.user.id} onClick={() => { onPick(u.user); onClose(); }} className="flex w-full items-center gap-3 py-3 text-left">
            <Avatar initials={u.user.initials} size="sm" />
            <div className="flex-1">
              <div className="font-semibold">{u.user.fullName}</div>
              <div className="text-xs text-muted">{u.user.nickname} · {u.user.memberCode}</div>
            </div>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

function NewPlanSheet({ open, athleteId, onClose, onCreated }: { open: boolean; athleteId: number; onClose: () => void; onCreated: (p: PlanDto) => void }) {
  const [name, setName] = useState('Base de guerrero');
  const [objective, setObjective] = useState('');
  const [weeks, setWeeks] = useState(3);
  const [perWeek, setPerWeek] = useState(4);
  const qc = useQueryClient();
  const create = useMutation({
    mutationFn: () => {
      const start = new Date();
      return api.post<PlanDto>('/admin/plans', {
        athleteId, name, objective: objective || null, startDate: toIsoDate(start), endDate: toIsoDate(addDays(start, weeks * 7 - 1)), sessionsPerWeek: perWeek,
      }).then((r) => r.data);
    },
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ['admin', 'plans', athleteId] });
      onCreated(p);
      onClose();
    },
  });
  return (
    <Sheet open={open} onClose={onClose} title="Nuevo plan" eyebrow="Bloque de entrenamiento">
      <div className="space-y-4">
        <Field label="Nombre"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Objetivo"><Input value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="Ganar fuerza con técnica sólida" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Semanas"><Input type="number" min={1} max={16} value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} /></Field>
          <Field label="Sesiones / semana"><Input type="number" min={1} max={7} value={perWeek} onChange={(e) => setPerWeek(Number(e.target.value))} /></Field>
        </div>
        <p className="text-xs text-muted">Empieza hoy y sustituye al plan activo anterior del atleta.</p>
        <ErrorBox message={create.error ? apiError(create.error).message : null} />
        <Button block loading={create.isPending} disabled={!name.trim() || weeks < 1} onClick={() => create.mutate()} icon={<Plus className="size-4" />}>Crear plan</Button>
      </div>
    </Sheet>
  );
}
