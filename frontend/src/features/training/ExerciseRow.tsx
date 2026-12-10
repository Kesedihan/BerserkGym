import { Bookmark, ChevronRight, Dumbbell, Wrench } from 'lucide-react';
import { cx } from '@/components/ui';
import { resolveExerciseImageUrl, useCachedExerciseImageUrl } from '@/lib/exercise-image-cache';
import { EQUIPMENT_STATUS_LABEL, MUSCLE_LABEL } from '@/lib/labels';
import type { Exercise } from '@/types/api';

export const exerciseImageUrl = resolveExerciseImageUrl;

export function ExerciseImage({
  url,
  ...props
}: { url: string } & Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'>) {
  const resolvedUrl = exerciseImageUrl(url);
  const cachedUrl = useCachedExerciseImageUrl(resolvedUrl);
  return <img {...props} src={cachedUrl ?? resolvedUrl} />;
}

export function ExerciseThumb({ exercise, size = 'md' }: { exercise: Exercise; size?: 'sm' | 'md' }) {
  const imageUrl = exercise.imageUrl ?? exercise.imageUrls?.[0];

  return (
    <div
      className={cx(
        'grid shrink-0 place-items-center overflow-hidden rounded-xl text-muted',
        size === 'md' ? 'size-16' : 'size-12',
        exercise.available ? 'bg-[radial-gradient(circle_at_30%_20%,#3a2224,#1d1d20)]' : 'bg-[radial-gradient(circle_at_30%_20%,#3a2a1a,#1d1d20)]',
      )}
    >
      {imageUrl ? <ExerciseImage url={imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover" /> : <Dumbbell className="size-6" />}
    </div>
  );
}

/** Aviso de máquina en mantenimiento con alternativa (HU-04). */
export function MaintenanceNotice({ exercise }: { exercise: Exercise }) {
  if (exercise.available) return null;
  return (
    <div className="mt-3 rounded-xl bg-warn-soft px-4 py-3">
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-warn">
        <Wrench className="size-3.5" /> {EQUIPMENT_STATUS_LABEL[exercise.equipmentStatus ?? 'MAINTENANCE']} · {exercise.equipmentCode}
      </div>
      <p className="mt-1 text-sm text-warn/90">
        No disponible.{exercise.alternativeName ? ` Alternativa: ${exercise.alternativeName.toLowerCase()}.` : ''}
      </p>
    </div>
  );
}

export function ExerciseRow({
  exercise,
  onClick,
  trailing,
  actionLabel = 'Ver detalles',
  saved,
  onToggleSave,
}: {
  exercise: Exercise;
  onClick?: () => void;
  trailing?: React.ReactNode;
  actionLabel?: string;
  saved?: boolean;
  onToggleSave?: () => void;
}) {
  return (
    <div className={cx('card p-3', !exercise.available && 'border-warn/20')}>
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={onClick}
          disabled={!onClick}
          aria-label={`${actionLabel}: ${exercise.name}`}
          className="flex min-w-0 flex-1 items-center gap-4 text-left disabled:cursor-default"
        >
          <ExerciseThumb exercise={exercise} />
          <div className="min-w-0 flex-1">
            <div className="whitespace-normal break-words font-semibold">{exercise.name}</div>
            <div className="truncate text-sm text-muted">
              {exercise.equipmentType}
              {exercise.equipmentCode ? ` · ${exercise.equipmentCode.replace(/^Máquina /, 'Máquina ')}` : ''}
            </div>
            <div className="mt-1 truncate text-xs text-subtle">
              {MUSCLE_LABEL[exercise.muscleGroup]}{exercise.target ? ` · ${exercise.target}` : ''}
              {exercise.available ? ' · Disponible' : ''}
            </div>
          </div>
          {trailing ?? (exercise.available ? <ChevronRight className="size-5 shrink-0 text-subtle" /> : <Wrench className="size-5 shrink-0 text-warn" />)}
        </button>
        {onToggleSave && (
          <button
            type="button"
            onClick={onToggleSave}
            className="grid size-10 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-surface-2 hover:text-brand"
            aria-label={saved ? 'Quitar de guardados' : 'Guardar ejercicio'}
            aria-pressed={!!saved}
            title={saved ? 'Quitar de guardados' : 'Guardar ejercicio'}
          >
            <Bookmark className="size-5" fill={saved ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>
      <MaintenanceNotice exercise={exercise} />
    </div>
  );
}
