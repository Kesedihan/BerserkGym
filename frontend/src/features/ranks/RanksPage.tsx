import { Calendar, ChevronDown, Crown, Dumbbell, Flame, Lock, Mountain, Scale, Shield, Star, Swords, Users, Weight, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useMe, useMuscleExercises, useRanks } from '@/api/hooks';
import { BodyMap } from '@/components/BodyMap';
import { LevelCard } from '@/components/gamification';
import { AppHeader } from '@/components/layout/AppHeader';
import { NotificationsButton } from '@/components/NotificationsButton';
import { RankBadge, rankBadgeColor } from '@/components/RankBadge';
import { cx, ErrorBox, PageTitle, ProgressBar, Segmented, Sheet, SkeletonBlock, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtKg, fmtNumber, pad2 } from '@/lib/format';
import { MUSCLE_LABEL } from '@/lib/labels';
import type { Medal, MuscleGroup, MuscleRank, OverallRank, StrengthLiftRank } from '@/types/api';

const MEDAL_ICON: Record<string, LucideIcon> = {
  dumbbell: Dumbbell, flame: Flame, shield: Shield, calendar: Calendar, crown: Crown, weight: Weight,
  mountain: Mountain, star: Star, scale: Scale, users: Users, swords: Swords,
};

const RANK_TIERS = [
  { id: 'iron', name: 'Hierro', lower: 0, upper: 40 },
  { id: 'bronze', name: 'Bronce', lower: 40, upper: 65 },
  { id: 'silver', name: 'Plata', lower: 65, upper: 80 },
  { id: 'gold', name: 'Oro', lower: 80, upper: 90 },
  { id: 'ruby', name: 'Rubí', lower: 90, upper: 95 },
  { id: 'emerald', name: 'Esmeralda', lower: 95, upper: 98 },
  { id: 'diamond', name: 'Diamante', lower: 98, upper: 99.5 },
  { id: 'champion', name: 'Campeón', lower: 99.5, upper: 99.9 },
  { id: 'symmetric', name: 'Simétrico', lower: 99.9, upper: 100 },
] as const;
const USER_LEVEL_TIERS = [
  { name: 'Novato', range: 'Nivel 1–2' },
  { name: 'Guerrero', range: 'Nivel 3–5' },
  { name: 'Berserker', range: 'Nivel 6–9' },
  { name: 'Leyenda', range: 'Nivel 10+' },
];
const percentile = (value: number) => `${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(value)}%`;

function PercentileRankCard({ rank, rankedMuscles, totalMuscles }: { rank: OverallRank; rankedMuscles: number; totalMuscles: number }) {
  if (rank.status !== 'AVAILABLE') {
    return (
      <div className="card mt-4 p-4">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Promedio de rangos musculares</div>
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
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Promedio de rangos musculares</div>
          <div className="display mt-1 text-3xl text-gold">{rank.name}{rank.sublevel ? ` ${rank.sublevel}` : ''}</div>
          <div className="mt-1 text-xs text-muted">
            Promedio percentil {rank.percentile != null ? percentile(rank.percentile) : ''}
          </div>
        </div>
        <RankBadge rank={rank.name} size={64} />
        <div className="text-right">
          <div className="font-semibold">{rank.topPercent != null ? `Top ${fmtNumber(rank.topPercent, 1)}%` : 'Sin percentil'}</div>
          <div className="mt-0.5 text-xs text-muted">{rankedMuscles} de {totalMuscles} músculos con percentil</div>
        </div>
      </div>
      <ProgressBar className="mt-3" value={rank.progressPct} tone="gold" />
      <p className="mt-2 text-xs text-subtle">
        {rank.category ? `Categoría: ${rank.category}. ` : `Comparación por sexo y peso (${rank.weightBand}). `}
        Promedio de los músculos con registros comparables. La fuerza reciente aporta más peso, con un piso del 85% de tu mejor marca histórica.
      </p>
    </div>
  );
}

/** RF-09 / HU-07: "Forja tu leyenda" — mapa de calor muscular, nivel global y medallas. */
export default function RanksPage() {
  const { data, isLoading, error } = useRanks();
  const { data: me } = useMe();
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [activeMuscle, setActiveMuscle] = useState<MuscleGroup | null>(null);
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | null>(null);
  const [selectedMedal, setSelectedMedal] = useState<Medal | null>(null);
  const muscleExercises = useMuscleExercises(selectedMuscle);

  const byMuscle = useMemo(() => Object.fromEntries((data?.muscles ?? []).map((m) => [m.muscle, m])) as Record<MuscleGroup, MuscleRank>, [data]);
  useEffect(() => {
    setActiveMuscle(null);
    setSelectedMuscle(null);
  }, [side]);
  if (isLoading) return <RanksLoadingSkeleton />;
  if (error || !data) return <ErrorBox message={apiError(error).message} />;

  const SelectedMedalIcon = selectedMedal ? MEDAL_ICON[selectedMedal.icon] ?? Star : Star;
  const selectedRank = selectedMuscle ? byMuscle[selectedMuscle] : undefined;
  const rankedMuscleCount = data.muscles.filter((muscle) => muscle.percentile != null).length;

  return (
    <div>
      <AppHeader action={<NotificationsButton />} />
      <PageTitle title="Forja tu leyenda." subtitle="Tu rango global, mapa muscular y medallas." />
      <div className="mt-6">
        <LevelCard level={data.level} />
      </div>
      <PercentileRankCard rank={data.overallRank} rankedMuscles={rankedMuscleCount} totalMuscles={data.muscles.length} />
      <StrengthRanks lifts={data.strengthLifts} />

      <div className="card mt-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Tu mapa de rangos musculares</span>
          <div className="flex flex-wrap items-center gap-2">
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
            <span className="rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs font-medium text-muted">
              {me?.strengthReferenceSex === 'F' ? 'Mujer' : 'Hombre'}
            </span>
          </div>
        </div>
        <div className="mx-auto mt-4 w-full max-w-[300px]">
          <BodyMap
            ranks={data.muscles}
            side={side}
            sex={me?.strengthReferenceSex ?? 'M'}
            activeMuscle={activeMuscle}
            onActiveMuscleChange={setActiveMuscle}
            onMuscleClick={setSelectedMuscle}
          />
        </div>
        <p className="mt-2 text-center text-xs text-muted">Toca un músculo para ver su rango y tus ejercicios registrados.</p>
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

      <Sheet
        open={selectedMuscle !== null}
        onClose={() => setSelectedMuscle(null)}
        title={selectedMuscle ? MUSCLE_LABEL[selectedMuscle] : undefined}
        eyebrow="Rango muscular"
        subtitle="Tu progreso y los ejercicios que has entrenado"
      >
        {selectedMuscle && selectedRank && (
          <div className="space-y-5 py-2">
            <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4">
              <RankBadge rank={selectedRank.rankName} />
              <div className="min-w-0">
                <div className="display text-2xl text-gold">
                  {selectedRank.rankName
                    ? `${selectedRank.rankName} ${selectedRank.rankSublevel ?? ''}`
                    : `Nivel de volumen ${selectedRank.level}`}
                </div>
                <p className="mt-1 text-xs text-muted">
                  {selectedRank.percentile != null
                    ? `Percentil ${fmtNumber(selectedRank.percentile, 1)} · ${fmtNumber(selectedRank.cohortSize)} comparables`
                    : `${fmtNumber(selectedRank.totalVolumeKg)} kg de volumen · sin cohorte comparativa`}
                </p>
              </div>
            </div>

            <section>
              <h3 className="display text-xl">Ejercicios que has hecho</h3>
              {muscleExercises.isLoading ? (
                <div className="py-6"><Spinner /></div>
              ) : muscleExercises.error ? (
                <div className="mt-3"><ErrorBox message={apiError(muscleExercises.error).message} /></div>
              ) : muscleExercises.data?.length ? (
                <div className="mt-3 space-y-2">
                  {muscleExercises.data.map((exercise) => (
                    <div key={exercise.id} className="rounded-xl border border-line bg-surface p-3">
                      <div className="font-semibold">{exercise.name}</div>
                      <div className="mt-1 text-xs text-muted">
                        {fmtNumber(exercise.setCount)} series · {fmtNumber(exercise.totalVolumeKg)} kg de volumen
                      </div>
                      {exercise.bestEstimatedOneRmKg > 0 && (
                        <div className="mt-1 text-xs text-gold">
                          1RM estimado: {fmtKg(exercise.bestEstimatedOneRmKg, 1)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 rounded-xl bg-surface p-4 text-sm text-muted">
                  Aún no has registrado ejercicios para este músculo.
                </p>
              )}
            </section>
          </div>
        )}
      </Sheet>

      <details className="card mt-3 overflow-hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
          <span>
            <span className="block font-semibold">Niveles y rangos de usuario</span>
            <span className="mt-0.5 block text-xs text-muted">Tu progreso general y los rangos por percentil</span>
          </span>
          <ChevronDown className="size-5 shrink-0 text-muted" />
        </summary>
        <div className="border-t border-divider p-4">
          <div className="rounded-xl bg-surface-2 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">Tu nivel de usuario</div>
            <div className="mt-1 font-semibold text-gold">{data.level.title} · Nivel {pad2(data.level.level)}</div>
            <div className="mt-1 text-xs text-muted">
              Rango global por percentil: {data.overallRank.name
                ? `${data.overallRank.name}${data.overallRank.sublevel ? ` ${data.overallRank.sublevel}` : ''}`
                : 'Aún sin percentil comparativo'}
            </div>
          </div>

          <h3 className="mt-5 text-sm font-semibold">Niveles de usuario</h3>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {USER_LEVEL_TIERS.map((tier) => {
              const current = data.level.title === tier.name;
              return (
                <div
                  key={tier.name}
                  className={cx(
                    'rounded-xl border p-3',
                    current ? 'border-gold/70 bg-gold-soft/40' : 'border-line bg-surface-2',
                  )}
                >
                  <div className={cx('text-sm font-semibold', current ? 'text-gold' : 'text-ink')}>{tier.name}</div>
                  <div className="mt-1 text-[10px] text-muted">{tier.range}</div>
                  {current && <div className="mt-1 text-[9px] font-semibold text-gold">Nivel actual</div>}
                </div>
              );
            })}
          </div>

          <h3 className="mt-5 text-sm font-semibold">Rangos de usuario por percentil</h3>
          <p className="mt-1 text-xs text-muted">Niveles principales de comparación.</p>
          <style>{`
            [data-rank-card] {
              border-color: color-mix(in srgb, var(--rank-color) 20%, transparent);
              transition: border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease;
            }
            [data-rank-card]:hover {
              border-color: color-mix(in srgb, var(--rank-color) 75%, transparent);
              box-shadow: 0 0 16px color-mix(in srgb, var(--rank-color) 16%, transparent);
            }
          `}</style>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {RANK_TIERS.map((tier) => {
              const current = data.overallRank.name === tier.name;
              return (
                <div
                  key={tier.name}
                  data-rank-card
                  style={{ '--rank-color': rankBadgeColor(tier.id) } as CSSProperties}
                  className={cx(
                    'group flex items-center gap-2 rounded-lg border bg-surface-2 px-3 py-2',
                    current ? 'border-gold/70 bg-gold-soft/40' : 'border-line bg-surface-2',
                  )}
                >
                  <span className="transition-transform duration-200 group-hover:scale-105">
                    <RankBadge rank={tier.id} size={36} />
                  </span>
                  <div className="min-w-0">
                    <div className={cx('text-xs font-semibold', current ? 'text-gold' : 'text-ink')}>{tier.name}</div>
                    <div className="mt-0.5 text-[10px] text-muted">{percentile(tier.lower)}–{percentile(tier.upper)}</div>
                    {current && <div className="mt-1 text-[9px] font-semibold text-gold">Rango actual</div>}
                  </div>
                </div>
              );
            })}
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

function RanksLoadingSkeleton() {
  return (
    <div role="status" aria-label="Cargando rangos" aria-busy="true">
      <AppHeader action={<NotificationsButton />} />
      <PageTitle title="Forja tu leyenda." subtitle="Tu rango global, mapa muscular y medallas." />
      <div className="card mt-6 flex items-center gap-4 p-4">
        <SkeletonBlock className="size-12 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1 space-y-3">
          <SkeletonBlock className="h-4 w-2/3" />
          <SkeletonBlock className="h-2 w-full" />
          <SkeletonBlock className="h-3 w-1/2" />
        </div>
      </div>
      <div className="card mt-4 space-y-4 p-4">
        <SkeletonBlock className="h-4 w-2/5" />
        <SkeletonBlock className="h-8 w-1/2" />
        <SkeletonBlock className="h-2 w-full" />
      </div>
      <div className="card mt-4 space-y-4 p-4">
        <SkeletonBlock className="h-4 w-1/3" />
        <div className="grid grid-cols-2 gap-3">
          <SkeletonBlock className="h-20" />
          <SkeletonBlock className="h-20" />
        </div>
      </div>
      <div className="card mt-4 space-y-4 p-4">
        <SkeletonBlock className="h-4 w-1/2" />
        <SkeletonBlock className="h-64 w-full" />
      </div>
      <div className="card mt-4 space-y-4 p-4">
        <SkeletonBlock className="h-4 w-1/3" />
        <div className="grid grid-cols-4 gap-3">
          {Array.from({ length: 8 }, (_, index) => <SkeletonBlock key={index} className="aspect-square rounded-2xl" />)}
        </div>
      </div>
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
