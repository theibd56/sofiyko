import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { HINT_DELAY_MS, TEXT } from '../config';
import { useIdle } from '../lib/useIdle';
import type { Vault } from '../lib/vault';
import SceneHost from '../scenes/SceneHost';
import { createFrostScene, windowLayout, ASPECT } from '../scenes/frost';
import Hint from '../ui/Hint';

export default function Window({ active, vault, onDone }: { active: boolean; vault: Vault; onDone: () => void }) {
  const [revealed, setRevealed] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [size, setSize] = useState({ w: innerWidth, h: innerHeight });
  const { idle, reset } = useIdle(HINT_DELAY_MS);
  const resetRef = useRef(reset);
  resetRef.current = reset;

  useEffect(() => {
    const on = () => setSize({ w: innerWidth, h: innerHeight });
    addEventListener('resize', on);
    return () => removeEventListener('resize', on);
  }, []);

  const onRevealed = useCallback(() => {
    setRevealed(true);
    setTimeout(() => setShowNext(true), 2000);
  }, []);

  const create = useCallback(
    (c: HTMLCanvasElement) => createFrostScene(c, {
      photo: vault.photo, focus: vault.photoFocus, onRevealed, onTouch: () => resetRef.current(),
    }),
    [vault, onRevealed],
  );

  const L = windowLayout(size.w, size.h);
  const hint = active && idle && !revealed;

  return (
    <div className="screen window-screen">
      <SceneHost create={create} active={active} fallback={<FrostFallback vault={vault} onRevealed={onRevealed} onTouch={reset} />} />
      <div className="ghost" style={{ left: L.cx, top: L.cy, opacity: hint ? 1 : 0 }}><i className={hint ? 'on' : ''} /></div>
      <p className="window-cap" style={{ top: L.cy + L.hh * 1.3 + 18, opacity: revealed ? 0.85 : 1 }}>{TEXT.window}</p>
      <Hint text={TEXT.windowHint} show={hint} />
      <AnimatePresence>
        {showNext && active && (
          <motion.div className="bottom" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <button className="btn dark" onClick={onDone}>{TEXT.next}</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Без WebGL: фото под матовым слоем, который стирается касаниями через маску. */
function FrostFallback({ vault, onRevealed, onTouch }: { vault: Vault; onRevealed: () => void; onTouch: () => void }) {
  const [pts, setPts] = useState<{ x: number; y: number }[]>([]);
  const [done, setDone] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const down = useRef(false);
  const L = windowLayout(innerWidth, innerHeight);
  const [touchN, setTouchN] = useState(0);

  // самопомощь: 25 с без касаний — дотаивает само
  useEffect(() => {
    if (done) return;
    const id = setTimeout(() => { setDone(true); setTimeout(onRevealed, 1200); }, 25000);
    return () => clearTimeout(id);
  }, [touchN, done, onRevealed]);

  const add = (e: React.PointerEvent) => {
    if (done) return;
    onTouch();
    setTouchN((n) => n + 1);
    const r = box.current!.getBoundingClientRect();
    const p = { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
    setPts((a) => {
      const last = a[a.length - 1];
      if (last && Math.hypot(last.x - p.x, last.y - p.y) < 5) return a;
      const n = [...a, p].slice(-40);
      if (n.length >= 14 && !done) { setDone(true); setTimeout(onRevealed, 1200); }
      return n;
    });
  };
  const mask = pts.map((p) => `radial-gradient(circle at ${p.x}% ${p.y}%, transparent 0 13%, #000 19%)`).join(',') || 'linear-gradient(#000,#000)';

  return (
    <div className="frost-fb touch">
      <div
        ref={box}
        className="frost-fb-win"
        style={{ left: L.cx - L.hw, top: L.cy - L.hh, width: L.hw * 2, height: L.hw * 2 * ASPECT, borderRadius: L.hw * 0.86 }}
        onPointerDown={(e) => { down.current = true; add(e); }}
        onPointerMove={(e) => down.current && add(e)}
        onPointerUp={() => { down.current = false; }}
      >
        <img src={vault.photo} alt="" style={{ objectPosition: `${vault.photoFocus.x * 100}% ${vault.photoFocus.y * 100}%` }} />
        <div className="frost-fb-ice" style={{ WebkitMaskImage: mask, maskImage: mask, WebkitMaskComposite: 'source-in', maskComposite: 'intersect', opacity: done ? 0 : 1 } as React.CSSProperties} />
      </div>
    </div>
  );
}
