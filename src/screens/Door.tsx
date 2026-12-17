import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CERT_LOCK_ENABLED, HINT_DELAY_MS, TEXT } from '../config';
import { useIdle } from '../lib/useIdle';
import { isTestMode, isUnlocked, msUntilUnlock } from '../lib/lock';
import { markFinished } from '../lib/storage';
import type { Vault } from '../lib/vault';
import SceneHost from '../scenes/SceneHost';
import { createBowScene, type BowHandle } from '../scenes/bow';
import Hint from '../ui/Hint';
import Parcel from '../ui/Parcel';
import Letter from './Letter';
import Certificate from './Certificate';

type Phase = 'bow' | 'envelope' | 'letter' | 'cert';

export default function Door({ active, vault, finaleOnly }: { active: boolean; vault: Vault; finaleOnly: boolean }) {
  const [phase, setPhase] = useState<Phase>(finaleOnly ? 'letter' : 'bow');
  const [untied, setUntied] = useState(finaleOnly);
  const [dot, setDot] = useState<{ x: number; y: number } | null>(null);
  const bow = useRef<BowHandle | null>(null);
  const { idle, reset } = useIdle(HINT_DELAY_MS);
  const resetRef = useRef(reset);
  resetRef.current = reset;
  const test = isTestMode(location.search);
  const [now, setNow] = useState(Date.now());

  const onUntied = useCallback(() => setUntied(true), []);
  const onBoxOpen = useCallback(() => setPhase((p) => (p === 'bow' ? 'envelope' : p)), []);
  const create = useCallback(
    (c: HTMLCanvasElement) => createBowScene(c, { onUntied, onBoxOpen, finaleOnly, onTouch: () => resetRef.current() }),
    [onUntied, onBoxOpen, finaleOnly],
  );

  const hint = active && idle && !untied;
  useEffect(() => {
    if (!hint) return;
    const id = setInterval(() => setDot(bow.current?.tailPoint() ?? null), 120);
    return () => clearInterval(id);
  }, [hint]);

  // замок: тикаем раз в секунду, пока открыт сертификат
  useEffect(() => {
    if (phase !== 'cert') return;
    markFinished();
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [phase]);
  const unlocked = isUnlocked(now, CERT_LOCK_ENABLED, test);

  return (
    <div className="screen door">
      <div className="door-bg"><div className="door-frame" /><div className="door-light" /></div>
      <SceneHost
        create={create}
        active={active}
        onReady={(h) => { bow.current = h; }}
        fallback={<BowFallback finaleOnly={finaleOnly} onUntied={onUntied} onBoxOpen={onBoxOpen} />}
      />
      <motion.p className="title door-title" animate={{ opacity: untied ? 0 : 1 }} transition={{ duration: 0.8 }}>{TEXT.door}</motion.p>
      {hint && dot && <div className="pull-dot" style={{ left: dot.x, top: dot.y }} />}
      <Hint text={TEXT.doorHint} show={hint} />

      <AnimatePresence>
        {phase === 'envelope' && (
          <motion.button
            className="envelope"
            aria-label="письмо"
            initial={{ y: 90, opacity: 0, scale: 0.7 }}
            animate={{ y: [90, -10, 0], opacity: 1, scale: 1 }}
            exit={{ y: -40, opacity: 0, scale: 1.2 }}
            transition={{ duration: 1.4, ease: 'easeOut' }}
            onClick={() => setPhase('letter')}
          >
            <span className="env-flap" />
            <span className="env-seal" />
            <motion.span className="env-tap" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 2, repeat: Infinity }}>открой</motion.span>
          </motion.button>
        )}
        {phase === 'letter' && <Letter key="letter" text={vault.letter} onNext={() => setPhase('cert')} />}
        {phase === 'cert' && (
          <motion.div key="cert" className="finale" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
            <motion.h2 initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5, duration: 1.2 }}>
              {TEXT.finale}
            </motion.h2>
            <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 1, ease: [0.2, 0.8, 0.2, 1] }}>
              <Certificate cert={vault.certificate} unlocked={unlocked} msLeft={msUntilUnlock(now)} test={test} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Без WebGL: коробка с бантом; потянуть или нажать на ленту — и она открывается. */
function BowFallback({ finaleOnly, onUntied, onBoxOpen }: { finaleOnly: boolean; onUntied: () => void; onBoxOpen: () => void }) {
  const [open, setOpen] = useState(finaleOnly);
  const start = useRef<number | null>(null);
  const go = () => {
    if (open) return;
    setOpen(true); onUntied();
    setTimeout(onBoxOpen, 1200);
  };
  return (
    <div className="bow-fb touch"
      onPointerDown={(e) => { start.current = e.clientY; }}
      onPointerMove={(e) => { if (start.current !== null && Math.abs(e.clientY - start.current) > 60) go(); }}
      onPointerUp={() => { if (start.current !== null) go(); start.current = null; }}
    >
      <div className={`bow-fb-box ${open ? 'open' : ''}`}>
        <div className="bow-fb-lid" />
        <Parcel width={190} />
        <div className="bow-fb-ribbon v" /><div className="bow-fb-ribbon h" />
        <div className="opened-bow bow-fb-bow" />
        {open && <div className="bow-fb-glow" />}
      </div>
    </div>
  );
}
