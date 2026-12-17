export type QualityLevel = 'high' | 'low';

/**
 * Если средний FPS за окно 2 с ниже 40 три окна подряд, переключает на 'low'.
 * Обратно не возвращается.
 */
export function createQualityMonitor(onChange: (q: QualityLevel) => void): { frame(dtMs: number): void } {
  let winT = 0, winN = 0, bad = 0, low = false;
  return {
    frame(dtMs: number) {
      if (low || !(dtMs > 0)) return;
      winT += Math.min(dtMs, 250); // долгая пауза (вкладка в фоне) не считается тормозом
      winN++;
      if (winT < 2000) return;
      const fps = (winN * 1000) / winT;
      winT = 0; winN = 0;
      bad = fps < 40 ? bad + 1 : 0;
      if (bad >= 3) { low = true; onChange('low'); }
    },
  };
}
