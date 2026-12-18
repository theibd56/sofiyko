import { describe, it, expect } from 'vitest';
import { clearedFraction } from '../src/scenes/frost';

function mask(w: number, h: number, white: (x: number, y: number) => boolean) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = white(x, y) ? 255 : 0, i = (y * w + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
  }
  return d;
}

describe('clearedFraction', () => {
  it('black is 0, white is 1, right half is ~0.5', () => {
    expect(clearedFraction(mask(24, 35, () => false), 24, 35)).toBe(0);
    expect(clearedFraction(mask(24, 35, () => true), 24, 35)).toBe(1);
    const half = clearedFraction(mask(24, 35, (x) => x >= 12), 24, 35);
    expect(Math.abs(half - 0.5)).toBeLessThan(0.05);
  });
});

import { REVEAL_AT, FALLBACK_REVEAL_POINTS } from '../src/scenes/frost';
describe('how much wiping opens the window', () => {
  it('needs more than half the glass (author: wiping ended too fast)', () => {
    expect(REVEAL_AT).toBeGreaterThanOrEqual(0.55);
    expect(FALLBACK_REVEAL_POINTS).toBeGreaterThanOrEqual(26);
  });
});
