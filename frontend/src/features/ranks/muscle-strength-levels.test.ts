import { describe, expect, it } from 'vitest';
import type { MuscleRank } from '@/types/api';
import {
  calculateAverageMuscleStrengthLevel,
  calculateMuscleStrengthLevels,
  MUSCLE_STRENGTH_LEVELS,
  PERSONAL_MUSCLE_GROUPS,
} from './muscle-strength-levels';

function rank(muscle: MuscleRank['muscle'], bestOneRm: number): MuscleRank {
  return {
    muscle,
    bestOneRm,
    level: 1,
    tier: 'BASE',
    totalVolumeKg: 0,
    nextLevelAt: null,
    remainingKg: null,
    progressPct: 0,
    rankName: null,
    rankSublevel: null,
    percentile: null,
    cohortSize: 0,
    rankProgressPct: 0,
    comparisonSource: 'NONE',
  };
}

describe('calculateMuscleStrengthLevels', () => {
  it('uses the best group 1RM and calculates progress to the next personal level', () => {
    const [chest] = calculateMuscleStrengthLevels([
      rank('CHEST', 45),
      rank('CHEST', 60),
    ], 75);

    expect(chest.oneRmKg).toBe(60);
    expect(chest.ratio).toBe(0.8);
    expect(chest.levelTitle).toBe('Intermedio · Plata');
    expect(chest.progressPct).toBe(20);
    expect(chest.nextThresholdKg).toBe(75);
  });

  it('keeps quadriceps and hamstrings on independent 1RM and rank progress', () => {
    const levels = calculateMuscleStrengthLevels([
      rank('QUADRICEPS', 120),
      rank('HAMSTRINGS', 45),
    ], null);
    const quadriceps = levels.find((item) => item.muscle === 'QUADRICEPS');
    const hamstrings = levels.find((item) => item.muscle === 'HAMSTRINGS');

    expect(levels).toHaveLength(14);
    expect(PERSONAL_MUSCLE_GROUPS).not.toContain('LEGS');
    expect(quadriceps?.oneRmKg).toBe(120);
    expect(quadriceps?.level).toBe(4);
    expect(quadriceps?.nextThresholdKg).toBe(150);
    expect(hamstrings?.oneRmKg).toBe(45);
    expect(hamstrings?.level).toBe(2);
    expect(hamstrings?.nextThresholdKg).toBe(56.25);
    expect(quadriceps?.bodyWeightKg).toBe(75);
    expect(hamstrings?.usedReferenceWeight).toBe(true);
  });

  it('starts without a level record and advances from elite to the new mythic cap', () => {
    const [chest] = calculateMuscleStrengthLevels([], 75);
    const [eliteChest] = calculateMuscleStrengthLevels([rank('CHEST', 100)], 75);
    const [mythicChest] = calculateMuscleStrengthLevels([rank('CHEST', 120)], 75);

    expect(chest.oneRmKg).toBeNull();
    expect(chest.level).toBe(1);
    expect(chest.progressPct).toBe(0);
    expect(eliteChest.level).toBe(5);
    expect(eliteChest.levelTitle).toBe('Élite · Berserk');
    expect(eliteChest.nextLevelTitle).toBe('Mítico · Diamante');
    expect(eliteChest.nextThresholdKg).toBe(112.5);
    expect(mythicChest.level).toBe(6);
    expect(mythicChest.levelTitle).toBe('Mítico · Diamante');
    expect(mythicChest.nextLevelTitle).toBeNull();
    expect(mythicChest.progressPct).toBe(100);
    expect(MUSCLE_STRENGTH_LEVELS).toHaveLength(6);
  });
});

describe('calculateAverageMuscleStrengthLevel', () => {
  it('averages only groups with records and selects the nearest badge tier', () => {
    const average = calculateAverageMuscleStrengthLevel([
      rank('CHEST', 60),
      rank('BACK', 120),
      rank('SHOULDERS', 40),
    ], 75);

    expect(average?.averageLevel).toBeCloseTo(10 / 3);
    expect(average?.roundedLevel).toBe(3);
    expect(average?.levelTitle).toBe('Intermedio · Plata');
    expect(average?.badge).toBe('silver');
    expect(average?.groupCount).toBe(3);
  });

  it('returns no average until at least one muscle group has a recorded 1RM', () => {
    expect(calculateAverageMuscleStrengthLevel([], 75)).toBeNull();
  });
});
