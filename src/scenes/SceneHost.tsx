import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { SceneHandle } from './types';
import { createQualityMonitor } from '../lib/quality';

/**
 * Создаёт сцену на своём canvas при монтировании, запускает и останавливает её
 * по active, освобождает при размонтировании. Если сцену создать не удалось
 * (нет WebGL, ошибка шейдера), показывает fallback.
 */
export default function SceneHost<H extends SceneHandle>({ create, active, fallback, onReady, className }: {
  create: (c: HTMLCanvasElement) => Promise<H>;
  active: boolean;
  fallback: ReactNode;
  onReady?: (h: H) => void;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const handle = useRef<H | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    const c = ref.current;
    if (!c) return;
    // Safari может отобрать контекст при нехватке памяти: тогда показываем CSS-версию
    const onLost = (e: Event) => {
      e.preventDefault();
      console.warn('webgl context lost');
      handle.current?.dispose();
      handle.current = null;
      if (alive) setFailed(true);
    };
    const noGl = import.meta.env.DEV && new URLSearchParams(location.search).has('nogl');
    (noGl ? Promise.reject(new Error('?nogl')) : create(c)).then(
      (h) => {
        if (!alive) { h.dispose(); return; }
        handle.current = h;
        c.addEventListener('webglcontextlost', onLost);
        onReady?.(h);
        setReady(true);
        if (activeRef.current) h.start();
      },
      (err) => { console.warn('scene failed', err); if (alive) setFailed(true); },
    );
    return () => {
      alive = false;
      c.removeEventListener('webglcontextlost', onLost);
      handle.current?.dispose();
      handle.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const h = handle.current;
    if (!h) return;
    if (active) h.start(); else h.stop();
  }, [active]);

  // адаптивное качество: следим за частотой кадров, пока сцена активна
  useEffect(() => {
    if (!active || !ready || typeof requestAnimationFrame !== 'function') return;
    const mon = createQualityMonitor((q) => handle.current?.setQuality(q));
    let raf = 0, last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && !document.hidden) mon.frame(now - last);
      last = now;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, ready]);

  if (failed) return <>{fallback}</>;
  return <canvas ref={ref} className={`scene-canvas touch ${className ?? ''}`} />;
}
