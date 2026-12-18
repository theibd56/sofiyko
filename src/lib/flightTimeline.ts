export const FLIGHT_TOTAL = 24;
/** Последние секунды полёта: посылка падает вниз и уходит за край экрана. */
export const FALL_TIME = 2.6;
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

/**
 * Где посылка в момент t: y — доля высоты экрана (центр посылки), rot — наклон в градусах.
 * В полёте она медленно снижается и качается как на стропах; в конце падает с ускорением,
 * кувыркаясь, и уходит за нижний край (на следующем экране она уже лежит в снегу).
 */
export function parcelPose(t: number, total: number): { y: number; rot: number } {
  const fallAt = total - FALL_TIME;
  const fly = Math.min(t, fallAt);
  const drift = 0.44 + 0.12 * (fly / fallAt);
  const bob = 0.012 * Math.sin(fly * 1.7) + 0.006 * Math.sin(fly * 3.1 + 1);
  const sway = 7 * Math.sin(fly * 1.25) + 3 * Math.sin(fly * 0.55 + 1.3);
  if (t <= fallAt) return { y: drift + bob, rot: sway };
  const u = Math.min(1, (t - fallAt) / FALL_TIME);
  return { y: drift + bob + 0.75 * u * u, rot: sway + 38 * u * u };
}
