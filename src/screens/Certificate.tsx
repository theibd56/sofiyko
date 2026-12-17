import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { TEXT } from '../config';
import { fmtCountdown } from '../lib/lock';
import { renderCard, saveCard } from '../lib/saveCard';
import type { Certificate as Cert } from '../lib/vault';

export default function Certificate({ cert, unlocked, msLeft, test }: { cert: Cert; unlocked: boolean; msLeft: number; test: boolean }) {
  return (
    <div className="cert-wrap">
      {test && <span className="test-badge">{TEXT.test}</span>}
      <motion.div className="cert-flip" animate={{ rotateY: unlocked ? 0 : 180 }} initial={false} transition={{ duration: 1.1, ease: [0.3, 0, 0.2, 1] }}>
        <AnimatePresence initial={false} mode="wait">
          {unlocked ? <Open key="open" cert={cert} /> : <Locked key="locked" msLeft={msLeft} amount={cert.amount} />}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function CardHead({ amount }: { amount: number }) {
  return (
    <div className="cert-head">
      <div className="cert-brand">Золотое яблоко</div>
      <div className="cert-amount">{amount.toLocaleString('ru-RU')} ₽</div>
    </div>
  );
}

function Locked({ msLeft, amount }: { msLeft: number; amount: number }) {
  return (
    <motion.div className="cert-card locked" style={{ rotateY: 180 }} exit={{ opacity: 0 }}>
      <CardHead amount={amount} />
      <div className="cert-lock">
        <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z" /></svg>
        <div className="cert-locked-text">{TEXT.locked}</div>
        <div className="cert-countdown">{fmtCountdown(msLeft)}</div>
      </div>
    </motion.div>
  );
}

function Open({ cert }: { cert: Cert }) {
  const [saving, setSaving] = useState(false);
  // рисуем картинку заранее, чтобы «Сохранить» открыл меню iOS прямо в жесте нажатия
  const [png, setPng] = useState<Blob | null>(null);
  useEffect(() => {
    let alive = true;
    renderCard(cert).then((b) => { if (alive) setPng(b); }, () => {});
    return () => { alive = false; };
  }, [cert]);
  return (
    <motion.div className="cert-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <CardHead amount={cert.amount} />
      <Field label="Номер" value={cert.number} />
      <Field label="PIN" value={cert.pin} />
      {cert.barcode && <div className="cert-barcode"><img src={cert.barcode} alt="штрихкод сертификата" /></div>}
      <button
        className="btn cert-save"
        disabled={saving}
        onClick={async () => {
          setSaving(true);
          await saveCard(png ?? (await renderCard(cert)), 'zolotoe-yabloko.png').catch(() => {});
          setSaving(false);
        }}
      >
        {TEXT.save}
      </button>
    </motion.div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); } catch { /* старый Safari */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className="cert-field">
      <div>
        <div className="cert-label">{label}</div>
        <div className="cert-value">{value}</div>
      </div>
      <button className="cert-copy" onClick={copy}>{copied ? TEXT.copied : TEXT.copy}</button>
    </div>
  );
}
