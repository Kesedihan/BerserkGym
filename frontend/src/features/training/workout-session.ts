import type { Exercise } from '@/types/api';
import type { WorkoutDraftBlock, WorkoutDraftSet } from '@/lib/offline-storage';
import { normalizeWeightKg } from '@/lib/weight-input';

export function exerciseWeightMode(exercise: Exercise): 'bodyweight' | 'per-hand' | 'external' {
  if (exercise.equipmentType.toLowerCase().includes('corporal')
    || exercise.equipmentType.toLowerCase() === 'body weight') return 'bodyweight';
  if (exercise.equipmentType.toLowerCase().includes('mancuerna')) return 'per-hand';
  return 'external';
}

export function dropsetWeightKg(weightKg: number | null): number | null {
  return weightKg === null ? null : normalizeWeightKg(weightKg * 0.8);
}

function resetPendingLoads(sets: WorkoutDraftSet[]): WorkoutDraftSet[] {
  return sets.map((set) => set.done ? set : { ...set, weightKg: null });
}

export function replaceWorkoutBlock(
  blocks: WorkoutDraftBlock[],
  blockKey: string,
  exercise: Exercise,
  resetLoads: boolean,
  completedBlockKey: string,
): WorkoutDraftBlock[] {
  const index = blocks.findIndex((block) => block.key === blockKey);
  if (index < 0) return blocks;

  const block = blocks[index];
  const completedSets = block.sets.filter((set) => set.done);
  const pendingSets = block.sets.filter((set) => !set.done);
  const nextSets = resetLoads ? resetPendingLoads(pendingSets) : pendingSets;
  const replacement: WorkoutDraftBlock = {
    ...block,
    exercise,
    sets: nextSets.length ? nextSets : [{
      reps: 10,
      weightKg: null,
      done: false,
      setType: 'NORMAL',
    }],
    sessionOnly: true,
    replacesExerciseName: block.replacesExerciseName ?? block.exercise.name,
  };

  if (!completedSets.length) {
    return blocks.map((item, itemIndex) => itemIndex === index ? replacement : item);
  }

  const completedBlock: WorkoutDraftBlock = {
    ...block,
    key: completedBlockKey,
    sets: completedSets,
  };
  return [
    ...blocks.slice(0, index),
    completedBlock,
    replacement,
    ...blocks.slice(index + 1),
  ];
}
