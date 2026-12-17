/** Таяние льда: удержание +dt/4.5, после 15 с без касаний само +dt/8. Не убывает, не больше 1. */
export function meltStep(melt: number, dt: number, holding: boolean, autoT: number): number {
  let m = melt;
  if (holding) m += dt / 4.5;
  if (autoT > 15) m += dt / 8;
  return Math.min(1, Math.max(melt, m));
}
