import { describe, it, expect } from 'vitest';
import { maskDate, isCompleteDate } from '../src/lib/dateMask';

describe('dateMask', () => {
  it('masks', () => {
    expect(maskDate('08062026')).toBe('08.06.2026');
    expect(maskDate('0806')).toBe('08.06');
    expect(maskDate('08.0')).toBe('08.0');
    expect(maskDate('0a8b0626202699')).toBe('08.06.2026');
    expect(maskDate('')).toBe('');
  });
  it('checks completeness', () => {
    expect(isCompleteDate('08.06.2026')).toBe(true);
    expect(isCompleteDate('08.06.202')).toBe(false);
  });
});
