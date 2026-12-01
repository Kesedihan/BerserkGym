import { ExternalLink, Play } from 'lucide-react';
import { useExercise } from '@/api/hooks';
import { ErrorBox, Sheet, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { apiError } from '@/lib/api';
import { MECHANIC_LABEL, MUSCLE_LABEL } from '@/lib/labels';
import { ExerciseThumb, MaintenanceNotice } from './ExerciseRow';

export function ExerciseDetailsSheet({
  exerciseId,
  onClose,
}: {
  exerciseId: number | null;
  onClose: () => void;
}) {
  const { data: exercise, isLoading, error } = useExercise(exerciseId ?? undefined);
  const images = exercise
    ? [...new Set([exercise.imageUrl, ...exercise.imageUrls].filter((url): url is string => !!url))]
    : [];

  return (
    <Sheet
      open={exerciseId !== null}
      onClose={onClose}
      title={exercise?.name ?? 'Detalles del ejercicio'}
      eyebrow={exercise ? MUSCLE_LABEL[exercise.muscleGroup] : 'Catálogo'}
    >
      {isLoading ? <Spinner /> : error ? <ErrorBox message={apiError(error).message} /> : exercise && (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <ExerciseThumb exercise={exercise} />
            <div className="text-sm text-muted">
              <div>{exercise.equipmentType}</div>
              {exercise.equipmentCode && <div>Equipo: {exercise.equipmentCode}</div>}
              <div>{MECHANIC_LABEL[exercise.mechanic]}</div>
              {exercise.target && <div>Enfoque: {exercise.target}</div>}
            </div>
          </div>
          {images.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              {images.map((url, index) => (
                <img
                  key={url}
                  src={url}
                  alt={`${exercise.name}, posición ${index + 1}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="aspect-square w-full rounded-xl bg-surface-2 object-contain"
                />
              ))}
            </div>
          )}
          {exercise.videoUrl && (
            exercise.videoUrl.startsWith('exercises/') ? (
              <video controls playsInline src={api.getUri({ url: exercise.videoUrl })} className="max-h-72 w-full rounded-xl bg-black" />
            ) : (
              <a
                href={exercise.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-center text-sm font-bold text-white"
              >
                <Play className="size-4 fill-current" /> Ver video demostrativo <ExternalLink className="size-4" />
              </a>
            )
          )}
          <MaintenanceNotice exercise={exercise} />
          {exercise.description && <p className="text-sm text-muted">{exercise.description}</p>}
          {exercise.secondaryMuscles.length > 0 && (
            <p className="text-xs text-subtle">También trabaja: {exercise.secondaryMuscles.join(', ')}</p>
          )}
          {exercise.instructionsEs ? (
            <section>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-brand">Ejecución paso a paso</h3>
              <ol className="list-inside list-decimal space-y-2 text-sm text-muted">
                {exercise.instructionsEs.split('\n').filter(Boolean).map((instruction, index) => <li key={index}>{instruction}</li>)}
              </ol>
            </section>
          ) : !exercise.description ? (
            <p className="text-sm text-muted">Este ejercicio aún no tiene pasos detallados. Consulta al entrenador antes de realizarlo.</p>
          ) : null}
          {!exercise.rankable && <p className="rounded-xl bg-surface-2 p-3 text-xs text-muted">Este ejercicio cuenta para tu actividad y racha, pero no suma a rangos musculares.</p>}
        </div>
      )}
    </Sheet>
  );
}
