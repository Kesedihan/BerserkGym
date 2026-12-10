import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { RankBadge } from '@/components/RankBadge';
import { ErrorBox, InfoPopover, ProgressBar, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtNumber } from '@/lib/format';
import type { MuscleRank } from '@/types/api';
import { calculateMuscleStrengthLevels, MUSCLE_STRENGTH_LEVELS, type PersonalMuscle } from './muscle-strength-levels';

type MuscleRegionId = 'TORSO' | 'ARMS' | 'LEGS' | 'CORE';

const MUSCLE_REGIONS: { id: MuscleRegionId; label: string; muscles: readonly PersonalMuscle[] }[] = [
  { id: 'TORSO', label: 'Torso', muscles: ['CHEST', 'BACK', 'SHOULDERS'] },
  { id: 'ARMS', label: 'Brazos', muscles: ['BICEPS', 'TRICEPS', 'FOREARMS'] },
  { id: 'LEGS', label: 'Piernas', muscles: ['QUADRICEPS', 'HAMSTRINGS', 'ADDUCTORS', 'ABDUCTORS', 'GLUTES', 'CALVES'] },
  { id: 'CORE', label: 'Core y cuello', muscles: ['CORE', 'NECK'] },
];

export function MuscleStrengthLevelsCard({
  muscleRanks,
  bodyWeightKg,
  isLoading,
  error,
  onSelect,
}: {
  muscleRanks?: MuscleRank[];
  bodyWeightKg?: number | null;
  isLoading: boolean;
  error?: unknown;
  onSelect?: (muscle: PersonalMuscle) => void;
}) {
  const levels = muscleRanks ? calculateMuscleStrengthLevels(muscleRanks, bodyWeightKg) : [];
  const [selectedRegionId, setSelectedRegionId] = useState<MuscleRegionId | null>(null);
  const defaultRegion = MUSCLE_REGIONS.reduce((best, region) => {
    const regionCount = levels.filter((item) => region.muscles.includes(item.muscle) && item.oneRmKg !== null).length;
    const bestCount = levels.filter((item) => best.muscles.includes(item.muscle) && item.oneRmKg !== null).length;
    return regionCount > bestCount ? region : best;
  }, MUSCLE_REGIONS[0]);
  const selectedRegion = MUSCLE_REGIONS.find((region) => region.id === selectedRegionId) ?? defaultRegion;
  const regionLevels = levels.filter((item) => selectedRegion.muscles.includes(item.muscle));
  const regionTrainedCount = regionLevels.filter((item) => item.oneRmKg !== null).length;

  return (
    <details className="card group p-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3">
        <span>
          <span className="block font-semibold">Niveles por grupo muscular</span>
          <span className="mt-0.5 block text-xs text-muted">
            {levels[0]
              ? levels[0].usedReferenceWeight
                ? `Peso de referencia: ${fmtNumber(levels[0].bodyWeightKg)} kg`
                : `Peso corporal: ${fmtNumber(levels[0].bodyWeightKg, 1)} kg`
              : 'Ver nivel, 1RM y progreso de cada grupo'}
          </span>
        </span>
        <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="text-xs text-muted">
            {levels[0]?.usedReferenceWeight
              ? `Sin peso registrado: se usa una referencia de ${fmtNumber(levels[0].bodyWeightKg)} kg.`
              : `Relación calculada con tu peso corporal (${fmtNumber(levels[0]?.bodyWeightKg, 1)} kg).`}
          </p>
          <InfoPopover label="Cómo se calculan tus niveles musculares">
            Cada grupo muscular se calcula por separado usando el mejor 1RM estimado de los ejercicios asignados a ese grupo (peso × (1 + repeticiones / 30)). Cuádriceps e isquiotibiales, por ejemplo, tienen marcas y umbrales independientes. Los rangos son orientativos porque la carga depende del ejercicio y del equipo; no compara tu rendimiento con el de otras personas.
          </InfoPopover>
        </div>
        {isLoading && !muscleRanks ? <Spinner className="py-4" /> : null}
        {!muscleRanks && error != null && <ErrorBox message={apiError(error).message} />}
        {muscleRanks && (
          <>
            <nav aria-label="Apartados de grupos musculares" className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {MUSCLE_REGIONS.map((region) => {
                const regionTrained = levels.filter((item) =>
                  region.muscles.includes(item.muscle) && item.oneRmKg !== null,
                ).length;
                const selected = region.id === selectedRegion.id;
                return (
                  <button
                    key={region.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedRegionId(region.id)}
                    className={`flex min-h-11 min-w-0 items-center justify-between gap-1 rounded-xl border px-2 text-xs font-semibold transition sm:px-3 ${
                      selected ? 'border-gold/60 bg-gold-soft/40 text-gold' : 'border-line bg-surface-2 text-muted'
                    }`}
                  >
                    <span className="min-w-0 break-words text-left leading-tight">{region.label}</span>
                    <span className="shrink-0 rounded-full bg-black/20 px-1.5 py-0.5 text-[10px]">
                      {regionTrained}/{region.muscles.length}
                    </span>
                  </button>
                );
              })}
            </nav>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{selectedRegion.label}</h3>
              <span className="text-[10px] text-muted">
                {regionTrainedCount} de {regionLevels.length} con registros
              </span>
            </div>
            <div className="grid min-w-0 gap-2 min-[375px]:grid-cols-2">
              {regionLevels.map((item) => {
                const content = (
                  <>
                    <div className="flex min-w-0 items-start justify-between gap-1.5">
                      <div className="flex min-w-0 items-center gap-1">
                        <RankBadge rank={MUSCLE_STRENGTH_LEVELS[item.level - 1].badge} size={30} />
                        <div className="min-w-0">
                          <h3 className="break-words text-[13px] font-semibold leading-tight">{item.label}</h3>
                          <p
                            className="mt-0.5 break-words text-[10px] leading-tight"
                            style={{ color: MUSCLE_STRENGTH_LEVELS[item.level - 1].color }}
                          >
                            {item.levelTitle}
                          </p>
                        </div>
                      </div>
                      <div className="min-w-0 max-w-[44%] text-right">
                        <div className="break-words text-sm font-semibold leading-tight tabular-nums">
                          {item.oneRmKg == null ? '—' : `${fmtNumber(item.oneRmKg, 1)} kg`}
                        </div>
                        <div className="break-words text-[9px] leading-tight text-muted">1RM estimado</div>
                        {item.oneRmKg != null && (
                          <div className="break-words text-[9px] leading-tight text-subtle">{fmtNumber(item.ratio, 2)}× peso corporal</div>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 flex items-start justify-between gap-1.5 text-[10px] text-muted">
                      <span className="min-w-0 flex-1 break-words leading-tight">
                        {item.nextLevelTitle ? `Siguiente: ${item.nextLevelTitle}` : 'Nivel máximo'}
                      </span>
                      <span className="shrink-0">{item.progressPct}%</span>
                    </div>
                    <ProgressBar className="mt-1" value={item.progressPct} tone={item.level === MUSCLE_STRENGTH_LEVELS.length ? 'gold' : 'brand'} />
                    {item.nextThresholdKg != null && (
                      <p className="mt-1 break-words text-[9px] leading-snug text-subtle">
                        {item.oneRmKg == null
                          ? `Registra una serie completada; objetivo de referencia: ${fmtNumber(item.nextThresholdKg, 1)} kg.`
                          : `Objetivo: ${fmtNumber(item.nextThresholdRatio, 2)}× peso (${fmtNumber(item.nextThresholdKg, 1)} kg de 1RM).`}
                      </p>
                    )}
                  </>
                );

                return onSelect ? (
                  <button
                    key={item.muscle}
                    type="button"
                    onClick={() => onSelect(item.muscle)}
                    className="min-w-0 rounded-xl border border-line bg-surface-2 p-2.5 text-left transition hover:border-gold/50 sm:p-3"
                  >
                    {content}
                  </button>
                ) : (
                  <article key={item.muscle} className="min-w-0 rounded-xl border border-line bg-surface-2 p-2.5 sm:p-3">
                    {content}
                  </article>
                );
              })}
            </div>
          </>
        )}
        {onSelect && <p className="mt-2 text-[10px] text-subtle">Toca un grupo para ver sus ejercicios y el detalle de su progreso.</p>}
        <p className="mt-3 text-[10px] text-subtle">
          Los ratios por grupo son orientativos. El 1RM se estima a partir de las series guardadas y no requiere probar un máximo real.
        </p>
      </div>
    </details>
  );
}
