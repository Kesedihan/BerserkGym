import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useRoutine } from '@/api/hooks';
import { BackBar } from '@/components/layout/AppHeader';
import { Button, ErrorBox, PageTitle, Spinner, Toggle } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import type { RoutineDetail, Visibility } from '@/types/api';
import { emptyRoutine, fromDetail, RoutineForm, toPayload, type RoutineFormState } from './RoutineForm';

/** RF-07 "Mis Rutinas": crear y editar rutinas propias. */
export default function RoutineEditorPage() {
  const { id } = useParams();
  const routineId = id ? Number(id) : undefined;
  const { data, isLoading } = useRoutine(routineId);
  const [state, setState] = useState<RoutineFormState>(emptyRoutine());
  const [visibility, setVisibility] = useState<Visibility>('PRIVATE');
  const navigate = useNavigate();
  const qc = useQueryClient();

  useEffect(() => {
    if (data) {
      setState(fromDetail(data));
      setVisibility(data.routine.visibility);
    }
  }, [data]);

  const save = useMutation({
    mutationFn: () => {
      const body = { ...toPayload(state), visibility };
      return (routineId ? api.put<RoutineDetail>(`/routines/${routineId}`, body) : api.post<RoutineDetail>('/routines', body)).then((r) => r.data);
    },
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['routines'] });
      qc.invalidateQueries({ queryKey: ['routine', r.routine.id] });
      navigate(`/train/routines/${r.routine.id}`, { replace: true });
    },
  });

  if (routineId && isLoading) return <Spinner />;

  return (
    <div className="pb-8">
      <BackBar label={routineId ? 'Editar rutina' : 'Nueva rutina'} />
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
        <Button block loading={save.isPending} disabled={!state.name.trim() || !state.items.length} onClick={() => save.mutate()} icon={<Save className="size-4" />}>
          Guardar rutina
        </Button>
      </div>
    </div>
  );
}
