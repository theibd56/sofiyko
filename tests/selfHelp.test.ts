import { describe, it, expect } from 'vitest';
import { createSelfHelp } from '../src/lib/selfHelp';

describe('selfHelp', () => {
  it('fires after the idle time when nothing happens', () => {
    const h = createSelfHelp(20);
    for (let i = 0; i < 19; i++) expect(h.tick(1)).toBe(false);
    expect(h.tick(1.01)).toBe(true);
  });
  it('missed taps do not postpone it, real progress does', () => {
    const h = createSelfHelp(20);
    for (let i = 0; i < 15; i++) { h.tick(1); h.tap(); }
    h.progress();
    for (let i = 0; i < 19; i++) expect(h.tick(1)).toBe(false);
    expect(h.tick(1.01)).toBe(true);
  });
  it('fires only once', () => {
    const h = createSelfHelp(1);
    expect(h.tick(2)).toBe(true);
    expect(h.tick(2)).toBe(false);
  });
});
