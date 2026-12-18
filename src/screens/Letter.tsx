import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { TEXT } from '../config';
import { prefersReducedMotion } from '../scenes/types';

const EASE = [0.3, 0.7, 0.2, 1] as const;
const FOLD = [0.45, 0.05, 0.25, 1] as const;
// сценарий после нажатия, секунды
const T = { seal: 0, flap: 0.25, lift: 1.0, out: 1.8, top: 2.75, bottom: 3.45, done: 4.45 };
const AUTO_OPEN_MS = 15000;
// только в разработке: ?slow=8 замедляет сценарий, чтобы рассмотреть кадры
const SLOW = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('slow') ?? 1) || 1 : 1;

/**
 * Конверт в 3D: печать трескается, клапан откидывается, письмо, сложенное втрое,
 * поднимается из конверта, конверт уходит вниз, а лист выходит в центр и
 * раскрывается: сначала верхняя треть, потом нижняя, — текст на каждой трети виден
 * прямо во время разворота. После раскрытия на месте сгибов остаются следы.
 */
export default function Letter({ text, onNext }: { text: string; onNext: () => void }) {
  const reduced = prefersReducedMotion();
  const [opened, setOpened] = useState(false);
  const [done, setDone] = useState(false);
  const measure = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ W: 360, h: 600 });

  useLayoutEffect(() => {
    const el = measure.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize({ W: Math.round(r.width), h: Math.round(r.height) });
    };
    read();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read);
    ro?.observe(el);
    void document.fonts?.ready.then(read);
    return () => ro?.disconnect();
  }, []);

  const open = () => {
    if (opened) return;
    setOpened(true);
  };
  useEffect(() => {
    if (opened) return;
    const id = setTimeout(() => setOpened(true), AUTO_OPEN_MS);
    return () => clearTimeout(id);
  }, [opened]);
  useEffect(() => {
    if (!opened) return;
    const id = setTimeout(() => setDone(true), reduced ? 0 : T.done * 1000 * SLOW);
    return () => clearTimeout(id);
  }, [opened, reduced]);

  const paras = text.split(/\n+/);
  const content = (live: boolean) => (
    <>
      <div className="letter-date">31 декабря</div>
      <div className="letter-text">{paras.map((p, i) => <p key={i}>{p}</p>)}</div>
      <div className="letter-actions" style={live ? undefined : { visibility: 'hidden' }}>
        {live && (
          <motion.button className="btn gold" onClick={onNext} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.7 }}>
            {TEXT.forYou}
          </motion.button>
        )}
        {!live && <span className="btn gold">{TEXT.forYou}</span>}
      </div>
    </>
  );

  return (
    <motion.div className={`letter-wrap${opened ? ' open' : ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
      <div className="letter" style={{ height: done ? undefined : size.h }}>
        {/* невидимая копия: по ней меряем лист */}
        <div ref={measure} className="letter-body letter-measure" style={{ visibility: 'hidden' }} aria-hidden>{content(false)}</div>
        {done ? (
          <motion.div className="letter-body letter-final" initial={{ opacity: reduced ? 0 : 1 }} animate={{ opacity: 1 }}>
            {content(true)}
            <div className="letter-creases" aria-hidden />
          </motion.div>
        ) : (
          <Rig opened={opened} reduced={reduced} W={size.W} h={size.h} face={content(false)} />
        )}
      </div>
      {!opened && (
        <button className="env-hit" aria-label="открыть письмо" onClick={open}>
          <motion.span className="env-tap" animate={{ opacity: [0.45, 1, 0.45] }} transition={{ duration: 2, repeat: Infinity }}>нажми, чтобы открыть</motion.span>
        </button>
      )}
    </motion.div>
  );
}

function Rig({ opened, reduced, W, h, face }: { opened: boolean; reduced: boolean; W: number; h: number; face: ReactNode }) {
  const h3 = Math.round(h / 3), hb = h - 2 * h3;
  const ew = Math.min(W * 0.8, 320);
  const s = Math.min(1, (0.88 * ew) / W);
  const eh = Math.max(ew * 0.64, (s * h3) / 0.8);
  const fh = eh * 0.58;
  const y0 = eh / 2 - 8 - (s * h3) / 2;           // сложенный лист внутри конверта
  const y1 = -eh / 2 - (s * h3) / 2 - 14;         // целиком над конвертом
  const t = (x: number) => (reduced ? 0 : x * SLOW);
  const ld = T.out + 0.9 - T.lift;                // длительность пути листа
  // все части конверта двигаются вместе: вниз и прочь, когда лист вынут
  const box = { width: ew, height: eh, left: (W - ew) / 2, top: (h - eh) / 2 };
  const away = opened ? { y: [0, 0, h * 0.9], rotate: [0, 0, 6], opacity: [1, 1, 0] } : undefined;
  const awayT = { duration: t(T.out + 0.8), times: [0, T.out / (T.out + 0.8), 1], ease: 'easeIn' as const };
  // слои по z-index, без 3D-сортировки: подкладка < лист < карман < клапан (закрытый)
  const [flapUp, setFlapUp] = useState(false);
  const [letterOut, setLetterOut] = useState(false);
  useEffect(() => {
    if (!opened) return;
    const a = setTimeout(() => setFlapUp(true), t(T.flap + 0.4) * 1000);
    const b = setTimeout(() => setLetterOut(true), t(T.lift + 0.7) * 1000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [opened]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <motion.div className="env-rig" initial={{ y: 160, scale: 0.6, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: EASE }}>
      <motion.div
        className="env-float"
        animate={opened ? { rotate: 0, y: 0 } : { rotate: [-1.5, 1.5, -1.5], y: [0, -7, 0] }}
        transition={opened ? { duration: 0.6, ease: EASE } : { duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <motion.div className="env-back" style={{ ...box, zIndex: 1 }} animate={away} transition={awayT} />

        {/* сложенный лист */}
        <motion.div
          className="packet"
          style={{ width: W, height: h, zIndex: letterOut ? 5 : 2 }}
          initial={{ y: y0, scale: s }}
          animate={opened ? { y: [y0, y1, y1, 0], scale: [s, s, s, 1] } : { y: y0, scale: s }}
          transition={{ delay: t(T.lift), duration: t(ld), times: [0, 0.7 / ld, 0.8 / ld, 1], ease: EASE }}
        >
          <div className="fold-mid" style={{ top: h3, height: h3 }}>
            <Face content={face} offset={h3} h={h} />
            <motion.div
              className="fold-panel top"
              style={{ height: h3, z: 1 }}
              initial={{ rotateX: -180 }}
              animate={{ rotateX: opened ? 0 : -180 }}
              transition={{ delay: t(T.top), duration: t(0.85), ease: FOLD }}
            >
              <Face content={face} offset={0} h={h} shade={opened && !reduced ? T.top : null} />
              <div className="fold-back" />
            </motion.div>
            <motion.div
              className="fold-panel bottom"
              style={{ height: hb, z: 0.5 }}
              initial={{ rotateX: 180 }}
              animate={{ rotateX: opened ? 0 : 180 }}
              transition={{ delay: t(T.bottom), duration: t(0.85), ease: FOLD }}
            >
              <Face content={face} offset={2 * h3} h={h} shade={opened && !reduced ? T.bottom : null} />
              <div className="fold-back" />
            </motion.div>
          </div>
        </motion.div>

        <motion.svg className="env-pocket" style={{ ...box, zIndex: 3 }} animate={away} transition={awayT} viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id="envSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#efe3cb" /><stop offset="1" stopColor="#e2d2b2" /></linearGradient>
            <linearGradient id="envBot" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#f6ecd8" /><stop offset="1" stopColor="#e9dcc1" /></linearGradient>
          </defs>
          <path d="M0 0 L47 36 L0 64 Z" fill="url(#envSide)" />
          <path d="M100 0 L53 36 L100 64 Z" fill="url(#envSide)" />
          <path d="M0 64 L50 30 L100 64 Z" fill="url(#envBot)" />
          <path d="M0 64 L50 30 L100 64" fill="none" stroke="rgba(120,90,50,.28)" strokeWidth=".5" />
        </motion.svg>

        {/* клапан: откидывается в 3D сам по себе, после середины уходит под лист */}
        <motion.div className="env-flapwrap" style={{ ...box, zIndex: flapUp ? 0 : 4, ['--fh' as string]: `${fh}px` }} animate={away} transition={awayT}>
          <motion.div
            className="env-flap"
            initial={false}
            animate={{ rotateX: opened ? 180 : 0 }}
            transition={{ delay: t(T.flap), duration: t(0.8), ease: EASE }}
          >
            <svg className="flap-face out" viewBox="0 0 100 58" preserveAspectRatio="none" aria-hidden>
              <defs><linearGradient id="envFlap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f3e8d2" /><stop offset="1" stopColor="#e6d7b9" /></linearGradient></defs>
              <path d="M0 0 H100 L54 55 Q50 58 46 55 Z" fill="url(#envFlap)" />
              <path d="M0 0 L46 55 Q50 58 54 55 L100 0" fill="none" stroke="rgba(120,90,50,.3)" strokeWidth=".5" />
            </svg>
            <svg className="flap-face in" viewBox="0 0 100 58" preserveAspectRatio="none" aria-hidden>
              <defs><pattern id="envLining" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.2" height="6" fill="rgba(232,190,110,.35)" /></pattern></defs>
              <path d="M0 0 H100 L54 55 Q50 58 46 55 Z" fill="#7d241b" />
              <path d="M0 0 H100 L54 55 Q50 58 46 55 Z" fill="url(#envLining)" />
            </svg>
            <div className="env-seal"><motion.div
              className="env-seal-in"
              animate={opened ? { scale: [1, 1.15, 0.2], opacity: [1, 1, 0], rotate: [0, -8, 20] } : { scale: 1 }}
              transition={{ duration: t(0.4), delay: t(T.seal) }}
            >
              <Seal />
            </motion.div></div>
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/** Треть листа: та же вёрстка письма, сдвинутая на свою треть. */
function Face({ content, offset, h, shade = null }: { content: ReactNode; offset: number; h: number; shade?: number | null }) {
  return (
    <div className="fold-face" aria-hidden>
      <div className="letter-body letter-clone" style={{ height: h, top: -offset }}>{content}</div>
      {shade !== null && (
        <motion.div className="fold-shade" initial={{ opacity: 0.6 }} animate={{ opacity: 0 }} transition={{ delay: shade + 0.25, duration: 0.7 }} />
      )}
    </div>
  );
}

function Seal() {
  return (
    <svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden>
      <defs>
        <radialGradient id="wax" cx=".38" cy=".32" r=".75">
          <stop offset="0" stopColor="#d9564a" /><stop offset=".55" stopColor="#a8302a" /><stop offset="1" stopColor="#6e1812" />
        </radialGradient>
      </defs>
      <path fill="url(#wax)" d="M20 2c3 0 4 2 7 3s5 0 7 3 0 5 1 8 3 4 2 7-3 3-4 6-1 5-4 7-5-1-8 0-4 3-7 2-3-3-6-4-5 0-6-3 1-5 0-8-3-4-2-7 3-3 4-6 1-5 4-6 5 1 8 0 4-3 7-3z" />
      <circle cx="20" cy="20" r="10.5" fill="none" stroke="rgba(60,8,5,.45)" strokeWidth="1.4" />
      <g stroke="rgba(255,210,190,.55)" strokeWidth="1.3" strokeLinecap="round">
        <path d="M20 13v14M14 16.5l12 7M14 23.5l12-7" />
      </g>
    </svg>
  );
}
