import { useEffect, useRef, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'motion/react';
import { TEXT } from '../config';
import { fmtCountdown } from '../lib/lock';
import { renderCard, saveCard } from '../lib/saveCard';
import type { Certificate as Cert } from '../lib/vault';
import { prefersReducedMotion } from '../scenes/types';

const money = (n: number) => `${n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} ₽`;

/**
 * Подарочная карта в стиле «Золотого яблока»: лицо — бренд и номинал, оборот — номер,
 * PIN, штрихкод (пока замок закрыт — только замок, данных в DOM нет). Касание переворачивает,
 * если вести пальцем — карта наклоняется и по ней бегут блики.
 */
export default function Certificate({ cert, unlocked, msLeft, test }: { cert: Cert; unlocked: boolean; msLeft: number; test: boolean }) {
  const [side, setSide] = useState<'front' | 'back'>('front');
  // как только сертификат открылся — один раз сами показываем оборот
  const shown = useRef(false);
  useEffect(() => {
    if (!unlocked || shown.current) return;
    shown.current = true;
    const id = setTimeout(() => setSide('back'), 1400);
    return () => clearTimeout(id);
  }, [unlocked]);

  return (
    <div className="cert-wrap">
      {test && <span className="test-badge">{TEXT.test}</span>}
      <Card3D side={side} onFlip={() => setSide((s) => (s === 'front' ? 'back' : 'front'))}>
        <Front amount={cert.amount} />
        {unlocked ? <BackOpen cert={cert} /> : <BackLocked />}
      </Card3D>
      <p className="cert-tip">нажми, чтобы перевернуть</p>
      {unlocked ? <Actions cert={cert} /> : <div className="cert-until"><span>до открытия</span><div className="cert-countdown">{fmtCountdown(msLeft)}</div></div>}
    </div>
  );
}

function Card3D({ side, onFlip, children }: { side: 'front' | 'back'; onFlip: () => void; children: [React.ReactNode, React.ReactNode] }) {
  const reduced = prefersReducedMotion();
  const tx = useMotionValue(0), ty = useMotionValue(0); // наклон от пальца, градусы
  const rx = useSpring(tx, { stiffness: 160, damping: 18 });
  const ry = useSpring(ty, { stiffness: 160, damping: 18 });
  const flip = useSpring(0, { stiffness: 90, damping: 16 });
  useEffect(() => { flip.set(side === 'back' ? 180 : 0); }, [side, flip]);
  const rotateY = useTransform(() => flip.get() + ry.get());
  // блик бежит против наклона
  const gx = useTransform(ry, [-35, 35], [85, 15]);
  const gy = useTransform(rx, [-25, 25], [15, 85]);
  const glare = useMotionTemplate`radial-gradient(70% 55% at ${gx}% ${gy}%, rgba(255,255,255,.38), rgba(255,255,255,0) 60%)`;
  const sheenX = useTransform(ry, [-35, 35], [-60, 60]);
  const sheen = useMotionTemplate`linear-gradient(115deg, transparent ${useTransform(sheenX, (v) => 30 + v / 3)}%, rgba(255,236,190,.28) ${useTransform(sheenX, (v) => 42 + v / 3)}%, transparent ${useTransform(sheenX, (v) => 54 + v / 3)}%)`;

  // лёгкое «дыхание» карты, пока её не трогают
  const touching = useRef(false);
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (touching.current) return;
      const t = (now - t0) / 1000;
      tx.set(4 * Math.sin(t * 0.9));
      ty.set(7 * Math.sin(t * 0.6 + 1));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, tx, ty]);

  const start = useRef<{ x: number; y: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    start.current = { x: e.clientX, y: e.clientY };
    touching.current = true;
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* jsdom */ }
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dx = e.clientX - start.current.x, dy = e.clientY - start.current.y;
    ty.set(Math.max(-35, Math.min(35, dx * 0.35)));
    tx.set(Math.max(-25, Math.min(25, -dy * 0.3)));
  };
  const onUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null; touching.current = false;
    tx.set(0); ty.set(0);
    if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 10) onFlip();
  };

  return (
    <div className="zy-stage">
      <motion.div
        className="zy-card touch"
        data-side={side}
        role="button"
        aria-label="перевернуть карту"
        style={{ rotateX: rx, rotateY }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div className="zy-face front">
          {children[0]}
          <motion.div className="zy-sheen" style={{ backgroundImage: sheen }} />
          <motion.div className="zy-glare" style={{ backgroundImage: glare }} />
        </div>
        <div className="zy-face back">
          {children[1]}
          <motion.div className="zy-glare" style={{ backgroundImage: glare }} />
        </div>
      </motion.div>
    </div>
  );
}

function Apple({ size = 54 }: { size?: number }) {
  return (
    <svg className="zy-apple" width={size} height={size * 1.08} viewBox="0 0 100 108" aria-hidden>
      <defs>
        <linearGradient id="zyGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1c2" /><stop offset=".3" stopColor="#e9c36a" />
          <stop offset=".6" stopColor="#b8862e" /><stop offset=".85" stopColor="#f3d68c" /><stop offset="1" stopColor="#9c6b1f" />
        </linearGradient>
      </defs>
      <path fill="url(#zyGold)" d="M50 30c-6-5-14-8-22-7C12 25 3 39 5 56c2 22 16 46 32 48 6 1 9-2 13-2s7 3 13 2c16-2 30-26 32-48 2-17-7-31-23-33-8-1-16 2-22 7z" />
      <path fill="url(#zyGold)" d="M51 28c0-10 4-19 13-25 2 9-2 20-13 25z" />
      <path fill="rgba(255,255,255,.35)" d="M22 40c-6 6-8 16-6 25 1-9 5-17 12-22z" />
    </svg>
  );
}

function Front({ amount }: { amount: number }) {
  return (
    <div className="zy-front">
      <div className="zy-top">
        <span className="zy-kind">ПОДАРОЧНАЯ КАРТА</span>
        <span className="zy-amount">{money(amount)}</span>
      </div>
      <Apple />
      <div className="zy-word">ЗОЛОТОЕ ЯБЛОКО</div>
    </div>
  );
}

function BackLocked() {
  return (
    <div className="zy-back locked">
      <div className="zy-stripe" />
      <div className="cert-lock">
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z" /></svg>
        <div className="cert-locked-text">{TEXT.locked}</div>
      </div>
    </div>
  );
}

function BackOpen({ cert }: { cert: Cert }) {
  return (
    <div className="zy-back">
      <div className="zy-stripe" />
      <div className="zy-data">
        <div><div className="cert-label">Номер</div><div className="cert-value">{cert.number}</div></div>
        <div><div className="cert-label">PIN</div><div className="cert-value">{cert.pin}</div></div>
      </div>
      {cert.barcode && <img className="zy-barcode" src={cert.barcode} alt="штрихкод сертификата" />}
      <div className="zy-small">{money(cert.amount)} · goldapple.ru</div>
    </div>
  );
}

function Actions({ cert }: { cert: Cert }) {
  const [saving, setSaving] = useState(false);
  // рисуем картинку заранее, чтобы «Сохранить» открыл меню iOS прямо в жесте нажатия
  const [png, setPng] = useState<Blob | null>(null);
  useEffect(() => {
    let alive = true;
    renderCard(cert).then((b) => { if (alive) setPng(b); }, () => {});
    return () => { alive = false; };
  }, [cert]);
  return (
    <div className="cert-actions">
      <Copy label="номер" value={cert.number} />
      <Copy label="PIN" value={cert.pin} />
      <button
        className="btn gold cert-save"
        disabled={saving}
        onClick={async () => {
          setSaving(true);
          await saveCard(png ?? (await renderCard(cert)), 'zolotoe-yabloko.png').catch(() => {});
          setSaving(false);
        }}
      >
        {TEXT.save}
      </button>
    </div>
  );
}

function Copy({ label, value }: { label: string; value: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setState('ok'); } catch { setState('fail'); }
    setTimeout(() => setState('idle'), 1600);
  };
  return (
    <button className="cert-copy" onClick={copy}>
      {state === 'ok' ? TEXT.copied : state === 'fail' ? 'Выдели и скопируй' : `${TEXT.copy} ${label}`}
    </button>
  );
}
