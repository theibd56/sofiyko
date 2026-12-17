import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { HINT_DELAY_MS, TEXT } from '../config';
import { useIdle } from '../lib/useIdle';
import { meltStep } from '../lib/melt';
import type { Vault } from '../lib/vault';
import SceneHost from '../scenes/SceneHost';
import { createIceScene, type IceHandle } from '../scenes/ice';
import Hint from '../ui/Hint';
import Parcel from '../ui/Parcel';

export default function Blizzard({ active, vault, onDone, onListen }: {
  active: boolean; vault: Vault; onDone: () => void; onListen: () => void;
}) {
  const [melted, setMelted] = useState(false);
  const [holding, setHolding] = useState(false);
  const ice = useRef<IceHandle | null>(null);
  const { idle, reset } = useIdle(HINT_DELAY_MS);
  void vault;

  const onMelted = useCallback(() => setMelted(true), []);
  const create = useCallback((c: HTMLCanvasElement) => createIceScene(c, { onMelted, initialMelt: import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('m0') ?? 0) : 0 }), [onMelted]);

  const set = (e: React.PointerEvent, on: boolean) => {
    if (melted) return;
    if (on) { try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* синтетика */ } }
    reset();
    setHolding(on);
    ice.current?.setHold(e.clientX, e.clientY, on);
  };

  return (
    <div className="screen blizzard">
      <SceneHost
        create={create}
        active={active}
        onReady={(h) => { ice.current = h; }}
        fallback={<IceFallback active={active} holding={holding} onMelted={onMelted} />}
      />
      <div
        className="blizzard-touch touch"
        onPointerDown={(e) => set(e, true)}
        onPointerMove={(e) => holding && ice.current?.setHold(e.clientX, e.clientY, true)}
        onPointerUp={(e) => set(e, false)}
        onPointerCancel={(e) => set(e, false)}
        onContextMenu={(e) => e.preventDefault()}
      />
      <p className="title blizzard-title">{TEXT.blizzard}</p>
      <Hint text={TEXT.blizzardHint} show={active && idle && !holding && !melted} />
      <AnimatePresence>
        {melted && active && (
          <motion.div className="bottom blizzard-actions" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3 }}>
            <button className="btn gold listen" onClick={onListen}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path fill="currentColor" d="M8 5v14l11-7z" /></svg>
              {TEXT.listen}
            </button>
            <button className="btn" onClick={onDone}>{TEXT.next}</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Без WebGL: коробка в CSS-льду, который тает по удержанию. */
function IceFallback({ active, holding, onMelted }: { active: boolean; holding: boolean; onMelted: () => void }) {
  const [m, setM] = useState(0);
  const st = useRef({ m: 0, autoT: 0, holding: false, fired: false });
  st.current.holding = holding;
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      const s = st.current;
      s.autoT = s.holding ? 0 : s.autoT + 0.05;
      s.m = meltStep(s.m, 0.05, s.holding, s.autoT);
      setM(s.m);
      if (s.m >= 1 && !s.fired) { s.fired = true; onMelted(); }
    }, 50);
    return () => clearInterval(id);
  }, [active, onMelted]);
  return (
    <div className="ice-fb">
      <div className="ice-fb-parcel"><Parcel width={150} /></div>
      <div className="ice-fb-ice" style={{ opacity: 1 - m, transform: `scale(${1 - m * 0.3})` }} />
      <div className="ice-fb-wet" style={{ opacity: m * 0.8, transform: `scaleX(${0.6 + m * 0.6})` }} />
    </div>
  );
}
