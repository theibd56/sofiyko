import { describe, it, expect } from 'vitest';
import { maskDate, isCompleteDate, isRealDate } from '../src/lib/dateMask';

describe('dateMask', () => {
  it('masks', () => {
    expect(maskDate('08062026')).toBe('08.06.2026');
    expect(maskDate('0806')).toBe('08.06');
    expect(maskDate('08.0')).toBe('08.0');
    expect(maskDate('0a8b06x2026999')).toBe('08.06.2026');
    expect(maskDate('')).toBe('');
  });
  it('drops digits that cannot make a date while typing', () => {
    expect(maskDate('4')).toBe('');
    expect(maskDate('32')).toBe('3');
    expect(maskDate('00')).toBe('0');
    expect(maskDate('0813')).toBe('08.1');
    expect(maskDate('0800')).toBe('08.0');
    expect(maskDate('12121212')).toBe('12.12.1');
    expect(maskDate('1212 3020')).toBe('12.12.20');
    expect(maskDate('12122031')).toBe('12.12.203');
    expect(maskDate('31121949')).toBe('31.12.199');
    expect(maskDate('31121950')).toBe('31.12.1950');
  });
  it('checks completeness', () => {
    expect(isCompleteDate('08.06.2026')).toBe(true);
    expect(isCompleteDate('08.06.202')).toBe(false);
  });
  it('checks the calendar', () => {
    expect(isRealDate('08.06.2026')).toBe(true);
    expect(isRealDate('29.02.2024')).toBe(true);
    expect(isRealDate('29.02.2026')).toBe(false);
    expect(isRealDate('31.04.2026')).toBe(false);
  });
});
