import { describe, it, expect, vi, afterEach } from 'vitest';
import { getSavedDate, saveDate, isFinished, markFinished, clearAll } from '../src/lib/storage';

afterEach(() => { vi.restoreAllMocks(); try { localStorage.clear(); } catch {} });

describe('storage', () => {
  it('saves and reads the date', () => {
    saveDate('08.06.2026');
    expect(getSavedDate()).toBe('08.06.2026');
  });
  it('does not throw when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    expect(() => saveDate('08.06.2026')).not.toThrow();
    expect(getSavedDate()).toBeNull();
    expect(isFinished()).toBe(false);
  });
  it('marks finished', () => {
    markFinished();
    expect(isFinished()).toBe(true);
    clearAll();
    expect(isFinished()).toBe(false);
  });
});
