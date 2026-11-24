import { Calendar, ChevronDown, Crown, Dumbbell, Flame, Lock, Mountain, Scale, Shield, Star, Swords, Users, Weight, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useMe, useRanks } from '@/api/hooks';
import { BodyMap } from '@/components/BodyMap';
import { LevelCard } from '@/components/gamification';
import { AppHeader } from '@/components/layout/AppHeader';
import { NotificationsButton } from '@/components/NotificationsButton';
import { cx, ErrorBox, PageTitle, ProgressBar, Segmented, Sheet, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtKg, fmtNumber, pad2 } from '@/lib/format';
import { MUSCLE_LABEL } from '@/lib/labels';
import type { Medal, MuscleGroup, MuscleRank, OverallRank, StrengthLiftRank } from '@/types/api';

const MEDAL_ICON: Record<string, LucideIcon> = {
  dumbbell: Dumbbell, flame: Flame, shield: Shield, calendar: Calendar, crown: Crown, weight: Weight,
  mountain: Mountain, star: Star, scale: Scale, users: Users, swords: Swords,
};

const SIDE_LABELS: Record<'front' | 'back', { left: MuscleGroup[]; right: MuscleGroup[] }> = {
  front: { left: ['SHOULDERS', 'BICEPS', 'QUADRICEPS'], right: ['CHEST', 'CORE', 'FOREARMS', 'CALVES'] },
  back: { left: ['SHOULDERS', 'TRICEPS', 'HAMSTRINGS'], right: ['BACK', 'FOREARMS', 'GLUTES', 'CALVES'] },
};

const RANK_TIERS = [
  { name: 'Hierro', lower: 0, upper: 40 },
  { name: 'Bronce', lower: 40, upper: 65 },
  { name: 'Plata', lower: 65, upper: 80 },
  { name: 'Oro', lower: 80, upper: 90 },
  { name: 'Rubí', lower: 90, upper: 95 },
  { name: 'Esmeralda', lower: 95, upper: 98 },
  { name: 'Diamante', lower: 98, upper: 99.5 },
  { name: 'Campeón', lower: 99.5, upper: 99.9 },
  { name: 'Simétrico', lower: 99.9, upper: 100 },
];
const SUBLEVELS = ['I', 'II', 'III'];
const percentile = (value: number) => `${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(value)}%`;
const RANK_BANDS = RANK_TIERS.flatMap((tier) => {
  if (tier.name === 'Simétrico') return [{ name: tier.name, range: `${percentile(tier.lower)}–${percentile(tier.upper)}` }];
  const width = (tier.upper - tier.lower) / SUBLEVELS.length;
  return SUBLEVELS.map((sublevel, index) => {
    const lower = tier.lower + width * index;
    const upper = lower + width;
    return { name: `${tier.name} ${sublevel}`, range: `${percentile(lower)}–${percentile(upper)}` };
  });
});

function LevelTag({
  rank,
  align,
  active,
  onActiveChange,
}: {
  rank?: MuscleRank;
  align: 'left' | 'right';
  active: boolean;
  onActiveChange: (muscle: MuscleGroup | null) => void;
}) {
  if (!rank) return null;
  const tone = rank.rankName === 'Simétrico' || rank.rankName === 'Campeón'
    ? 'text-gold border-gold' : rank.rankName ? 'text-[#ff8a80] border-brand' : 'text-ink border-subtle';
  return (
    <button
      type="button"
      aria-pressed={active}
      onMouseEnter={() => onActiveChange(rank.muscle)}
      onMouseLeave={() => onActiveChange(null)}
      onFocus={() => onActiveChange(rank.muscle)}
      onBlur={() => onActiveChange(null)}
      onClick={() => onActiveChange(rank.muscle)}
      className={cx(
        'w-full rounded-xl border p-3 text-left transition duration-200',
        align === 'right' && 'text-right',
        active
          ? 'border-gold/70 bg-[#27272A] shadow-[0_0_16px_rgba(234,179,8,0.12)]'
          : 'border-[#3F3F46] bg-[#1E1E1E] hover:border-white/30 hover:bg-[#242426]',
      )}
    >
      <div className="text-sm text-muted">{MUSCLE_LABEL[rank.muscle]}</div>
      <div className={cx('display border-b pb-1 text-[22px]', tone)}>
        {rank.rankName ? `${rank.rankName} ${rank.rankSublevel ?? ''}` : `Nivel de volumen ${rank.level}`}
      </div>
      <div className="mt-1 text-[10px] leading-tight text-subtle">
        {rank.rankName && rank.percentile != null
          ? `Percentil ${fmtNumber(rank.percentile, 1)} · ${fmtNumber(rank.cohortSize)} ${rank.comparisonSource === 'OPENPOWERLIFTING' ? 'resultados de referencia' : 'atletas comparables'}`
          : `${fmtNumber(rank.totalVolumeKg)} kg de volumen · sin cohorte comparativa`}
      </div>
      {rank.comparisonSource === 'LOCAL_COHORT' && rank.cohortSize < 10 && (
        <div className="mt-0.5 text-[9px] text-gold">Muestra local inicial</div>
      )}
      {rank.comparisonSource === 'OPENPOWERLIFTING' && (
        <div className="mt-0.5 text-[9px] font-medium text-gold">Estándar competitivo</div>
      )}
    </button>
  );
}

function PercentileRankCard({ rank }: { rank: OverallRank }) {
  if (rank.status !== 'AVAILABLE') {
    return (
      <div className="card mt-4 p-4">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Rango global por percentil</div>
        <div className="mt-2 font-semibold">
          {rank.status === 'MISSING_REFERENCE_PROFILE'
            ? 'Completa tu perfil para calcular tu rango'
            : rank.status === 'NO_RANK_DATA' ? 'Registra entrenamientos para calcular tu rango' : 'Sin muestra local suficiente'}
        </div>
        {rank.category && <p className="mt-1 text-xs font-medium text-gold">Categoría: {rank.category}</p>}
        <p className="mt-1 text-xs text-subtle">
          {rank.status === 'MISSING_REFERENCE_PROFILE'
            ? 'Necesitamos tu sexo de referencia y peso corporal para comparar rangos.'
            : rank.status === 'NO_RANK_DATA'
              ? 'Todavía no hay marcas para comparar. Press de banca, sentadilla y peso muerto se contrastan con resultados reales de OpenPowerlifting.'
              : 'Para comparar un músculo se necesitan al menos dos atletas con sexo y peso corporal similares. Los levantamientos con estándares reales usan resultados de OpenPowerlifting.'}
        </p>
      </div>
    );
  }
  return (
    <div className="card mt-4 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Rango global por percentil</div>
          <div className="display mt-1 text-3xl text-gold">{rank.name}{rank.sublevel ? ` ${rank.sublevel}` : ''}</div>
        </div>
        <div className="text-right">
          <div className="font-semibold">{rank.topPercent != null ? `Top ${fmtNumber(rank.topPercent, 1)}%` : 'Sin percentil'}</div>
          <div className="mt-0.5 text-xs text-muted">{fmtNumber(rank.cohortSize)} atletas en cohorte local</div>
        </div>
      </div>
      <ProgressBar className="mt-3" value={rank.progressPct} tone="gold" />
      {rank.cohortSize < 10 && (
        <p className="mt-2 text-[11px] text-gold">Muestra exploratoria; el percentil será más estable con más atletas comparables.</p>
      )}
      <p className="mt-2 text-xs text-subtle">
        {rank.category ? `Categoría: ${rank.category}. ` : `Comparación por sexo y peso (${rank.weightBand}). `}
        Promedio equilibrado de los grupos musculares. La fuerza reciente aporta más peso, con un piso del 85% de tu mejor marca histórica.
      </p>
    </div>
  );
}

/** RF-09 / HU-07: "Forja tu leyenda" — mapa de calor muscular, nivel global y medallas. */
export default function RanksPage() {
  const { data, isLoading, error } = useRanks();
  const { data: me } = useMe();
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [mapSex, setMapSex] = useState<'M' | 'F'>(me?.strengthReferenceSex ?? 'M');
  const [activeMuscle, setActiveMuscle] = useState<MuscleGroup | null>(null);
  const [selectedMedal, setSelectedMedal] = useState<Medal | null>(null);

  const byMuscle = useMemo(() => Object.fromEntries((data?.muscles ?? []).map((m) => [m.muscle, m])) as Record<MuscleGroup, MuscleRank>, [data]);
  useEffect(() => {
    if (me?.strengthReferenceSex) setMapSex(me.strengthReferenceSex);
  }, [me?.strengthReferenceSex]);
  useEffect(() => setActiveMuscle(null), [side]);
  if (isLoading) return <Spinner />;
  if (error || !data) return <ErrorBox message={apiError(error).message} />;

  const labels = SIDE_LABELS[side];
  const SelectedMedalIcon = selectedMedal ? MEDAL_ICON[selectedMedal.icon] ?? Star : Star;

  return (
    <div>
      <AppHeader action={<NotificationsButton />} />
      <PageTitle title="Forja tu leyenda." subtitle="Tu rango global, mapa muscular y medallas." />
      <div className="mt-6">
        <LevelCard level={data.level} />
      </div>
      <PercentileRankCard rank={data.overallRank} />
      <StrengthRanks lifts={data.strengthLifts} />

      <div className="card mt-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Tu mapa de rangos musculares</span>
          <div className="flex flex-wrap gap-2">
            <Segmented
              size="sm"
              className="w-40 rounded-xl"
              value={side}
              onChange={setSide}
              options={[
                { value: 'front', label: 'Frente' },
                { value: 'back', label: 'Espalda' },
              ]}
            />
            <Segmented
              size="sm"
              className="w-40 rounded-xl"
              value={mapSex}
              onChange={setMapSex}
              options={[
                { value: 'M', label: 'Hombre' },
                { value: 'F', label: 'Mujer' },
              ]}
            />
          </div>
        </div>
        <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(220px,0.8fr)_minmax(0,1fr)]">
          <div className="order-1 mx-auto w-full max-w-[300px] lg:order-2 lg:max-w-none">
            <BodyMap
              ranks={data.muscles}
              side={side}
              sex={mapSex}
              activeMuscle={activeMuscle}
              onActiveMuscleChange={setActiveMuscle}
            />
          </div>
          <div className="order-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:order-1 lg:flex lg:flex-col lg:justify-around">
            {labels.left.map((m) => (
              <LevelTag
                key={m}
                rank={byMuscle[m]}
                align="left"
                active={activeMuscle === m}
                onActiveChange={setActiveMuscle}
              />
            ))}
          </div>
          <div className="order-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:flex-col lg:justify-around">
            {labels.right.map((m) => (
              <LevelTag
                key={m}
                rank={byMuscle[m]}
                align="right"
                active={activeMuscle === m}
                onActiveChange={setActiveMuscle}
              />
            ))}
          </div>
        </div>
        <div className="mt-3 flex justify-between text-[11px] text-muted">
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#78716C]" /> Hierro</span>
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#EAB308]" /> Oro</span>
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#FAFAFA]" /> Simétrico</span>
        </div>
        <p className="mt-2 text-[11px] text-subtle">
          El color representa el rango comparativo cuando hay cohorte; si aún no la hay, representa el nivel de volumen.
          Los percentiles se dividen en tres subniveles (I, II, III). Cardio no tiene rango de fuerza.
        </p>
      </div>

      <details className="card mt-3 overflow-hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
          <span>
            <span className="block font-semibold">Niveles de usuario por percentil</span>
            <span className="mt-0.5 block text-xs text-muted">Tu rango global y la escala completa de niveles</span>
          </span>
          <ChevronDown className="size-5 shrink-0 text-muted" />
        </summary>
        <div className="border-t border-line p-4">
          <div className="rounded-xl bg-surface-2 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">Tu nivel de usuario</div>
            <div className="mt-1 font-semibold text-gold">{data.level.title} · Nivel {pad2(data.level.level)}</div>
            <div className="mt-1 text-xs text-muted">
              Rango global por percentil: {data.overallRank.name
                ? `${data.overallRank.name}${data.overallRank.sublevel ? ` ${data.overallRank.sublevel}` : ''}`
                : 'Aún sin percentil comparativo'}
            </div>
          </div>

          <h3 className="mt-5 text-sm font-semibold">Rangos de usuario por percentil</h3>
          <p className="mt-1 text-xs text-muted">Cada rango se divide en tres subniveles, excepto Simétrico.</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {RANK_BANDS.map((band) => (
              <div key={band.name} className="rounded-lg border border-line px-3 py-2">
                <div className="text-xs font-semibold">{band.name}</div>
                <div className="mt-0.5 text-[10px] text-muted">{band.range} de la cohorte</div>
              </div>
            ))}
          </div>
        </div>
      </details>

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
            <button key={m.code} onClick={() => setSelectedMedal(m)} className="card flex flex-col items-center p-3 text-center">
              <div className={cx('grid size-12 place-items-center rounded-2xl', m.earned ? 'bg-gold-soft text-gold ring-1 ring-gold/50' : 'bg-surface-2 text-subtle')}>
                <Icon className="size-5" />
              </div>
              <div className="mt-2 text-sm font-semibold leading-tight">{m.name}</div>
              <div className="mt-0.5 line-clamp-2 text-[11px] leading-tight text-subtle">
                {m.description}
              </div>
              <div className="mt-1 text-[10px] font-semibold text-muted">
                {fmtNumber(m.progress)} / {fmtNumber(m.target)}
              </div>
            </button>
          );
        })}
      </div>
      <Sheet open={!!selectedMedal} onClose={() => setSelectedMedal(null)}>
        {selectedMedal && (
          <div className="py-2">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-gold-soft text-gold">
              <SelectedMedalIcon className="size-7" />
            </div>
            <h2 className="display mt-3 text-center text-3xl">{selectedMedal.name}</h2>
            <p className="mt-2 text-center text-sm text-muted">{selectedMedal.description}</p>
            <div className="card mt-4 p-4">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted">{selectedMedal.criterion}</span>
                <span className="font-semibold">{fmtNumber(selectedMedal.progress)} / {fmtNumber(selectedMedal.target)}</span>
              </div>
              <ProgressBar className="mt-3" value={selectedMedal.progress / selectedMedal.target * 100} tone={selectedMedal.earned ? 'gold' : 'brand'} />
              <p className="mt-2 text-xs text-subtle">
                {selectedMedal.earned ? 'Medalla obtenida.' : 'El progreso se actualiza automáticamente con tu actividad.'}
              </p>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function StrengthRanks({ lifts }: { lifts: StrengthLiftRank[] }) {
  const [open, setOpen] = useState(false);
  const statusText: Record<StrengthLiftRank['status'], string> = {
    NO_LIFT_DATA: 'Registra una serie de 1 a 10 repeticiones en este ejercicio.',
    MISSING_WEIGHT: 'Actualiza tu peso corporal para calcular la fuerza relativa.',
    MISSING_REFERENCE_PROFILE: 'Configura tu año de nacimiento y categoría en Perfil > Ajustes para ver el percentil.',
    NO_COHORT: 'No hay una muestra competitiva suficiente para tu grupo; se muestra solo tu relación fuerza/peso.',
    AVAILABLE: '',
  };

  return (
    <div className="card mt-4 p-4">
      <button type="button" className="flex w-full items-center justify-between gap-3 text-left" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">Fuerza relativa</span>
          <span className="mt-1 block text-xs text-subtle">Press de banca, sentadilla y peso muerto</span>
        </span>
        <ChevronDown className={cx('size-5 shrink-0 text-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <>
          <p className="mt-3 text-xs text-subtle">
            Mejor 1RM estimado con series de hasta 10 repeticiones, dividido por tu peso corporal. Se compara con resultados Raw de{' '}
            <a className="text-brand underline" href="https://www.openpowerlifting.org" target="_blank" rel="noreferrer">OpenPowerlifting</a>;
            es orientativo y no una norma para la población general.
          </p>
          <div className="mt-3 space-y-3">
            {lifts.map((lift) => (
              <div key={lift.lift} className="rounded-xl bg-surface-2 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold">{lift.name}</div>
                    <div className="mt-0.5 text-xs text-muted">
                      {lift.estimatedOneRmKg != null ? `1RM estimado: ${fmtKg(lift.estimatedOneRmKg, 1)}` : 'Sin marca todavía'}
                      {lift.relativeToBodyweight != null ? ` · ${fmtNumber(lift.relativeToBodyweight, 2)}× tu peso` : ''}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-semibold text-[#ff8a80]">{lift.levelName ?? 'Sin nivel'}</div>
                    {lift.level != null && <div className="text-xs text-muted">Nivel {pad2(lift.level)} / 05</div>}
                  </div>
                </div>
                {lift.status === 'AVAILABLE' ? (
                  <>
                    <ProgressBar className="mt-2" value={lift.progressPct} tone={lift.level === 5 ? 'gold' : 'brand'} />
                    <div className="mt-1 text-[11px] text-muted">
                      {lift.remainingKg != null ? `${fmtKg(lift.remainingKg, 1)} para el siguiente percentil` : 'En el 5 % superior de esta cohorte'}
                      {lift.sampleSize != null && lift.referenceBand ? ` · ${lift.referenceBand} · ${fmtNumber(lift.sampleSize)} resultados` : ''}
                    </div>
                  </>
                ) : (
                  <div className="mt-2 text-[11px] text-muted">{statusText[lift.status]}</div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
