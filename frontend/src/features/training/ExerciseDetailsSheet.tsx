import { ExternalLink, Play } from 'lucide-react';
import { useExercise } from '@/api/hooks';
import { Button, ErrorBox, Sheet, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { apiError } from '@/lib/api';
import { MECHANIC_LABEL, MUSCLE_LABEL } from '@/lib/labels';
import { exerciseImageUrl, ExerciseThumb, MaintenanceNotice } from './ExerciseRow';

function getVideoSource(videoUrl: string) {
  if (videoUrl.startsWith('exercises/')) return { kind: 'file' as const, url: api.getUri({ url: videoUrl }) };
  try {
    const url = new URL(videoUrl, window.location.origin);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return { kind: 'external' as const, url: videoUrl };
    const host = url.hostname.toLowerCase();
    let videoId: string | null = null;
    if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
      videoId = url.pathname.split('/').filter(Boolean)[0] ?? null;
    } else if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
      videoId = url.searchParams.get('v') ?? url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] ?? null;
    }
    if (videoId && /^[\w-]{6,}$/.test(videoId)) {
      return { kind: 'embed' as const, url: `https://www.youtube-nocookie.com/embed/${videoId}` };
    }
    if ((host === 'vimeo.com' || host.endsWith('.vimeo.com')) && /^\d+$/.test(url.pathname.split('/').filter(Boolean).pop() ?? '')) {
      return { kind: 'embed' as const, url: `https://player.vimeo.com/video/${url.pathname.split('/').filter(Boolean).pop()}` };
    }
    if (/\.(mp4|webm|mov|m4v)$/i.test(url.pathname)) return { kind: 'file' as const, url: url.href };
  } catch {
    return { kind: 'external' as const, url: videoUrl };
  }
  return { kind: 'external' as const, url: videoUrl };
}

export function ExerciseDetailsSheet({
  exerciseId,
  onClose,
  onReturnToSet,
}: {
  exerciseId: number | null;
  onClose: () => void;
  onReturnToSet?: () => void;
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
      footer={onReturnToSet ? <Button block variant="secondary" onClick={onReturnToSet}>Volver a la serie en curso</Button> : undefined}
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
                  src={exerciseImageUrl(url)}
                  alt={`${exercise.name}, posición ${index + 1}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="aspect-square w-full rounded-xl bg-surface-2 object-contain"
                />
              ))}
            </div>
          )}
          {exercise.videoUrl && (() => {
            const source = getVideoSource(exercise.videoUrl);
            if (source.kind === 'file') {
              return <video controls playsInline src={source.url} className="max-h-72 w-full rounded-xl bg-black" />;
            }
            if (source.kind === 'embed') {
              return (
                <iframe
                  src={source.url}
                  title={`Video de ejecución: ${exercise.name}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="aspect-video w-full rounded-xl bg-black"
                />
              );
            }
            return (
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-center text-sm font-bold text-white"
              >
                <Play className="size-4 fill-current" /> Ver video demostrativo <ExternalLink className="size-4" />
              </a>
            );
          })()}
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
