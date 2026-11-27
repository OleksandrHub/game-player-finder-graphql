import { describe, expect, it } from 'vitest';
import { cosineSimilarity, jaccardSimilarity, sharedKeys } from './similarity.js';

const vec = (entries: Record<string, number>) => new Map(Object.entries(entries));

describe('cosineSimilarity', () => {
  it('однакові вектори дають 1', () => {
    expect(cosineSimilarity(vec({ a: 5, b: 3 }), vec({ a: 5, b: 3 }))).toBeCloseTo(1, 10);
  });

  it('вектори без спільних ігор дають 0', () => {
    expect(cosineSimilarity(vec({ a: 5 }), vec({ b: 4 }))).toBe(0);
  });

  it('порожній вектор дає 0', () => {
    expect(cosineSimilarity(vec({}), vec({ a: 5 }))).toBe(0);
  });

  it('часткове співпадіння: 25 / (5 · √50) ≈ 0.7071', () => {
    expect(cosineSimilarity(vec({ x: 5 }), vec({ x: 5, y: 5 }))).toBeCloseTo(0.7071, 4);
  });

  it('симетрична', () => {
    const a = vec({ a: 5, b: 2, c: 4 });
    const b = vec({ b: 3, c: 5, d: 1 });
    expect(cosineSimilarity(a, b)).toBeCloseTo(cosineSimilarity(b, a), 12);
  });
});

describe('sharedKeys та jaccardSimilarity', () => {
  it('знаходить спільні ігри', () => {
    expect(sharedKeys(vec({ a: 1, b: 2, c: 3 }), vec({ b: 5, c: 1, d: 4 })).sort()).toEqual([
      'b',
      'c',
    ]);
  });

  it('Жаккар: 2 спільні з 4 різних = 0.5', () => {
    expect(jaccardSimilarity(vec({ a: 1, b: 2, c: 3 }), vec({ b: 5, c: 1, d: 4 }))).toBe(0.5);
  });

  it('Жаккар двох порожніх наборів = 0', () => {
    expect(jaccardSimilarity(vec({}), vec({}))).toBe(0);
  });
});
