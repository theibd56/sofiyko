import { describe, it, expect, vi } from 'vitest';
import { createQualityMonitor } from '../src/lib/quality';

const run = (dt: number, ms: number, m: { frame(d: number): void }) => { for (let t = 0; t < ms; t += dt) m.frame(dt); };

describe('quality monitor', () => {
  it('drops to low after three slow 2 s windows, once', () => {
    const on = vi.fn();
    const m = createQualityMonitor(on);
    run(33, 6100, m);
    expect(on).toHaveBeenCalledTimes(1);
    expect(on).toHaveBeenCalledWith('low');
    run(33, 10000, m);
    run(16, 10000, m);
    expect(on).toHaveBeenCalledTimes(1);
  });
  it('stays high at 60 fps', () => {
    const on = vi.fn();
    run(16, 20000, createQualityMonitor(on));
    expect(on).not.toHaveBeenCalled();
  });
  it('a fast window in between resets the count', () => {
    const on = vi.fn();
    const m = createQualityMonitor(on);
    run(33, 4050, m); run(16, 2050, m); run(33, 4050, m);
    expect(on).not.toHaveBeenCalled();
  });
});
