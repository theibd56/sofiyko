import { describe, it, expect } from 'vitest';
import { meltStep } from '../src/lib/melt';

describe('meltStep', () => {
  it('4.5 s of holding melts fully', () => expect(meltStep(0, 4.5, true, 0)).toBeGreaterThanOrEqual(0.999));
  it('does not roll back when released', () => expect(meltStep(0.5, 1, false, 0)).toBe(0.5));
  it('melts by itself after 15 s without touches', () => expect(meltStep(0.5, 1, false, 16)).toBeGreaterThan(0.5));
  it('is capped at 1', () => expect(meltStep(0.99, 1, true, 0)).toBe(1));
});
