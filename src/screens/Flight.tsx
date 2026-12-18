import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, useVelocity } from 'motion/react';
import type { Vault } from '../lib/vault';
import { flightTimeline, parcelPose, FLIGHT_TOTAL } from '../lib/flightTimeline';
import SceneHost from '../scenes/SceneHost';
import { createSkyScene, type SkyHandle } from '../scenes/sky';
import Thermometer from '../ui/Thermometer';
import RouteBar from '../ui/RouteBar';
import Parcel from '../ui/Parcel';

export default function Flight({ active, vault, onDone }: { active: boolean; vault: Vault; onDone: () => void }) {
  const [t, setT] = useState(0);
  const sky = useRef<SkyHandle | null>(null);
  const x = useSpring(0, { stiffness: 60, damping: 14 });
  // посылка наклоняется по ходу движения, когда её ведут пальцем
  const lean = useTransform(useVelocity(x), [-700, 0, 700], [-16, 0, 16], { clamp: true });
  const py = useMotionValue(parcelPose(0, FLIGHT_TOTAL).y * innerHeight);
  const prot = useMotionValue(parcelPose(0, FLIGHT_TOTAL).rot);
  const done = useRef(false);
  const tRef = useRef(import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('t0') ?? 0) : 0);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  // часы экрана: идут только когда экран активен
  useEffect(() => {
    if (!active) return;
    let raf = 0, last = performance.now(), acc = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      tRef.current += dt; acc += dt;
      sky.current?.setProgress(tRef.current / FLIGHT_TOTAL);
      const pose = parcelPose(tRef.current, FLIGHT_TOTAL);
      py.set(pose.y * innerHeight); prot.set(pose.rot);
      if (acc > 0.05) { acc = 0; setT(tRef.current); }
      if (tRef.current >= FLIGHT_TOTAL && !done.current) { done.current = true; onDoneRef.current(); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  const steerTo = (clientX: number) => {
    const n = Math.max(-1, Math.min(1, (clientX / innerWidth) * 2 - 1));
    x.set(n * innerWidth * 0.3);
    sky.current?.setSteer(n);
  };

  const { temp, route, phraseIndex } = flightTimeline(t, FLIGHT_TOTAL, vault.phrases.length);
  const create = useCallback((c: HTMLCanvasElement) => createSkyScene(c), []);

  return (
    <div
      className="screen flight touch"
      onPointerDown={(e) => steerTo(e.clientX)}
      onPointerMove={(e) => e.buttons && steerTo(e.clientX)}
      onPointerUp={() => { x.set(0); sky.current?.setSteer(0); }}
    >
      <SceneHost create={create} active={active} onReady={(h) => { sky.current = h; }} fallback={<SkyFallback progress={route} />} />
      <RouteBar progress={route} />
      <Thermometer value={temp} />

      <AnimatePresence mode="wait">
        {phraseIndex !== null && (
          <motion.p
            key={phraseIndex}
            className="phrase"
            initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
            transition={{ duration: 0.6 }}
          >
            {vault.phrases[phraseIndex]}
          </motion.p>
        )}
      </AnimatePresence>

      <motion.div className="flying-parcel" style={{ x, y: py, rotate: lean }}>
        <motion.div className="fp-body" style={{ rotate: prot }}>
          <Parcel width={96} />
        </motion.div>
      </motion.div>
    </div>
  );
}

function SkyFallback({ progress }: { progress: number }) {
  return (
    <div className="sky-fb" style={{ ['--p' as string]: progress }}>
      <div className="sky-fb-cold" style={{ opacity: progress }} />
      {Array.from({ length: 7 }, (_, i) => <div key={i} className={`sky-fb-cloud c${i}`} />)}
    </div>
  );
}
