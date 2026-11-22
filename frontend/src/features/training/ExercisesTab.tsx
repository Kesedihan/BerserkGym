import { Search } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { useExerciseFilters, useExercises, type ExerciseFilter } from '@/api/hooks';
import { EmptyState, Input, Select, Sheet, Spinner } from '@/components/ui';
import { MECHANIC_LABEL, MUSCLE_LABEL } from '@/lib/labels';
import type { Exercise, MuscleGroup } from '@/types/api';
import { ExerciseRow, ExerciseThumb, MaintenanceNotice } from './ExerciseRow';

/** HU-04: catálogo filtrable por músculo, máquina y estado operativo. */
export function ExercisesTab() {
  const [filter, setFilter] = useState<ExerciseFilter>({ muscle: '', equipmentType: '', status: 'ALL', q: '' });
  const q = useDeferredValue(filter.q);
  const { data, isLoading } = useExercises({ ...filter, q });
  const { data: filters } = useExerciseFilters();
  const [detail, setDetail] = useState<Exercise | null>(null);
  const active = !!(filter.muscle || filter.equipmentType || filter.status !== 'ALL' || filter.q);

  const groups = useMemo(() => {
    const map = new Map<MuscleGroup, Exercise[]>();
    (data ?? []).forEach((e) => map.set(e.muscleGroup, [...(map.get(e.muscleGroup) ?? []), e]));
    return [...map.entries()];
  }, [data]);

  return (
    <div>
      <Input icon={<Search className="size-5" />} placeholder="Buscar ejercicio o máquina" value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} />
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Select
          active={!!filter.muscle}
          value={filter.muscle ?? ''}
          onChange={(v) => setFilter({ ...filter, muscle: v as MuscleGroup | '' })}
          options={[{ value: '', label: 'Músculo: todos' }, ...(filters?.muscleGroups ?? []).map((m) => ({ value: m, label: MUSCLE_LABEL[m] }))]}
        />
        <Select
          active={!!filter.equipmentType}
          value={filter.equipmentType ?? ''}
          onChange={(v) => setFilter({ ...filter, equipmentType: v })}
          options={[{ value: '', label: 'Máquina: todas' }, ...(filters?.equipmentTypes ?? []).map((t) => ({ value: t, label: t }))]}
        />
        <Select
          active={filter.status !== 'ALL'}
          value={filter.status ?? 'ALL'}
          onChange={(v) => setFilter({ ...filter, status: v as ExerciseFilter['status'] })}
          options={[
            { value: 'ALL', label: 'Estado: todos' },
            { value: 'AVAILABLE', label: 'Disponibles' },
            { value: 'UNAVAILABLE', label: 'No disponibles' },
          ]}
        />
      </div>

      {isLoading ? (
        <Spinner />
      ) : !groups.length ? (
        <div className="mt-6">
          <EmptyState title="Sin resultados" text="Prueba con otro músculo o quita algún filtro." />
        </div>
      ) : (
        groups.map(([muscle, list]) => (
          <section key={muscle}>
            <div className="mb-3 mt-7 flex items-end justify-between">
              <h2 className="display text-[26px]">{MUSCLE_LABEL[muscle]}</h2>
              <span className="pb-1 text-xs text-muted">
                {list.length} ejercicios
                {active && (
                  <>
                    {' · '}
                    <button className="underline-offset-2 hover:underline" onClick={() => setFilter({ muscle: '', equipmentType: '', status: 'ALL', q: '' })}>
                      Limpiar filtros
                    </button>
                  </>
                )}
              </span>
            </div>
            <div className="space-y-3">
              {list.map((e) => (
                <ExerciseRow key={e.id} exercise={e} onClick={() => setDetail(e)} />
              ))}
            </div>
          </section>
        ))
      )}

      <Sheet open={!!detail} onClose={() => setDetail(null)} title={detail?.name} eyebrow={detail ? MUSCLE_LABEL[detail.muscleGroup] : ''}>
        {detail && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <ExerciseThumb exercise={detail} />
              <div className="text-sm text-muted">
                <div>{detail.equipmentType}</div>
                {detail.equipmentCode && <div>Equipo: {detail.equipmentCode}</div>}
                <div>{MECHANIC_LABEL[detail.mechanic]}</div>
              </div>
            </div>
            <MaintenanceNotice exercise={detail} />
            <p className="text-sm text-muted">
              {detail.description ?? 'Mantén una técnica controlada: bajada lenta, rango completo y sin rebotes. Pide ayuda al staff si es tu primera vez con este equipo.'}
            </p>
          </div>
        )}
      </Sheet>
    </div>
  );
}
