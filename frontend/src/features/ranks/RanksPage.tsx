import { Calendar, ChevronDown, Crown, Dumbbell, Flame, Lock, Mountain, Scale, Shield, Star, Swords, Users, Weight, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useMe, useMuscleExercises, useRanks } from '@/api/hooks';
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
const USER_LEVEL_TIERS = [
  { name: 'Novato', range: 'Nivel 1–2' },
  { name: 'Guerrero', range: 'Nivel 3–5' },
  { name: 'Berserker', range: 'Nivel 6–9' },
  { name: 'Leyenda', range: 'Nivel 10+' },
];
const percentile = (value: number) => `${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(value)}%`;

const BADGES: Record<string, { color: string; points: string }> = {
  Hierro: { color: '#78716C', points: '24,2 39,10 39,28 24,42 9,28 9,10' },
  Bronce: { color: '#B87333', points: '24,2 30,8 39,7 40,16 45,24 39,31 38,40 29,39 24,46 17,40 8,41 8,32 2,24 8,16 7,7 17,8' },
  Plata: { color: '#CBD5E1', points: '24,2 43,16 36,40 12,40 5,16' },
  Oro: { color: '#EAB308', points: '24,2 29,15 43,11 37,24 47,33 33,33 29,47 21,35 8,41 14,27 2,19 17,18' },
  Rubí: { color: '#E11D48', points: '24,2 31,8 40,5 41,15 47,22 41,29 43,39 33,39 24,46 17,39 7,41 8,31 2,23 9,16 8,7 18,9' },
  Esmeralda: { color: '#10B981', points: '24,2 41,10 39,29 24,44 9,29 7,10' },
  Diamante: { color: '#38BDF8', points: '24,2 34,14 46,24 34,34 24,46 14,34 2,24 14,14' },
  Campeón: { color: '#8B5CF6', points: '8,5 17,10 24,2 31,10 40,5 39,16 47,24 39,32 40,43 30,39 24,47 17,39 7,43 9,32 2,24 9,16' },
  Simétrico: { color: '#FAFAFA', points: '24,2 30,18 47,18 34,28 39,45 24,35 9,45 14,28 1,18 18,18' },
};

function RankInsignia({ name, size = 56 }: { name: string | null; size?: number }) {
  const badge = name ? BADGES[name] : null;
  if (!badge) return <div className="size-14 rounded-full border border-line bg-surface-2" />;
  return (
    <svg
      aria-label={`Insignia de rango ${name}`}
      role="img"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={name === 'Simétrico' ? 'drop-shadow-[0_0_8px_rgba(250,250,250,0.5)]' : 'drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)]'}
    >
      <polygon points={badge.points} fill={badge.color} stroke="rgba(255,255,255,0.7)" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="8" fill="#121212" fillOpacity="0.72" stroke="rgba(255,255,255,0.7)" strokeWidth="1" />
      <path d="m24 18 1.8 3.8 4.2.6-3 2.9.7 4.1-3.7-2-3.7 2 .7-4.1-3-2.9 4.2-.6z" fill="#FAFAFA" />
    </svg>
  );
}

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
        <RankInsignia name={rank.name} size={64} />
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
  if (isLoading) return <Spinner />;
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
              <RankInsignia name={selectedRank.rankName} />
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
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {RANK_TIERS.map((tier) => {
              const current = data.overallRank.name === tier.name;
              return (
                <div
                  key={tier.name}
                  className={cx(
                    'flex items-center gap-2 rounded-lg border px-3 py-2',
                    current ? 'border-gold/70 bg-gold-soft/40' : 'border-line bg-surface-2',
                  )}
                >
                  <RankInsignia name={tier.name} size={36} />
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
