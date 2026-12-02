import { BadgeCheck, Check, Clock, Shield } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { fmtNumber, parseDate } from '@/lib/format';
import { LEVEL_LABEL, jsDayToDow, DAY_LETTER } from '@/lib/labels';
import type { DayStatus, LevelInfo, RoutineSummary } from '@/types/api';
import { cx, PhotoBackdrop, ProgressBar } from './ui';

/** Tarjeta "GUERRERO · NIVEL 04 — 640 / 1.000 XP". */
export function LevelCard({ level, compact }: { level: LevelInfo; compact?: boolean }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gold-soft text-gold">
        <Shield className="size-6" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold uppercase text-gold">
            {level.title} · Nivel {String(level.level).padStart(2, '0')}
          </span>
          <span className="text-xs text-muted">
            {fmtNumber(level.xpInLevel)} / {fmtNumber(level.xpPerLevel)} XP
          </span>
        </div>
        <ProgressBar value={(level.xpInLevel / level.xpPerLevel) * 100} tone="gold" className="mt-2" />
        {!compact && (
          <div className="mt-2 text-xs text-muted">
            {fmtNumber(level.xpToNext)} XP para alcanzar el nivel {String(level.level + 1).padStart(2, '0')}
          </div>
        )}
      </div>
    </div>
  );
}

/** Fila de 7 días de la tarjeta de racha en Inicio. */
export function StreakWeek({ week }: { week: DayStatus[] }) {
  return (
    <div className="mt-4 grid grid-cols-7 gap-2">
      {week.map((d) => (
        <div key={d.date} className="flex flex-col items-center gap-2">
          <span className="text-xs text-muted">{DAY_LETTER[jsDayToDow(parseDate(d.date).getDay())]}</span>
          <span
            className={cx(
              'grid size-9 place-items-center rounded-xl',
              d.active ? 'bg-brand text-white' : d.today ? 'border border-ink/80 bg-surface-2' : 'bg-surface-2 text-subtle',
            )}
          >
            {d.active ? <Check className="size-4" strokeWidth={3} /> : <span className="size-1 rounded-full bg-current" />}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Tarjeta con foto para rutinas (Inicio, Plantillas). */
export function RoutinePhotoCard({ routine, className, footer }: { routine: RoutineSummary; className?: string; footer?: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  const official = routine.kind === 'TEMPLATE';
  return (
    <div className={cx('card overflow-hidden', className)}>
      <button onClick={() => navigate(`/train/routines/${routine.id}`, { state: { returnTo } })} className="relative block h-40 w-full text-left">
        <PhotoBackdrop url={routine.imageUrl} seed={routine.id} />
        <div className="relative flex h-full flex-col justify-between p-4">
          {official ? (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-black/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur">
              <BadgeCheck className="size-3.5" /> Admin · BerserkGym
            </span>
          ) : (
            <span />
          )}
          <div>
            {routine.category ? <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">{routine.category}</div> : null}
            <div className="display text-[32px]">{routine.name}</div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-muted">
              <Clock className="size-3.5" /> {routine.durationMin ?? '—'} min · {LEVEL_LABEL[routine.level]} · {routine.exerciseCount} ejercicios
            </div>
          </div>
        </div>
      </button>
      {footer}
    </div>
  );
}
