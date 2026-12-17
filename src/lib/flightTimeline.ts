export const FLIGHT_TOTAL = 22;
export const PHRASE_HOLD = 3.5;
const T_FROM = 28, T_TO = -30;

const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

/** Состояние экрана 4 в момент t (с): температура, доля маршрута, какая фраза видна. */
export function flightTimeline(t: number, total: number, phrases: number): { temp: number; route: number; phraseIndex: number | null } {
  const x = Math.min(1, Math.max(0, t / total));
  const temp = Math.round(T_FROM + (T_TO - T_FROM) * easeInOut(x)) || 0; // без -0
  let phraseIndex: number | null = null;
  if (phrases > 0) {
    const start = total * 0.1, end = total * 0.85;
    const gap = phrases > 1 ? (end - start - PHRASE_HOLD) / (phrases - 1) : 0;
    for (let i = 0; i < phrases; i++) {
      const s = start + i * gap;
      if (t >= s && t < s + PHRASE_HOLD) phraseIndex = i;
    }
  }
  return { temp, route: x, phraseIndex };
}
