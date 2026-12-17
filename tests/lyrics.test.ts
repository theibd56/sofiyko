import { describe, it, expect } from 'vitest';
import { activeLine } from '../src/lib/lyrics';

const L = [{ t: 0, text: 'a' }, { t: 3, text: 'b' }, { t: 7, text: 'c' }];

describe('activeLine', () => {
  it('finds the last line with t ≤ now', () => {
    expect(activeLine(L, 0)).toBe(0);
    expect(activeLine(L, 2.9)).toBe(0);
    expect(activeLine(L, 3)).toBe(1);
    expect(activeLine(L, 100)).toBe(2);
    expect(activeLine([{ t: 1, text: 'x' }], 0.5)).toBe(-1);
    expect(activeLine([], 5)).toBe(-1);
  });
});
