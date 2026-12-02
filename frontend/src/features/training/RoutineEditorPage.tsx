import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useRoutine } from '@/api/hooks';
import { BackBar, getReturnTo } from '@/components/layout/AppHeader';
import { Button, ErrorBox, PageTitle, Spinner, Toggle } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import type { RoutineDetail, RoutineRequest, Visibility } from '@/types/api';
import { emptyRoutine, fromDetail, RoutineForm, toPayload, type RoutineFormState } from './RoutineForm';
import { UnsavedRoutineChangesSheet, useUnsavedRoutineChanges } from './use-unsaved-routine-changes';

/** RF-07 "Mis Rutinas": crear y editar rutinas propias. */
export default function RoutineEditorPage() {
  const { id } = useParams();
  const routineId = id ? Number(id) : undefined;
  const { data, isLoading } = useRoutine(routineId);
  const [state, setState] = useState<RoutineFormState>(emptyRoutine());
  const [visibility, setVisibility] = useState<Visibility>('PRIVATE');
  const [initialSnapshot, setInitialSnapshot] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = getReturnTo(location.state, '/train');
  const qc = useQueryClient();

  useEffect(() => {
    if (!routineId) {
      setInitialSnapshot(JSON.stringify({ state: emptyRoutine(), visibility: 'PRIVATE' }));
      return;
    }
    if (!data) return;
    const loadedState = fromDetail(data);
    setState(loadedState);
    setVisibility(data.routine.visibility);
    setInitialSnapshot(JSON.stringify({ state: loadedState, visibility: data.routine.visibility }));
  }, [data, routineId]);

  const currentSnapshot = JSON.stringify({ state, visibility });
  const isDirty = initialSnapshot !== null && currentSnapshot !== initialSnapshot;
  const exitGuard = useUnsavedRoutineChanges(isDirty);

  const save = useMutation({
    mutationFn: (input: { draft: boolean; body: RoutineRequest; snapshot: string }) => {
      return (routineId
        ? api.put<RoutineDetail>(`/routines/${routineId}`, input.body)
        : api.post<RoutineDetail>('/routines', input.body)).then((r) => r.data);
    },
    onSuccess: (r, input) => {
      qc.invalidateQueries({ queryKey: ['routines'] });
      qc.invalidateQueries({ queryKey: ['routine', r.routine.id] });
      if (input.draft) {
        setInitialSnapshot(input.snapshot);
        if (!routineId) navigate(`/train/routines/${r.routine.id}/edit`, { replace: true, state: { returnTo } });
      } else {
        navigate(`/train/routines/${r.routine.id}`, { replace: true, state: { returnTo } });
      }
    },
  });

  if (routineId && isLoading) return <Spinner />;

  return (
    <div className="pb-8">
      <BackBar label={routineId ? 'Editar rutina' : 'Nueva rutina'} onBack={() => exitGuard.guard(() => navigate(-1))} />
      <PageTitle title={routineId ? 'Afina tu plan.' : 'Diseña tu victoria.'} subtitle="Elige ejercicios, series y cargas a tu medida." />
      <div className="mt-6">
        <RoutineForm
          state={state}
          onChange={setState}
          extra={
            <div className="card flex items-center justify-between gap-4 p-4">
              <div>
                <div className="font-semibold">Compartir con la comunidad</div>
                <div className="text-xs text-muted">Aparecerá en Plantillas › Comunidad para que otros la guarden</div>
              </div>
              <Toggle checked={visibility === 'PUBLIC'} onChange={(v) => setVisibility(v ? 'PUBLIC' : 'PRIVATE')} />
            </div>
          }
        />
      </div>
      <div className="mt-6 space-y-3">
        <ErrorBox message={save.error ? apiError(save.error).message : null} />
        <Button
          variant="secondary"
          block
          loading={save.isPending && save.variables?.draft === true}
          disabled={!state.name.trim() || !state.items.length || save.isPending}
          onClick={() => save.mutate({ draft: true, body: { ...toPayload(state), visibility, draft: true }, snapshot: currentSnapshot })}
        >
          Guardar borrador
        </Button>
        <Button block loading={save.isPending && save.variables?.draft === false} disabled={!state.name.trim() || !state.items.length || save.isPending} onClick={() => save.mutate({ draft: false, body: { ...toPayload(state), visibility, draft: false }, snapshot: currentSnapshot })} icon={<Save className="size-4" />}>
          Guardar rutina
        </Button>
      </div>
      <UnsavedRoutineChangesSheet open={exitGuard.confirmOpen} onContinue={exitGuard.continueEditing} onDiscard={exitGuard.discardAndLeave} />
    </div>
  );
}
