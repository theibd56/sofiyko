/**
 * Таймер самопомощи: через afterSec без настоящего прогресса сцена делает шаг сама.
 * Касания мимо цели (tap) его не откладывают, иначе можно застрять, тыкая в экран.
 */
export function createSelfHelp(afterSec: number) {
  let idle = 0, fired = false;
  return {
    tick(dt: number): boolean {
      if (fired) return false;
      idle += dt;
      if (idle > afterSec) { fired = true; return true; }
      return false;
    },
    tap() { /* намеренно ничего: промах не считается прогрессом */ },
    progress() { idle = 0; },
  };
}
