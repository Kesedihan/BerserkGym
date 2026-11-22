import { ChevronRight, Dumbbell, Wrench } from 'lucide-react';
import { cx } from '@/components/ui';
import { EQUIPMENT_STATUS_LABEL, MECHANIC_LABEL, MUSCLE_LABEL } from '@/lib/labels';
import type { Exercise } from '@/types/api';

export function ExerciseThumb({ exercise, size = 'md' }: { exercise: Exercise; size?: 'sm' | 'md' }) {
  return (
    <div
      className={cx(
        'grid shrink-0 place-items-center overflow-hidden rounded-xl text-muted',
        size === 'md' ? 'size-16' : 'size-12',
        exercise.available ? 'bg-[radial-gradient(circle_at_30%_20%,#3a2224,#1d1d20)]' : 'bg-[radial-gradient(circle_at_30%_20%,#3a2a1a,#1d1d20)]',
      )}
    >
      {exercise.imageUrl ? <img src={exercise.imageUrl} alt="" className="size-full object-cover" /> : <Dumbbell className="size-6" />}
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

export function ExerciseRow({ exercise, onClick, trailing }: { exercise: Exercise; onClick?: () => void; trailing?: React.ReactNode }) {
  return (
    <div className={cx('card p-3', !exercise.available && 'border-warn/20')}>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-4 text-left">
        <ExerciseThumb exercise={exercise} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{exercise.name}</div>
          <div className="truncate text-sm text-muted">
            {exercise.equipmentType}
            {exercise.equipmentCode ? ` · ${exercise.equipmentCode.replace(/^Máquina /, 'Máquina ')}` : ''}
          </div>
          <div className="mt-1 truncate text-xs text-subtle">
            {MUSCLE_LABEL[exercise.muscleGroup]} · {MECHANIC_LABEL[exercise.mechanic]}
            {exercise.available ? ' · Disponible' : ''}
          </div>
        </div>
        {trailing ?? (exercise.available ? <ChevronRight className="size-5 text-subtle" /> : <Wrench className="size-5 text-warn" />)}
      </button>
      <MaintenanceNotice exercise={exercise} />
    </div>
  );
}
