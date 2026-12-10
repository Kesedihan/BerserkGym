import type { MuscleGroup, MuscleRank } from '@/types/api';
import { MUSCLE_LABEL } from '@/lib/labels';

export const DEFAULT_BODY_WEIGHT_KG = 75;

export const MUSCLE_STRENGTH_LEVELS = [
  { level: 1, title: 'Principiante · Hierro', badge: 'iron', color: '#A8B0B8' },
  { level: 2, title: 'Novato · Bronce', badge: 'bronze', color: '#C77C45' },
  { level: 3, title: 'Intermedio · Plata', badge: 'silver', color: '#C9D3DC' },
  { level: 4, title: 'Avanzado · Oro', badge: 'gold', color: '#F4C84A' },
  { level: 5, title: 'Élite · Berserk', badge: 'champion', color: '#B27BFF' },
  { level: 6, title: 'Mítico · Diamante', badge: 'diamond', color: '#87E7FF' },
] as const;

export const MUSCLE_STRENGTH_LEVEL_COLORS = MUSCLE_STRENGTH_LEVELS.map((item) => item.color);

export const PERSONAL_MUSCLE_GROUPS = [
  'CHEST',
  'BACK',
  'SHOULDERS',
  'BICEPS',
  'TRICEPS',
  'FOREARMS',
  'CORE',
  'QUADRICEPS',
  'HAMSTRINGS',
  'ADDUCTORS',
  'ABDUCTORS',
  'GLUTES',
  'CALVES',
  'NECK',
] as const satisfies readonly MuscleGroup[];

export type PersonalMuscle = (typeof PERSONAL_MUSCLE_GROUPS)[number];

export interface MuscleStrengthLevel {
  muscle: PersonalMuscle;
  label: string;
  oneRmKg: number | null;
  ratio: number;
  level: number;
  levelTitle: string;
  progressPct: number;
  nextLevelTitle: string | null;
  nextThresholdRatio: number | null;
  nextThresholdKg: number | null;
  bodyWeightKg: number;
  usedReferenceWeight: boolean;
}

export interface AverageMuscleStrengthLevel {
  averageLevel: number;
  roundedLevel: number;
  levelTitle: string;
  badge: (typeof MUSCLE_STRENGTH_LEVELS)[number]['badge'];
  color: string;
  groupCount: number;
}

type Thresholds = readonly [number, number, number, number, number];

const GROUP_THRESHOLDS: Record<PersonalMuscle, Thresholds> = {
  CHEST: [0.5, 0.75, 1, 1.25, 1.5],
  BACK: [0.75, 1, 1.5, 2, 2.5],
  SHOULDERS: [0.25, 0.4, 0.6, 0.8, 1],
  BICEPS: [0.1, 0.2, 0.3, 0.4, 0.5],
  TRICEPS: [0.25, 0.4, 0.6, 0.8, 1],
  FOREARMS: [0.1, 0.15, 0.25, 0.35, 0.45],
  CORE: [0.25, 0.4, 0.6, 0.8, 1],
  QUADRICEPS: [0.75, 1, 1.5, 2, 2.5],
  HAMSTRINGS: [0.5, 0.75, 1, 1.5, 2],
  ADDUCTORS: [0.25, 0.4, 0.6, 0.8, 1],
  ABDUCTORS: [0.25, 0.4, 0.6, 0.8, 1],
  GLUTES: [0.75, 1, 1.5, 2, 2.5],
  CALVES: [0.25, 0.4, 0.6, 0.8, 1],
  NECK: [0.1, 0.15, 0.25, 0.35, 0.45],
};

const GROUPS = PERSONAL_MUSCLE_GROUPS.map((muscle) => ({
  muscle,
  label: MUSCLE_LABEL[muscle],
  thresholds: GROUP_THRESHOLDS[muscle],
}));

export function calculateMuscleStrengthLevels(
  muscleRanks: MuscleRank[],
  actualBodyWeightKg: number | null | undefined,
): MuscleStrengthLevel[] {
  const hasActualBodyWeight = actualBodyWeightKg != null
    && Number.isFinite(actualBodyWeightKg)
    && actualBodyWeightKg > 0;
  const usedReferenceWeight = !hasActualBodyWeight;
  const bodyWeightKg = hasActualBodyWeight ? actualBodyWeightKg : DEFAULT_BODY_WEIGHT_KG;

  return GROUPS.map((group) => {
    const oneRmKg = muscleRanks.reduce((best, rank) =>
      rank.muscle === group.muscle && Number.isFinite(rank.bestOneRm)
        ? Math.max(best, rank.bestOneRm)
        : best, 0);
    const hasOneRm = oneRmKg > 0;
    const ratio = hasOneRm ? oneRmKg / bodyWeightKg : 0;
    const boundaryIndex = group.thresholds.findIndex((threshold) => ratio < threshold);
    const level = boundaryIndex < 0 ? MUSCLE_STRENGTH_LEVELS.length : boundaryIndex + 1;
    const lowerThreshold = level === 1 ? 0 : group.thresholds[level - 2];
    const nextRatioThreshold = level === MUSCLE_STRENGTH_LEVELS.length ? null : group.thresholds[level - 1];
    const progressPct = nextRatioThreshold === null
      ? 100
      : hasOneRm
        ? Math.max(0, Math.min(100, Math.round(((ratio - lowerThreshold) / (nextRatioThreshold - lowerThreshold)) * 100)))
        : 0;

    return {
      muscle: group.muscle,
      label: group.label,
      oneRmKg: hasOneRm ? oneRmKg : null,
      ratio,
      level,
      levelTitle: MUSCLE_STRENGTH_LEVELS[level - 1].title,
      progressPct,
      nextLevelTitle: level === MUSCLE_STRENGTH_LEVELS.length ? null : MUSCLE_STRENGTH_LEVELS[level].title,
      nextThresholdRatio: nextRatioThreshold,
      nextThresholdKg: nextRatioThreshold === null ? null : nextRatioThreshold * bodyWeightKg,
      bodyWeightKg,
      usedReferenceWeight,
    };
  });
}

export function calculateAverageMuscleStrengthLevel(
  muscleRanks: MuscleRank[],
  actualBodyWeightKg: number | null | undefined,
): AverageMuscleStrengthLevel | null {
  const trainedMuscles = calculateMuscleStrengthLevels(muscleRanks, actualBodyWeightKg)
    .filter((muscle) => muscle.oneRmKg !== null);
  if (trainedMuscles.length === 0) return null;

  const averageLevel = trainedMuscles.reduce((total, muscle) => total + muscle.level, 0) / trainedMuscles.length;
  const roundedLevel = Math.max(1, Math.min(MUSCLE_STRENGTH_LEVELS.length, Math.round(averageLevel)));
  const tier = MUSCLE_STRENGTH_LEVELS[roundedLevel - 1];

  return {
    averageLevel,
    roundedLevel,
    levelTitle: tier.title,
    badge: tier.badge,
    color: tier.color,
    groupCount: trainedMuscles.length,
  };
}
