import { describe, expect, it } from 'vitest';
import { adjustWeightKg, normalizeWeightKg, parseWeightKg } from './weight-input';

describe('weight input helpers', () => {
  it('accepts decimal points and commas for fractional kilogram loads', () => {
    expect(parseWeightKg('20.5')).toBe(20.5);
    expect(parseWeightKg('20,5')).toBe(20.5);
    expect(parseWeightKg(',5')).toBe(0.5);
  });

  it('rejects incomplete, negative, and out-of-range values', () => {
    expect(parseWeightKg('20,')).toBeNull();
    expect(parseWeightKg('-0.5')).toBeNull();
    expect(parseWeightKg('1000.5')).toBeNull();
  });

  it('normalizes manual values to the nearest half kilogram', () => {
    expect(normalizeWeightKg(20.3)).toBe(20.5);
    expect(normalizeWeightKg(20.2)).toBe(20);
    expect(adjustWeightKg(20, 0.5)).toBe(20.5);
    expect(adjustWeightKg(0, -0.5)).toBe(0);
  });
});
