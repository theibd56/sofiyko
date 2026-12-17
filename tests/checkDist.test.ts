import { describe, it, expect } from 'vitest';
import { findLeaks, needlesFrom } from '../scripts/leaks';

describe('findLeaks', () => {
  it('finds files containing a needle', () => {
    expect(findLeaks([{ path: 'a.js', text: 'x 08.06.2026 y' }], ['08.06.2026'])).toEqual(['a.js']);
    expect(findLeaks([{ path: 'a.js', text: 'x 08.06.2026 y' }], [])).toEqual([]);
    expect(findLeaks([{ path: 'a.js', text: 'clean' }, { path: 'b.css', text: '0000 1111' }], ['1111'])).toEqual(['b.css']);
  });
  it('builds needles from the date and content', () => {
    const n = needlesFrom('08.06.2026', {
      letter: 'С Новым годом! Сейчас я не рядом, но очень хотел…',
      phrases: ['За то, как ты смеёшься.'],
      certificate: { number: '1234 5678', pin: '4321' },
    });
    expect(n).toEqual(expect.arrayContaining(['08.06.2026', '08062026', '2026-06-08', '1234 5678', '12345678', '4321', 'С Новым годом! Сейчас я не ряд', 'За то, как ты смеёшься.']));
  });
  it('skips placeholder-only digits (all zeros) that match library constants', () => {
    const n = needlesFrom('08.06.2026', { letter: 'Привет, это письмо.', phrases: [], certificate: { number: '0000 0000 0000', pin: '0000' } });
    expect(n.some((s) => /^[0\s]+$/.test(s))).toBe(false);
    expect(findLeaks([{ path: 'motion.js', text: 'var m=.999999999999,h=1.0000000000001' }], n)).toEqual([]);
  });
});
