import { describe, it, expect } from 'vitest';
import { isUnlocked, msUntilUnlock, isTestMode } from '../src/lib/lock';

describe('lock', () => {
  it('opens at 31.12 00:00 Bratsk (30.12 16:00 UTC)', () => {
    expect(isUnlocked(Date.UTC(2026, 11, 30, 15, 59, 59), true, false)).toBe(false);
    expect(isUnlocked(Date.UTC(2026, 11, 30, 16, 0, 0), true, false)).toBe(true);
  });
  it('flag off or test mode open it', () => {
    expect(isUnlocked(Date.UTC(2026, 11, 20), false, false)).toBe(true);
    expect(isUnlocked(Date.UTC(2026, 11, 20), true, true)).toBe(true);
  });
  it('counts down', () => {
    expect(msUntilUnlock(Date.UTC(2026, 11, 30, 15, 0, 0))).toBe(3_600_000);
    expect(msUntilUnlock(Date.UTC(2027, 0, 1))).toBe(0);
  });
  it('same moment in Da Nang and Bratsk', () => {
    // 23:00 в Дананге (UTC+7) 30.12 = 00:00 в Братске 31.12
    const daNang = Date.parse('2026-12-30T23:00:00+07:00');
    const bratsk = Date.parse('2026-12-31T00:00:00+08:00');
    expect(daNang).toBe(bratsk);
    expect(isUnlocked(daNang, true, false)).toBe(true);
    expect(isUnlocked(Date.parse('2026-12-30T22:59:59+07:00'), true, false)).toBe(false);
  });
  it('test mode param', () => {
    expect(isTestMode('?yolka')).toBe(true);
    expect(isTestMode('?x=1')).toBe(false);
    expect(isTestMode('')).toBe(false);
  });
});
