import { Search } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useExercise, useExerciseFilters, useExercises, useSavedExerciseIds, type ExerciseFilter } from '@/api/hooks';
import { Button, EmptyState, ErrorBox, Input, Select, Sheet, Spinner } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { MECHANIC_LABEL, MUSCLE_LABEL } from '@/lib/labels';
import type { Exercise, MuscleGroup } from '@/types/api';
import { ExerciseRow, ExerciseThumb, MaintenanceNotice } from './ExerciseRow';

/** HU-04: catálogo filtrable por músculo, máquina y estado operativo. */
export function ExercisesTab() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<ExerciseFilter>({ muscle: '', equipmentType: '', status: 'ALL', q: '' });
  const [savedOnly, setSavedOnly] = useState(false);
  const [limit, setLimit] = useState(60);
  const q = useDeferredValue(filter.q);
  const { data, isLoading, error } = useExercises({ ...filter, q });
  const { data: filters } = useExerciseFilters();
  const { data: savedIds = [] } = useSavedExerciseIds();
  const [detailId, setDetailId] = useState<number | null>(null);
  const { data: detail, isLoading: detailLoading, error: detailError } = useExercise(detailId ?? undefined);
  const detailImages = detail
    ? [...new Set([detail.imageUrl, ...(detail.imageUrls ?? [])].filter((url): url is string => !!url))]
    : [];
  const save = useMutation({
    mutationFn: ({ id, saved }: { id: number; saved: boolean }) =>
      saved ? api.delete(`/exercises/favorites/${id}`) : api.put(`/exercises/favorites/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['exercise-favorites'] }),
  });
  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);
  const filtered = useMemo(
    () => (data ?? []).filter((exercise) => !savedOnly || savedSet.has(exercise.id)),
    [data, savedOnly, savedSet],
  );
  const visible = filtered.slice(0, limit);
  const active = !!(filter.muscle || filter.equipmentType || filter.status !== 'ALL' || filter.q || savedOnly);

  useEffect(() => setLimit(60), [q, filter.muscle, filter.equipmentType, filter.status, savedOnly]);

  const groups = useMemo(() => {
    const map = new Map<MuscleGroup, Exercise[]>();
    visible.forEach((e) => map.set(e.muscleGroup, [...(map.get(e.muscleGroup) ?? []), e]));
    return [...map.entries()];
  }, [visible]);

  return (
    <div>
      <Input icon={<Search className="size-5" />} placeholder="Buscar ejercicio o máquina" value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} />
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setSavedOnly(false)}
          className={`rounded-lg px-3 py-2 text-xs font-semibold ${!savedOnly ? 'bg-brand text-white' : 'bg-surface-2 text-muted'}`}
        >
          Catálogo
        </button>
        <button
          type="button"
          onClick={() => setSavedOnly(true)}
          className={`rounded-lg px-3 py-2 text-xs font-semibold ${savedOnly ? 'bg-brand text-white' : 'bg-surface-2 text-muted'}`}
        >
          Guardados · {savedIds.length}
        </button>
      </div>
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
      ) : error ? (
        <div className="mt-5"><ErrorBox message={apiError(error).message} /></div>
      ) : !groups.length ? (
        <div className="mt-6">
          <EmptyState
            title={savedOnly && !savedIds.length ? 'Aún no tienes ejercicios guardados' : 'Sin resultados'}
            text={savedOnly && !savedIds.length ? 'Guarda ejercicios con el icono de marcador para encontrarlos aquí.' : 'Prueba con otro músculo o quita algún filtro.'}
          />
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
                    <button className="underline-offset-2 hover:underline" onClick={() => { setFilter({ muscle: '', equipmentType: '', status: 'ALL', q: '' }); setSavedOnly(false); }}>
                      Limpiar filtros
                    </button>
                  </>
                )}
              </span>
            </div>
            <div className="space-y-3">
              {list.map((e) => (
                <ExerciseRow
                  key={e.id}
                  exercise={e}
                  onClick={() => setDetailId(e.id)}
                  saved={savedSet.has(e.id)}
                  onToggleSave={() => save.mutate({ id: e.id, saved: savedSet.has(e.id) })}
                />
              ))}
            </div>
          </section>
        ))
      )}

      {visible.length < filtered.length && (
        <Button variant="secondary" block className="mt-5" onClick={() => setLimit((current) => current + 60)}>
          Cargar más · {filtered.length - visible.length} restantes
        </Button>
      )}
      <ErrorBox message={save.error ? apiError(save.error).message : null} />
      <p className="mt-6 text-center text-[11px] text-subtle">
        Catálogo basado en <a className="underline" href="https://github.com/hasaneyldrm/exercises-dataset" target="_blank" rel="noreferrer">exercises-dataset</a> · Fotos coincidentes de <a className="underline" href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">Free Exercise DB</a> (dominio público).
      </p>

      <Sheet open={detailId !== null} onClose={() => setDetailId(null)} title={detail?.name ?? 'Ejercicio'} eyebrow={detail ? MUSCLE_LABEL[detail.muscleGroup] : 'Catálogo'}>
        {detailLoading ? <Spinner /> : detailError ? <ErrorBox message={apiError(detailError).message} /> : detail && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <ExerciseThumb exercise={detail} />
              <div className="text-sm text-muted">
                <div>{detail.equipmentType}</div>
                {detail.equipmentCode && <div>Equipo: {detail.equipmentCode}</div>}
                <div>{MECHANIC_LABEL[detail.mechanic]}</div>
                {detail.target && <div>Enfoque: {detail.target}</div>}
              </div>
            </div>
            {detailImages.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {detailImages.map((url, index) => (
                  <img
                    key={url}
                    src={url}
                    alt={`${detail.name}, posición ${index + 1}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="aspect-square w-full rounded-xl bg-surface-2 object-contain"
                  />
                ))}
              </div>
            )}
            <MaintenanceNotice exercise={detail} />
            {detail.secondaryMuscles.length > 0 && (
              <p className="text-xs text-subtle">También trabaja: {detail.secondaryMuscles.join(', ')}</p>
            )}
            {detail.instructionsEs ? (
              <ol className="list-inside list-decimal space-y-2 text-sm text-muted">
                {detail.instructionsEs.split('\n').filter(Boolean).map((instruction, index) => <li key={index}>{instruction}</li>)}
              </ol>
            ) : (
              <p className="text-sm text-muted">
                {detail.description ?? 'Mantén una técnica controlada, usa un rango de movimiento cómodo y pide ayuda al staff si es tu primera vez.'}
              </p>
            )}
            {!detail.rankable && <p className="rounded-xl bg-surface-2 p-3 text-xs text-muted">Este ejercicio cuenta para tu actividad y racha, pero no suma a rangos musculares.</p>}
          </div>
        )}
      </Sheet>
    </div>
  );
}
