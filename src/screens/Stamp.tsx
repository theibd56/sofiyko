import { useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls } from 'motion/react';
import { HINT_DELAY_MS, TEXT } from '../config';
import { useHold } from '../lib/useHold';
import { useIdle } from '../lib/useIdle';
import Hint from '../ui/Hint';

type Phase = 'hold' | 'slam' | 'printed' | 'leave';

export default function Stamp({ active = true, onDone }: { active?: boolean; onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>('hold');
  const [pt, setPt] = useState<{ x: number; y: number } | null>(null);
  const { idle, reset } = useIdle(HINT_DELAY_MS);
  const stampCtl = useAnimationControls();
  const sceneCtl = useAnimationControls();
  const zone = useRef<HTMLDivElement>(null);

  const hold = useHold(1200, { autoAfterMs: 10000, enabled: active && phase === 'hold', onDone: () => setPhase('slam') });

  // жив ли экран: сбрасывается только при размонтировании, а не при смене phase
  // (раньше смена phase на 'printed' обрывала цепочку, и коробка не уезжала)
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  useEffect(() => {
    if (phase !== 'slam') return;
    const alive = mounted;
    // шаги идут по таймерам: анимация может оборваться, а путь дальше обязан продолжиться
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      void stampCtl.start({ y: slamY(), scale: 0.96, transition: { duration: 0.12, ease: 'easeIn' } });
      await wait(130);
      if (!alive.current) return;
      void sceneCtl.start({ x: [0, -4, 3, -2, 0], y: [0, 3, -2, 1, 0], transition: { duration: 0.25 } });
      if ('vibrate' in navigator) try { navigator.vibrate(30); } catch { /* iOS */ }
      setPhase('printed');
      void stampCtl.start({ y: -260, x: 120, rotate: 18, opacity: 0, transition: { duration: 0.7, delay: 0.25, ease: [0.3, 0, 0.2, 1] } });
      await wait(950 + 700);
      if (!alive.current) return;
      setPhase('leave');
      void sceneCtl.start({ x: '-120vw', rotate: -6, transition: { duration: 0.9, ease: [0.5, 0, 0.75, 0] } });
      await wait(900);
      if (alive.current) onDone();
    })();
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // насколько опустить штамп, чтобы резина легла в центр крышки
  const stampRef = useRef<HTMLDivElement>(null);
  const lidRef = useRef<HTMLDivElement>(null);
  const slamY = () => {
    const a = stampRef.current?.getBoundingClientRect();
    const b = lidRef.current?.getBoundingClientRect();
    if (!a || !b) return 120;
    return b.top + b.height / 2 - (a.bottom - 6) + 22;
  };

  const where = (e: React.PointerEvent) => {
    const r = zone.current!.getBoundingClientRect();
    setPt({ x: e.clientX - r.left, y: e.clientY - r.top });
  };

  const p = hold.progress;
  const ring = pt ?? { x: 0, y: 0 };
  const C = 2 * Math.PI * 38;

  return (
    <div className="screen stamp-screen">
      <p className="title stamp-title">{TEXT.stamp}</p>

      <motion.div className="lid-wrap" animate={sceneCtl}>
        <div className="lid" ref={lidRef}>
          <div className="parcel-fibers" />
          <div className="lid-tape" />
          <div className="label fragile">FRAGILE · ХРУПКОЕ</div>
          <div className="label lid-route">{TEXT.route}</div>
          {phase !== 'hold' && phase !== 'slam' && <Imprint />}
        </div>
      </motion.div>

      <div
        ref={zone}
        className="stamp-zone touch"
        {...hold.bind}
        onPointerDown={(e) => { reset(); where(e); hold.bind.onPointerDown(e); }}
        onPointerMove={(e) => hold.holding && where(e)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <motion.div
          ref={stampRef}
          className="rubber-stamp"
          animate={stampCtl}
          style={phase === 'hold' ? { y: p * 22, scale: 1 - p * 0.03 } : undefined}
        >
          <div className="rs-knob" />
          <div className="rs-neck" />
          <div className="rs-block"><div className="rs-rubber" /></div>
        </motion.div>

        {phase === 'hold' && p > 0 && (
          <svg
            className="hold-ring"
            width="96" height="96"
            style={pt ? { left: ring.x - 48, top: ring.y - 48 } : { left: '50%', top: '42%', marginLeft: -48, marginTop: -48 }}
          >
            <circle cx="48" cy="48" r="38" className="hr-track" />
            <circle cx="48" cy="48" r="38" className="hr-fill" strokeDasharray={C} strokeDashoffset={C * (1 - p)} />
          </svg>
        )}
      </div>

      <Hint text={TEXT.stampHint} show={active && phase === 'hold' && idle && !hold.holding && p === 0} />
    </div>
  );
}

function Imprint() {
  return (
    <div className="imprint">
    <motion.svg
      viewBox="0 0 200 200"
      initial={{ opacity: 0, scale: 1.08 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.18 }}
    >
      <defs>
        <filter id="ink-rough" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="9" result="blot" />
          <feColorMatrix in="blot" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.2 -0.45" result="mask" />
          <feComposite in="d" in2="mask" operator="in" />
        </filter>
        <path id="arc" d="M100,100 m-70,0 a70,70 0 1,1 140,0 a70,70 0 1,1 -140,0" />
      </defs>
      <g filter="url(#ink-rough)" fill="none" stroke="var(--ink)">
        <circle cx="100" cy="100" r="92" strokeWidth="5" />
        <circle cx="100" cy="100" r="54" strokeWidth="2.5" />
        <text fill="var(--ink)" stroke="none" fontFamily="Inter, sans-serif" fontSize="17" fontWeight="600" letterSpacing="2.2">
          <textPath href="#arc" startOffset="0" textLength="432" lengthAdjust="spacing">{TEXT.stampPrint} · </textPath>
        </text>
        <path d="M100 70 l6 22 24 8 -24 8 -6 22 -6 -22 -24 -8 24 -8 z" fill="var(--ink)" stroke="none" />
      </g>
    </motion.svg>
    </div>
  );
}
