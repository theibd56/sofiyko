import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';

export interface HoldBind {
  onPointerDown: (e: PointerEvent) => void;
  onPointerUp: (e: PointerEvent) => void;
  onPointerCancel: (e: PointerEvent) => void;
  onPointerLeave: (e: PointerEvent) => void;
}

/**
 * Удержание: прогресс растёт, пока палец прижат, и откатывается ×2, когда отпущен.
 * Если касаний не было autoAfterMs, прогресс заполняется сам.
 */
export function useHold(
  durationMs: number,
  opts: { autoAfterMs?: number; onDone: () => void; enabled?: boolean },
): { progress: number; holding: boolean; bind: HoldBind } {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const s = useRef({ p: 0, holding: false, lastTouch: Date.now(), last: Date.now(), done: false });
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const enabled = opts.enabled ?? true;

  useEffect(() => {
    if (!enabled) return;
    s.current.last = Date.now();
    s.current.lastTouch = Date.now();
    const id = setInterval(() => {
      const st = s.current;
      const now = Date.now();
      const dt = now - st.last;
      st.last = now;
      if (st.done) return;
      const auto = optsRef.current.autoAfterMs;
      const autoOn = !st.holding && auto != null && now - st.lastTouch >= auto;
      let p = st.p;
      if (st.holding || autoOn) p += dt / durationMs;
      else p -= (2 * dt) / durationMs;
      p = Math.min(1, Math.max(0, p));
      if (p !== st.p) { st.p = p; setProgress(p); }
      if (p >= 1) { st.done = true; optsRef.current.onDone(); }
    }, 16);
    return () => clearInterval(id);
  }, [durationMs, enabled]);

  const down = useCallback((e: PointerEvent) => {
    try { (e.currentTarget as Element | undefined)?.setPointerCapture?.(e.pointerId); } catch { /* синтетика */ }
    s.current.holding = true;
    s.current.lastTouch = Date.now();
    setHolding(true);
  }, []);
  const up = useCallback(() => {
    if (!s.current.holding) return;
    s.current.holding = false;
    s.current.lastTouch = Date.now();
    setHolding(false);
  }, []);

  return { progress, holding, bind: { onPointerDown: down, onPointerUp: up, onPointerCancel: up, onPointerLeave: up } };
}
