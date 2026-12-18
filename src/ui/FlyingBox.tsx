import { useEffect, useRef, useState } from 'react';
import type { MotionValue } from 'motion/react';
import { createBoxView } from '../scenes/box3d';
import { prefersReducedMotion } from '../scenes/types';
import Parcel from './Parcel';

/**
 * Посылка в полёте — та же 3D-коробка, что оттаивает на следующем экране.
 * Покачивается, а в конце кувыркается (pitch из сценария полёта, градусы).
 * Без WebGL — прежняя CSS-коробка.
 */
export default function FlyingBox({ active, pitch }: { active: boolean; pitch: MotionValue<number> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!active || failed || !ref.current) return;
    let view: ReturnType<typeof createBoxView>;
    try { view = createBoxView(ref.current); } catch { setFailed(true); return; }
    const calm = prefersReducedMotion() ? 0 : 1;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const t = (now - t0) / 1000;
      const yaw = -0.55 + calm * 0.28 * Math.sin(t * 0.55);
      const p = (pitch.get() * Math.PI) / 180 + calm * 0.07 * Math.sin(t * 1.1);
      const roll = calm * 0.06 * Math.sin(t * 0.8 + 1);
      view.pose(yaw, p, roll);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); view.dispose(); };
  }, [active, failed, pitch]);

  if (failed) return <Parcel width={96} />;
  return <canvas ref={ref} className="fp-canvas" aria-hidden />;
}
