import { describe, expect, it } from 'vitest';
import type { Exercise } from '@/types/api';
import type { WorkoutDraftBlock } from '@/lib/offline-storage';
import { dropsetWeightKg, exerciseWeightMode, replaceWorkoutBlock } from './workout-session';

const exercise = (id: number, equipmentType: string): Exercise => ({
  id,
  name: `Exercise ${id}`,
  muscleGroup: 'CHEST',
  mechanic: 'COMPOUND',
  equipmentType,
  equipmentId: null,
  equipmentCode: null,
  equipmentStatus: null,
  available: true,
  alternativeId: null,
  alternativeName: null,
  liftKey: null,
  description: null,
  imageUrl: null,
  imageUrls: [],
  sourceId: null,
  bodyPart: null,
  target: null,
  secondaryMuscles: [],
  videoUrl: null,
  instructionsEs: null,
  rankable: true,
});

const block = (): WorkoutDraftBlock => ({
  key: 'routine-exercise-1',
  exercise: exercise(1, 'Mancuerna'),
  restSec: 90,
  sets: [
    { reps: 10, weightKg: 12.5, done: true, setType: 'WARMUP' },
    { reps: 10, weightKg: 12.5, done: false, setType: 'DROPSET' },
  ],
});

describe('temporary workout exercise replacement', () => {
  it('preloads dropsets with less weight and preserves empty loads', () => {
    expect(dropsetWeightKg(12.5)).toBe(10);
    expect(dropsetWeightKg(null)).toBeNull();
  });

  it('distinguishes per-hand dumbbell loads from total external loads', () => {
    expect(exerciseWeightMode(exercise(1, 'Mancuerna'))).toBe('per-hand');
    expect(exerciseWeightMode(exercise(2, 'Barra'))).toBe('external');
    expect(exerciseWeightMode(exercise(3, 'Peso corporal'))).toBe('bodyweight');
  });

  it('keeps completed sets logged against the exercise actually performed', () => {
    const original = block();
    const replacement = exercise(2, 'Barra');
    const updated = replaceWorkoutBlock([original], original.key, replacement, true, 'completed-old');

    expect(updated).toHaveLength(2);
    expect(updated[0].exercise.id).toBe(original.exercise.id);
    expect(updated[0].sets).toEqual([original.sets[0]]);
    expect(updated[1].exercise.id).toBe(replacement.id);
    expect(updated[1].sets).toEqual([{ reps: 10, weightKg: null, done: false, setType: 'DROPSET' }]);
    expect(updated[1].sessionOnly).toBe(true);
    expect(original.exercise.id).toBe(1);
  });

  it('changes only the selected in-session block and preserves compatible unfinished loads', () => {
    const original = block();
    const replacement = exercise(3, 'Polea');
    const updated = replaceWorkoutBlock([original], original.key, replacement, false, 'completed-old');

    expect(updated).toHaveLength(2);
    expect(updated[1].sets[0]).toEqual(original.sets[1]);
    expect(original.exercise.id).toBe(1);
  });

  it('starts a new unfinished set when every original set was already completed', () => {
    const original = block();
    original.sets = original.sets.map((set) => ({ ...set, done: true }));
    const replacement = exercise(2, 'Barra');
    const updated = replaceWorkoutBlock([original], original.key, replacement, true, 'completed-old');

    expect(updated[0].sets).toEqual(original.sets);
    expect(updated[1].sets).toEqual([{ reps: 10, weightKg: null, done: false, setType: 'NORMAL' }]);
  });

  it('does not use body weight as the load when replacing an exercise', () => {
    const original = block();
    const replacement = exercise(3, 'Peso corporal');
    const updated = replaceWorkoutBlock([original], original.key, replacement, true, 'completed-old');

    expect(updated[0].sets).toEqual([original.sets[0]]);
    expect(updated[1].sets).toEqual([{ reps: 10, weightKg: null, done: false, setType: 'DROPSET' }]);
  });
});
