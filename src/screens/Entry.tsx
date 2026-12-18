import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls } from 'motion/react';
import { TEXT } from '../config';
import { maskDate, isCompleteDate, isRealDate } from '../lib/dateMask';
import { openVault, type Vault } from '../lib/vault';
import { saveDate, clearAll } from '../lib/storage';
import Parcel, { Label } from '../ui/Parcel';

type Phase = 'input' | 'checking' | 'network' | 'insecure' | 'success';

export default function Entry({ onUnlocked, autoDate }: { onUnlocked: (v: Vault) => void; autoDate: string | null }) {
  const [value, setValue] = useState('');
  const [phase, setPhase] = useState<Phase>(autoDate ? 'checking' : 'input');
  const [badDate, setBadDate] = useState(false);
  const [errors, setErrors] = useState(0);
  const [track, setTrack] = useState<string | null>(null);
  const [auto, setAuto] = useState(!!autoDate);
  const last = useRef('');
  const shake = useAnimationControls();
  const inputRef = useRef<HTMLInputElement>(null);

  const check = useCallback(async (date: string) => {
    last.current = date;
    setPhase('checking');
    const r = await openVault(date);
    if (r.ok) {
      saveDate(date);
      setTrack(date);
      setPhase('success');
      setTimeout(() => onUnlocked(r.vault), 1200);
    } else if (r.reason === 'network') {
      setPhase('network');
    } else if (r.reason === 'insecure') {
      setPhase('insecure');
    } else {
      if (auto) { clearAll(); setAuto(false); setPhase('input'); return; }
      setErrors((e) => e + 1);
      setPhase('input');
      void shake.start({ x: [0, -12, 10, -7, 4, 0], transition: { duration: 0.35 } });
      setTimeout(() => setValue(''), 350);
    }
  }, [auto, onUnlocked, shake]);

  useEffect(() => { if (autoDate) void check(autoDate); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onChange = (raw: string) => {
    if (phase !== 'input') return;
    const m = maskDate(raw);
    setValue(m);
    setBadDate(false);
    if (!isCompleteDate(m)) return;
    if (!isRealDate(m)) {
      setBadDate(true);
      void shake.start({ x: [0, -12, 10, -7, 4, 0], transition: { duration: 0.35 } });
      setTimeout(() => setValue(''), 350);
      return;
    }
    inputRef.current?.blur();
    void check(m);
  };

  const hint = badDate ? TEXT.entryBadDate : errors > 0 ? TEXT.entryHints[Math.min(errors, 3) - 1] : null;

  return (
    <div className="screen entry">
      <div className="entry-glow" />
      <p className="title">{TEXT.entryTitle}</p>
      <motion.div
        className="entry-parcel"
        animate={phase === 'success' ? { y: -8, scale: 1.04 } : { y: [0, -3, 0] }}
        transition={phase === 'success' ? { duration: 0.8 } : { duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Parcel width={230}>
          <Label style={{ left: 18, top: 22, transform: 'rotate(-3deg)' }}>
            <div className="label-route">{TEXT.route}</div>
            <div className="label-track">
              TRACK №{' '}
              {track ? <PunchedDate text={track} /> : <span className="label-redacted">██.██.████</span>}
            </div>
            <div className="label-barcode" />
          </Label>
        </Parcel>
        <div className="parcel-shadow" />
      </motion.div>

      <div className="entry-form">
        {!auto && phase !== 'success' && (
          <motion.div animate={shake}>
            <input
              ref={inputRef}
              className="date-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              enterKeyHint="done"
              placeholder="ДД.ММ.ГГГГ"
              aria-label="трек-номер"
              value={value}
              disabled={phase !== 'input'}
              onChange={(e) => onChange(e.target.value)}
            />
          </motion.div>
        )}
        <div className="entry-status">
          {phase === 'checking' && !auto && <span className="dim">{TEXT.entryChecking}</span>}
          {phase === 'input' && hint && (
            <motion.span key={badDate ? 'bad' : errors} className="entry-hint" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
              {hint}
            </motion.span>
          )}
          {phase === 'insecure' && (
            <div className="entry-net"><span>{TEXT.entryInsecure}</span></div>
          )}
          {phase === 'network' && (
            <div className="entry-net">
              <span>{TEXT.entryNetwork}</span>
              <button className="btn" onClick={() => void check(last.current)}>{TEXT.retry}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PunchedDate({ text }: { text: string }) {
  return (
    <span className="label-date">
      {text.split('').map((ch, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, scale: 1.8, filter: 'blur(2px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ delay: 0.05 + i * 0.06, duration: 0.18 }}
        >
          {ch}
        </motion.span>
      ))}
    </span>
  );
}
