import { Calendar, Crown, Dumbbell, Flame, Lock, Mountain, Scale, Shield, Star, Swords, Users, Weight, type LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useRanks } from '@/api/hooks';
import { BodyMap } from '@/components/BodyMap';
import { LevelCard } from '@/components/gamification';
import { AppHeader } from '@/components/layout/AppHeader';
import { NotificationsButton } from '@/components/NotificationsButton';
import { cx, ErrorBox, PageTitle, ProgressBar, Segmented, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtKg, fmtNumber, pad2 } from '@/lib/format';
import { MUSCLE_LABEL } from '@/lib/labels';
import type { MuscleGroup, MuscleRank } from '@/types/api';

const MEDAL_ICON: Record<string, LucideIcon> = {
  dumbbell: Dumbbell, flame: Flame, shield: Shield, calendar: Calendar, crown: Crown, weight: Weight,
  mountain: Mountain, star: Star, scale: Scale, users: Users, swords: Swords,
};

const SIDE_LABELS: Record<'front' | 'back', { left: MuscleGroup[]; right: MuscleGroup[] }> = {
  front: { left: ['SHOULDERS', 'ARMS', 'LEGS'], right: ['CHEST', 'CORE', 'CALVES'] },
  back: { left: ['SHOULDERS', 'ARMS', 'LEGS'], right: ['BACK', 'GLUTES', 'CALVES'] },
};

function LevelTag({ rank, align }: { rank?: MuscleRank; align: 'left' | 'right' }) {
  if (!rank) return null;
  const tone = rank.tier === 'ELITE' ? 'text-gold border-gold' : rank.tier === 'STRENGTH' ? 'text-[#ff6f61] border-brand' : 'text-muted border-subtle';
  return (
    <div className={cx('w-full', align === 'right' && 'text-right')}>
      <div className="text-sm text-muted">{MUSCLE_LABEL[rank.muscle]}</div>
      <div className={cx('display border-b pb-1 text-[26px]', tone)}>Niv. {pad2(rank.level)}</div>
    </div>
  );
}

/** RF-09 / HU-07: "Forja tu leyenda" — mapa de calor muscular, nivel global y medallas. */
export default function RanksPage() {
  const { data, isLoading, error } = useRanks();
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [selected, setSelected] = useState<MuscleGroup | null>(null);

  const byMuscle = useMemo(() => Object.fromEntries((data?.muscles ?? []).map((m) => [m.muscle, m])) as Record<MuscleGroup, MuscleRank>, [data]);
  // Destacado: el seleccionado o el músculo más cerca de subir de nivel
  const highlight = useMemo(() => {
    if (!data) return null;
    if (selected) return byMuscle[selected];
    return [...data.muscles].filter((m) => m.totalVolumeKg > 0 && m.nextLevelAt).sort((a, b) => b.progressPct - a.progressPct)[0] ?? data.muscles[0];
  }, [data, selected, byMuscle]);

  if (isLoading) return <Spinner />;
  if (error || !data) return <ErrorBox message={apiError(error).message} />;

  const labels = SIDE_LABELS[side];

  return (
    <div>
      <AppHeader action={<NotificationsButton />} />
      <PageTitle title="Forja tu leyenda." subtitle="Cada kilo cuenta en la historia de tu cuerpo." />
      <div className="mt-6">
        <LevelCard level={data.level} />
      </div>

      <div className="card mt-4 p-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Tu mapa de fuerza</span>
          <Segmented
            size="sm"
            className="w-44 rounded-xl"
            value={side}
            onChange={setSide}
            options={[
              { value: 'front', label: 'Frente' },
              { value: 'back', label: 'Espalda' },
            ]}
          />
        </div>
        <div className="mt-3 grid grid-cols-[1fr_1.4fr_1fr] items-center gap-2">
          <div className="flex h-full flex-col justify-around gap-6 py-4">
            {labels.left.map((m) => (
              <button key={m} onClick={() => setSelected(m)} className="text-left">
                <LevelTag rank={byMuscle[m]} align="left" />
              </button>
            ))}
          </div>
          <div className="aspect-[1/2] w-full rounded-2xl bg-[radial-gradient(ellipse_at_center,#232327,#161618)]">
            <BodyMap ranks={data.muscles} side={side} />
          </div>
          <div className="flex h-full flex-col justify-around gap-6 py-4">
            {labels.right.map((m) => (
              <button key={m} onClick={() => setSelected(m)} className="text-right">
                <LevelTag rank={byMuscle[m]} align="right" />
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex justify-between text-[11px] text-muted">
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#5a5a60]" /> Base · 01–02</span>
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-brand" /> Fuerza · 03</span>
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-gold" /> Élite · 04+</span>
        </div>
        <p className="mt-2 text-[11px] text-subtle">Color según el volumen acumulado de tus entrenamientos, no la recuperación muscular.</p>
      </div>

      {highlight && (
        <div className={cx('card mt-4 p-4', highlight.tier === 'ELITE' ? 'border-gold/40 bg-gold-soft' : 'border-brand/30')}>
          <div className="flex items-center justify-between">
            <span className={cx('font-bold uppercase', highlight.tier === 'ELITE' ? 'text-gold' : 'text-[#ff6f61]')}>
              {MUSCLE_LABEL[highlight.muscle]} · Nivel {pad2(highlight.level)}
            </span>
            <span className="text-xs text-muted">{fmtKg(highlight.totalVolumeKg)} históricos</span>
          </div>
          <ProgressBar className="mt-3" value={highlight.progressPct} tone={highlight.tier === 'ELITE' ? 'gold' : 'brand'} />
          <div className="mt-2 text-xs text-muted">
            {highlight.bestOneRm > 0 ? `1RM estimado: ${fmtKg(highlight.bestOneRm, 1)} · ` : ''}
            {highlight.remainingKg != null ? `${fmtKg(highlight.remainingKg)} para el nivel ${pad2(highlight.level + 1)}` : 'Nivel máximo alcanzado'}
          </div>
        </div>
      )}

      <div className="mb-3 mt-8 flex items-end justify-between">
        <h2 className="display text-[26px]">Medallas de batalla</h2>
        <span className="pb-1 text-xs text-muted">
          {data.medalsEarned} / {data.medals.length}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[...data.medals].sort((a, b) => Number(b.earned) - Number(a.earned)).map((m) => {
          const Icon = m.earned ? MEDAL_ICON[m.icon] ?? Star : Lock;
          return (
            <div key={m.code} className="card flex flex-col items-center p-3 text-center">
              <div className={cx('grid size-12 place-items-center rounded-2xl', m.earned ? 'bg-gold-soft text-gold ring-1 ring-gold/50' : 'bg-surface-2 text-subtle')}>
                <Icon className="size-5" />
              </div>
              <div className="mt-2 text-sm font-semibold leading-tight">{m.name}</div>
              <div className="mt-0.5 text-[11px] leading-tight text-subtle">
                {m.earned ? m.description : `${fmtNumber(m.progress)} / ${fmtNumber(m.target)}`}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
