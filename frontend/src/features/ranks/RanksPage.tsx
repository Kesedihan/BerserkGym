import { Calendar, Crown, Dumbbell, Flame, Lock, Mountain, Scale, Shield, Star, Swords, Users, Weight, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useMe, useMuscleExercises, useProfile, useRanks } from '@/api/hooks';
import { BodyMap } from '@/components/BodyMap';
import { LevelCard } from '@/components/gamification';
import { AppHeader } from '@/components/layout/AppHeader';
import { NotificationsButton } from '@/components/NotificationsButton';
import { RankBadge } from '@/components/RankBadge';
import { ErrorBox, InfoPopover, PageTitle, ProgressBar, Segmented, Sheet, Spinner, cx } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtKg, fmtNumber } from '@/lib/format';
import { MUSCLE_LABEL } from '@/lib/labels';
import type { Medal, MuscleGroup } from '@/types/api';
import { MuscleStrengthLevelsCard } from './MuscleStrengthLevelsCard';
import { calculateMuscleStrengthLevels, MUSCLE_STRENGTH_LEVEL_COLORS, MUSCLE_STRENGTH_LEVELS } from './muscle-strength-levels';

const MEDAL_ICON: Record<string, LucideIcon> = {
  dumbbell: Dumbbell, flame: Flame, shield: Shield, calendar: Calendar, crown: Crown, weight: Weight,
  mountain: Mountain, star: Star, scale: Scale, users: Users, swords: Swords,
};

const USER_LEVEL_TIERS = [
  { name: 'Novato', min: 1, max: 2 },
  { name: 'Guerrero', min: 3, max: 5 },
  { name: 'Berserker', min: 6, max: 9 },
  { name: 'Leyenda', min: 10, max: Number.POSITIVE_INFINITY },
];

export default function RanksPage() {
  const { data, isLoading, error } = useRanks();
  const { data: profile } = useProfile();
  const { data: me } = useMe();
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [activeMuscle, setActiveMuscle] = useState<MuscleGroup | null>(null);
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | null>(null);
  const [selectedMedal, setSelectedMedal] = useState<Medal | null>(null);
  const muscleExercises = useMuscleExercises(selectedMuscle);
  const muscleLevels = useMemo(
    () => calculateMuscleStrengthLevels(data?.muscles ?? [], profile?.weightKg),
    [data?.muscles, profile?.weightKg],
  );
  const personalLevels = useMemo(() => {
    const levels: Partial<Record<MuscleGroup, number>> = {};
    for (const muscle of muscleLevels) {
      if (muscle.oneRmKg !== null) levels[muscle.muscle] = muscle.level;
    }
    return levels;
  }, [muscleLevels]);
  const trainedMuscles = muscleLevels.filter((muscle) => muscle.oneRmKg !== null);

  useEffect(() => {
    setActiveMuscle(null);
    setSelectedMuscle(null);
  }, [side]);

  if (isLoading && !data) return <Spinner className="min-h-dvh" />;
  if (!data) return <ErrorBox message={apiError(error).message} />;

  const SelectedMedalIcon = selectedMedal ? MEDAL_ICON[selectedMedal.icon] ?? Star : Star;
  const nextMedal = data.medals
    .filter((medal) => !medal.earned)
    .sort((a, b) => (b.target ? b.progress / b.target : 0) - (a.target ? a.progress / a.target : 0))[0];
  const activeMuscleLevel = muscleLevels.find((muscle) => muscle.muscle === activeMuscle);
  const selectedMuscleLevel = muscleLevels.find((muscle) => muscle.muscle === selectedMuscle);

  return (
    <div>
      <AppHeader action={<NotificationsButton />} />
      <PageTitle title="Niveles y rangos" />
      <div className="mt-6">
        <LevelCard level={data.level} />
      </div>
      <div className="mt-4">
        <MuscleStrengthLevelsCard
          muscleRanks={data.muscles}
          bodyWeightKg={profile?.weightKg}
          isLoading={isLoading}
          error={error}
          onSelect={setSelectedMuscle}
        />
      </div>

      <section className="card mt-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            <h2 className="font-semibold">Músculos entrenados</h2>
            <InfoPopover label="Cómo leer el mapa muscular">
              El mapa colorea los grupos con un 1RM estimado registrado según tu nivel personal. Es una guía visual: algunas zonas representan músculos cercanos. Abre la lista de niveles para consultar cada grupo por separado. Las zonas grises aún no tienen una marca válida.
            </InfoPopover>
          </div>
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
        </div>
        <p className="mt-1 text-xs text-muted">
          {trainedMuscles.length} de {muscleLevels.length} grupos con un 1RM estimado registrado.
        </p>
        <div className="mx-auto mt-3 w-full max-w-[300px]">
          <BodyMap
            ranks={data.muscles}
            personalLevels={personalLevels}
            side={side}
            sex={me?.strengthReferenceSex ?? 'M'}
            activeMuscle={activeMuscle}
            onActiveMuscleChange={setActiveMuscle}
            onMuscleClick={(muscle) => {
              if (trainedMuscles.some((item) => item.muscle === muscle)) setSelectedMuscle(muscle);
            }}
          />
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-2">
          <span className="flex items-center gap-1.5 text-[10px] text-muted">
            <span className="size-2.5 rounded-full bg-[#27272A]" /> Sin datos
          </span>
          {MUSCLE_STRENGTH_LEVELS.map((level, index) => (
            <span key={level.level} className="flex items-center gap-1.5 text-[10px] text-muted">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: MUSCLE_STRENGTH_LEVEL_COLORS[index] }} />
              {level.title}
            </span>
          ))}
        </div>
        <p className="mt-2 text-center text-[11px] text-subtle">
          {activeMuscle && activeMuscleLevel
            ? `${MUSCLE_LABEL[activeMuscle]} · ${activeMuscleLevel.levelTitle}`
            : 'Toca un músculo con color para ver tus ejercicios y progreso.'}
        </p>
      </section>

      <details className="card mt-4 overflow-hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 p-4">
          <span>
            <span className="block font-semibold">Niveles y rangos</span>
            <span className="mt-0.5 block text-xs text-muted">Progresión general y rangos personales por músculo</span>
          </span>
          <span className="text-sm text-brand">Ver</span>
        </summary>
        <div className="border-t border-divider p-4">
          <h3 className="text-sm font-semibold">Nivel global de experiencia (XP)</h3>
          <p className="mt-1 text-xs text-muted">Esta progresión incluye Leyenda y depende de la experiencia obtenida en la app.</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {USER_LEVEL_TIERS.map((tier) => {
              const current = data.level.level >= tier.min && data.level.level <= tier.max;
              return (
                <div key={tier.name} className={cx(
                  'rounded-xl border p-3',
                  current ? 'border-gold/70 bg-gold-soft/40' : 'border-line bg-surface-2',
                )}>
                  <div className={cx('text-sm font-semibold', current ? 'text-gold' : 'text-ink')}>{tier.name}</div>
                  <div className="mt-1 text-[10px] text-muted">
                    {tier.max === Number.POSITIVE_INFINITY ? `Nivel ${tier.min}+` : `Niveles ${tier.min}–${tier.max}`}
                  </div>
                  {current && <div className="mt-1 text-[9px] font-semibold text-gold">Nivel actual</div>}
                </div>
              );
            })}
          </div>

          <h3 className="mt-5 text-sm font-semibold">Rangos de fuerza por músculo</h3>
          <p className="mt-1 text-xs text-muted">Cada grupo avanza por separado según su 1RM estimado y tu peso corporal; Mítico · Diamante es el rango máximo de fuerza.</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {MUSCLE_STRENGTH_LEVELS.map((level) => (
              <div key={level.level} className="flex min-w-0 items-center gap-2 rounded-lg border border-line bg-surface-2 px-2 py-2 sm:px-3">
                <RankBadge rank={level.badge} size={40} />
                <div className="min-w-0">
                  <div className="break-words text-xs font-semibold">{level.title}</div>
                  <div className="text-[10px] text-muted">Nivel {level.level} de {MUSCLE_STRENGTH_LEVELS.length}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </details>

      <section className="card mt-4 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="display text-2xl">Medallas</h2>
            <p className="mt-0.5 text-xs text-muted">{data.medalsEarned} de {data.medals.length} obtenidas</p>
          </div>
          <div className="grid size-11 place-items-center rounded-xl bg-gold-soft text-gold">
            <Star className="size-5" />
          </div>
        </div>
        {nextMedal && (
          <button type="button" onClick={() => setSelectedMedal(nextMedal)} className="mt-3 w-full rounded-xl bg-surface-2 p-3 text-left">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-semibold">Siguiente · {nextMedal.name}</span>
              <span className="shrink-0 text-xs text-muted">{fmtNumber(nextMedal.progress)} / {fmtNumber(nextMedal.target)}</span>
            </div>
            <ProgressBar className="mt-2" value={nextMedal.target ? nextMedal.progress / nextMedal.target * 100 : 0} tone="gold" />
          </button>
        )}
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-brand">
            Ver todas las medallas
          </summary>
          <div className="grid grid-cols-3 gap-2">
            {[...data.medals].sort((a, b) => Number(b.earned) - Number(a.earned)).map((medal) => {
              const Icon = medal.earned ? MEDAL_ICON[medal.icon] ?? Star : Lock;
              return (
                <button key={medal.code} onClick={() => setSelectedMedal(medal)} className="flex min-h-24 flex-col items-center justify-center rounded-xl border border-line bg-surface-2 p-2 text-center transition hover:border-gold/50">
                  <span className={cx('grid size-10 place-items-center rounded-xl', medal.earned ? 'bg-gold-soft text-gold ring-1 ring-gold/50' : 'text-subtle')}>
                    <Icon className="size-5" />
                  </span>
                  <span className="mt-1.5 line-clamp-2 text-xs font-semibold leading-tight">{medal.name}</span>
                  <span className="mt-1 text-[10px] text-muted">{medal.earned ? 'Obtenida' : `${fmtNumber(medal.progress)} / ${fmtNumber(medal.target)}`}</span>
                </button>
              );
            })}
          </div>
        </details>
      </section>

      <Sheet
        open={selectedMuscle !== null}
        onClose={() => setSelectedMuscle(null)}
        title={selectedMuscleLevel?.label ?? (selectedMuscle ? MUSCLE_LABEL[selectedMuscle] : 'Músculo')}
        eyebrow="Rango personal"
        subtitle="Tu progreso y los ejercicios que has entrenado"
      >
        {selectedMuscleLevel && (
          <div className="space-y-5 py-2">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
              <div className="flex min-w-0 items-center gap-2">
                <RankBadge rank={MUSCLE_STRENGTH_LEVELS[selectedMuscleLevel.level - 1].badge} size={44} />
                <div className="min-w-0">
                  <div
                    className="break-words text-xs font-semibold"
                    style={{ color: MUSCLE_STRENGTH_LEVELS[selectedMuscleLevel.level - 1].color }}
                  >
                    {selectedMuscleLevel.levelTitle}
                  </div>
                  <div className="mt-1 text-xs text-muted">Mejor 1RM estimado</div>
                </div>
              </div>
              <div className="display shrink-0 text-2xl text-gold">{fmtKg(selectedMuscleLevel.oneRmKg ?? 0, 1)}</div>
            </div>
            <div className="rounded-xl bg-surface-2 p-3">
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-muted">Siguiente rango</span>
                <span className="text-right font-semibold">{selectedMuscleLevel.nextLevelTitle ?? 'Nivel máximo'}</span>
              </div>
              <ProgressBar className="mt-3" value={selectedMuscleLevel.progressPct} tone={selectedMuscleLevel.level === MUSCLE_STRENGTH_LEVELS.length ? 'gold' : 'brand'} />
              <p className="mt-2 text-[11px] text-subtle">
                {selectedMuscleLevel.nextThresholdKg == null
                  ? 'Has alcanzado el nivel máximo de referencia.'
                  : `Progreso ${selectedMuscleLevel.progressPct}% · siguiente objetivo: ${fmtKg(selectedMuscleLevel.nextThresholdKg, 1)} de 1RM.`}
              </p>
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
                        <div className="mt-1 text-xs text-gold">1RM estimado: {fmtKg(exercise.bestEstimatedOneRmKg, 1)}</div>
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

      <Sheet
        open={!!selectedMedal}
        onClose={() => setSelectedMedal(null)}
        title={selectedMedal?.name ?? 'Medalla'}
        subtitle={selectedMedal?.description}
      >
        {selectedMedal && (
          <div className="py-2">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-gold-soft text-gold">
              <SelectedMedalIcon className="size-7" />
            </div>
            <div className="card mt-4 p-4">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted">{selectedMedal.criterion}</span>
                <span className="font-semibold">{fmtNumber(selectedMedal.progress)} / {fmtNumber(selectedMedal.target)}</span>
              </div>
              <ProgressBar className="mt-3" value={selectedMedal.target ? selectedMedal.progress / selectedMedal.target * 100 : 0} tone={selectedMedal.earned ? 'gold' : 'brand'} />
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
