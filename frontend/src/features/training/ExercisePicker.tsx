import { Plus, Search } from 'lucide-react';
import { useDeferredValue, useEffect, useState } from 'react';
import { useExercises } from '@/api/hooks';
import { Button, EmptyState, ErrorBox, Input, Select, Sheet, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { MUSCLE_LABEL } from '@/lib/labels';
import type { Exercise, MuscleGroup } from '@/types/api';
import { ExerciseRow } from './ExerciseRow';

export function ExercisePicker({
  open, onClose, onPick, excludedExerciseIds = [], title = 'Añadir ejercicio',
}: {
  open: boolean;
  onClose: () => void;
  onPick: (e: Exercise) => void;
  excludedExerciseIds?: number[];
  title?: string;
}) {
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | ''>('');
  const [limit, setLimit] = useState(50);
  const deferred = useDeferredValue(q);
  const { data, isLoading, error } = useExercises({ q: deferred, muscle });
  const available = data?.filter((exercise) => !excludedExerciseIds.includes(exercise.id)) ?? [];
  const visible = available.slice(0, limit);

  useEffect(() => setLimit(50), [deferred, muscle]);

  return (
    <Sheet open={open} onClose={onClose} title={title} eyebrow="Catálogo del gimnasio">
      <div className="sticky top-0 z-10 -mx-1 space-y-2 bg-[#161618] px-1 pb-3">
        <Input icon={<Search className="size-5" />} placeholder="Buscar ejercicio o máquina" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        <Select
          className="w-full"
          active={!!muscle}
          value={muscle}
          onChange={(v) => setMuscle(v as MuscleGroup | '')}
          options={[{ value: '', label: 'Todos los músculos' }, ...Object.entries(MUSCLE_LABEL).map(([value, label]) => ({ value, label }))]}
        />
      </div>
      {isLoading ? (
        <Spinner />
      ) : error ? (
        <ErrorBox message={apiError(error).message} />
      ) : !visible.length ? (
        <EmptyState
          title={data?.length && !available.length ? 'Ya añadiste todos los ejercicios' : 'Sin ejercicios'}
          text={data?.length && !available.length ? 'Quita uno de la rutina si quieres volver a seleccionarlo.' : 'Prueba con otro nombre o grupo muscular.'}
        />
      ) : (
        <div className="space-y-2">
          {visible.map((e) => (
            <ExerciseRow
              key={e.id}
              exercise={e}
              actionLabel={title === 'Cambiar ejercicio' ? 'Cambiar por' : 'Añadir'}
              onClick={() => {
                onPick(e);
                onClose();
              }}
              trailing={<Plus className="size-5 text-brand" />}
            />
          ))}
          {visible.length < available.length && (
            <Button variant="secondary" block onClick={() => setLimit((current) => current + 50)}>
              Cargar más · {available.length - visible.length} restantes
            </Button>
          )}
        </div>
      )}
    </Sheet>
  );
}
