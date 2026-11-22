import { Plus, Search } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { useExercises } from '@/api/hooks';
import { Input, Select, Sheet, Spinner } from '@/components/ui';
import { MUSCLE_LABEL } from '@/lib/labels';
import type { Exercise, MuscleGroup } from '@/types/api';
import { ExerciseRow } from './ExerciseRow';

export function ExercisePicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (e: Exercise) => void }) {
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | ''>('');
  const deferred = useDeferredValue(q);
  const { data, isLoading } = useExercises({ q: deferred, muscle });

  return (
    <Sheet open={open} onClose={onClose} title="Añadir ejercicio" eyebrow="Catálogo del gimnasio">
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
      ) : (
        <div className="space-y-2">
          {data?.map((e) => (
            <ExerciseRow
              key={e.id}
              exercise={e}
              onClick={() => {
                onPick(e);
                onClose();
              }}
              trailing={<Plus className="size-5 text-brand" />}
            />
          ))}
        </div>
      )}
    </Sheet>
  );
}
