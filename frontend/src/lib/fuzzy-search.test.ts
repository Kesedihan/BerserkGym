import { describe, expect, it } from 'vitest';
import { matchesFuzzySearch } from './fuzzy-search';

describe('fuzzy search', () => {
  it('matches misspellings, transpositions and accents', () => {
    expect(matchesFuzzySearch('sentadila', 'Sentadilla con barra')).toBe(true);
    expect(matchesFuzzySearch('jhon perez', 'John Pérez')).toBe(true);
  });

  it('rejects unrelated and punctuation-only searches', () => {
    expect(matchesFuzzySearch('peso muerto', 'Press de banca')).toBe(false);
    expect(matchesFuzzySearch('---', 'John Pérez')).toBe(false);
  });
});
