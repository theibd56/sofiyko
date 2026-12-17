import type { TranscriptLine } from './vault';

/** Индекс последней строки с t ≤ now, или -1 до первой строки. */
export function activeLine(lines: readonly { t: number }[] | TranscriptLine[], now: number): number {
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].t <= now) idx = i; else break;
  }
  return idx;
}

export const fmtTime = (s: number) => {
  const v = Math.max(0, Math.floor(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
};
