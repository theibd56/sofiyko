import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { TEXT } from '../config';
import { prefersReducedMotion } from '../scenes/types';
import { createEnvelope, ENV_HANDOFF, type EnvelopeHandle } from '../scenes/envelope';

const FOLD = [0.45, 0.05, 0.25, 1] as const;
// после передачи листа из 3D-конверта, секунды
const U = { top: 0.55, bottom: 1.25, done: 2.3 };
const AUTO_OPEN_MS = 15000;
// только в разработке: ?slow=8 замедляет сценарий, чтобы рассмотреть кадры
const SLOW = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('slow') ?? 1) || 1 : 1;

/**
 * Конверт — настоящая 3D-сцена (scenes/envelope.ts): печать, клапан на петле, лист
 * поднимается из кармана и летит к центру. Там его подхватывает лист из DOM —
 * сложенный втрое — и раскрывается: сначала верхняя треть, потом нижняя, с текстом
 * на каждой трети. Без WebGL сразу показывается сложенный лист.
 */
export default function Letter({ text, onNext }: { text: string; onNext: () => void }) {
  const reduced = prefersReducedMotion();
  const [opened, setOpened] = useState(false);
  const [handoff, setHandoff] = useState(false);
  const [done, setDone] = useState(false);
  const [envOK, setEnvOK] = useState(true);
  const env = useRef<EnvelopeHandle | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ W: 360, h: 600 });
  const [s0, setS0] = useState(0.85);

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

  // 3D-конверт: соотношение сторон сложенного листа — как у DOM-листа
  const aspect = size.W / Math.max(1, Math.round(size.h / 3));
  useEffect(() => {
    if (!canvas.current || done) return;
    try { env.current = createEnvelope(canvas.current, aspect, reduced ? 6 : 1 / SLOW); } catch { setEnvOK(false); return; }
    return () => { env.current?.dispose(); env.current = null; };
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { env.current?.setAspect(aspect); }, [aspect]);

  const open = () => {
    if (opened) return;
    env.current?.open();
    setOpened(true);
  };
  useEffect(() => {
    if (opened) return;
    const id = setTimeout(open, AUTO_OPEN_MS);
    return () => clearTimeout(id);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!opened) return;
    const lead = envOK && !reduced ? ENV_HANDOFF * SLOW : 0;
    if (env.current) setS0(Math.min(1, env.current.letterPx() / size.W));
    const a = setTimeout(() => setHandoff(true), lead * 1000);
    const b = setTimeout(() => setDone(true), (lead + (reduced ? 0 : U.done * SLOW)) * 1000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [opened]); // eslint-disable-line react-hooks/exhaustive-deps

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

  // без 3D-конверта сложенный лист виден сразу
  const showPacket = handoff || !envOK;
  return (
    <motion.div className={`letter-wrap${opened ? ' open' : ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
      {envOK && !done && (
        <motion.canvas ref={canvas} className="env-canvas" aria-hidden animate={{ opacity: handoff ? 0 : 1 }} transition={{ duration: 0.35 }} />
      )}
      <div className="letter" style={{ height: done ? undefined : size.h }}>
        <div ref={measure} className="letter-body letter-measure" style={{ visibility: 'hidden' }} aria-hidden>{content(false)}</div>
        {done ? (
          <motion.div key="final" className="letter-body letter-final" initial={{ opacity: reduced ? 0 : 1 }} animate={{ opacity: 1 }}>
            {content(true)}
            <div className="letter-creases" aria-hidden />
          </motion.div>
        ) : (
          <motion.div
            key="packet"
            className="packet"
            style={{ width: size.W, height: size.h }}
            initial={false}
            animate={showPacket ? { opacity: 1, scale: 1 } : { opacity: 0, scale: s0 }}
            transition={{ duration: envOK ? 0.45 : 0, ease: [0.3, 0.7, 0.2, 1] }}
          >
            <Folded W={size.W} h={size.h} face={content(false)} go={handoff && !reduced} unfold={handoff} />
          </motion.div>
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

/** Лист, сложенный втрое; unfold — раскрыть (go — с анимацией). */
function Folded({ W, h, face, unfold, go }: { W: number; h: number; face: ReactNode; unfold: boolean; go: boolean }) {
  const h3 = Math.round(h / 3), hb = h - 2 * h3;
  const d = (x: number) => (go ? x * SLOW : 0);
  void W;
  return (
    <div className="fold-mid" style={{ top: h3, height: h3 }}>
      <Face content={face} offset={h3} h={h} />
      <motion.div
        className="fold-panel top"
        style={{ height: h3, z: 1 }}
        initial={{ rotateX: -180 }}
        animate={{ rotateX: unfold ? 0 : -180 }}
        transition={{ delay: d(U.top), duration: d(0.85), ease: FOLD }}
      >
        <Face content={face} offset={0} h={h} shade={go ? U.top * SLOW : null} />
        <div className="fold-back" />
      </motion.div>
      <motion.div
        className="fold-panel bottom"
        style={{ height: hb, z: 0.5 }}
        initial={{ rotateX: 180 }}
        animate={{ rotateX: unfold ? 0 : 180 }}
        transition={{ delay: d(U.bottom), duration: d(0.85), ease: FOLD }}
      >
        <Face content={face} offset={2 * h3} h={h} shade={go ? U.bottom * SLOW : null} />
        <div className="fold-back" />
      </motion.div>
    </div>
  );
}

/** Треть листа: та же вёрстка письма, сдвинутая на свою треть. */
function Face({ content, offset, h, shade = null }: { content: ReactNode; offset: number; h: number; shade?: number | null }) {
  return (
    <div className="fold-face" aria-hidden>
      <div className="letter-body letter-clone" style={{ height: h, top: -offset }}>
        {content}
        {/* следы сгибов видны уже во время раскрытия */}
        <div className="letter-creases" aria-hidden />
      </div>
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
