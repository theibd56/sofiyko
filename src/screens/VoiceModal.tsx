import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { TEXT } from '../config';
import { activeLine, fmtTime } from '../lib/lyrics';
import type { TranscriptLine } from '../lib/vault';

let soundNoteShown = false;

export default function VoiceModal({ open, voice, duration, lines, onClose, onNext }: {
  open: boolean; voice: string | null; duration: number; lines: TranscriptLine[]; onClose: () => void; onNext?: () => void;
}) {
  return (
    <AnimatePresence>
      {open && <Player key="player" voice={voice} duration={duration} lines={lines} onClose={onClose} onNext={onNext} />}
    </AnimatePresence>
  );
}

function Player({ voice, duration, lines, onClose, onNext }: { voice: string | null; duration: number; lines: TranscriptLine[]; onClose: () => void; onNext?: () => void }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const clock = useRef({ t: 0, playing: true, mode: 'timer' as 'timer' | 'audio', last: Date.now() });
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [dur, setDur] = useState(duration);
  const [note, setNote] = useState(!soundNoteShown);

  // звук: пробуем играть; если iOS или браузер отказал, текст идёт по своему таймеру
  const tryPlay = () => {
    const a = audio.current;
    if (!a) return;
    try {
      a.currentTime = clock.current.t;
      const p = a.play();
      if (p && typeof p.then === 'function') {
        p.then(() => { clock.current.mode = 'audio'; }, () => { clock.current.mode = 'timer'; });
      }
    } catch { clock.current.mode = 'timer'; }
  };

  useEffect(() => {
    if (voice) {
      const a = new Audio();
      a.preload = 'auto';
      a.src = voice;
      a.addEventListener('loadedmetadata', () => { if (isFinite(a.duration) && a.duration > 0) setDur(a.duration); });
      audio.current = a;
      tryPlay();
    }
    if (note) { soundNoteShown = true; setTimeout(() => setNote(false), 3000); }
    const id = setInterval(() => {
      const c = clock.current;
      const now = Date.now();
      const dt = (now - c.last) / 1000;
      c.last = now;
      if (!c.playing) return;
      const a = audio.current;
      if (c.mode === 'audio' && a && !a.paused) c.t = a.currentTime;
      else c.t += dt;
      const end = a && isFinite(a.duration) && a.duration > 0 ? a.duration : duration;
      if (c.t >= end) { c.t = end; c.playing = false; setPlaying(false); }
      setT(c.t);
    }, 100);
    return () => {
      clearInterval(id);
      try { audio.current?.pause(); } catch { /* jsdom */ }
      audio.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const seek = (to: number) => {
    const c = clock.current;
    c.t = Math.max(0, Math.min(dur, to));
    setT(c.t);
    if (audio.current) try { audio.current.currentTime = c.t; } catch { /* нет метаданных */ }
  };
  const toggle = () => {
    const c = clock.current;
    if (c.playing) {
      c.playing = false;
      try { audio.current?.pause(); } catch { /* jsdom */ }
    } else {
      if (c.t >= dur) seek(0);
      c.playing = true; c.last = Date.now();
      tryPlay();
    }
    setPlaying(c.playing);
  };

  const idx = activeLine(lines, t);
  const col = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const [y, setY] = useState(0);
  useLayoutEffect(() => {
    const el = col.current?.children[Math.max(0, idx)] as HTMLElement | undefined;
    const h = view.current?.clientHeight ?? 0;
    if (el) setY(h * 0.4 - (el.offsetTop + el.offsetHeight / 2));
  }, [idx]);

  return (
    <motion.div
      className="voice"
      role="dialog"
      aria-label="голосовое"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <button className="voice-close" aria-label="закрыть" onClick={onClose}>
        <svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </button>

      <div className="voice-head">
        <button className="voice-play" aria-label={playing ? 'пауза' : 'играть'} onClick={toggle}>
          {playing
            ? <svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
            : <svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M8 5v14l11-7z" /></svg>}
        </button>
        <div className="voice-bar-wrap">
          <div
            className="voice-bar touch"
            onPointerDown={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              seek(((e.clientX - r.left) / r.width) * dur);
            }}
          >
            <div className="voice-bar-fill" style={{ width: `${(t / dur) * 100}%` }} />
            <div className="voice-bar-knob" style={{ left: `${(t / dur) * 100}%` }} />
          </div>
          <div className="voice-time">{fmtTime(t)} / {fmtTime(dur)}</div>
        </div>
      </div>

      <AnimatePresence>
        {note && (
          <motion.div className="voice-note" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9zm12.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" /></svg>
            {TEXT.soundOn}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="voice-lines" ref={view}>
        <motion.div ref={col} animate={{ y }} transition={{ type: 'spring', stiffness: 70, damping: 18 }}>
          {lines.map((l, i) => (
            <p
              key={i}
              className={`voice-line ${i === idx ? 'on' : i < idx ? 'past' : ''}`}
              aria-current={i === idx ? 'true' : undefined}
              onClick={() => seek(l.t)}
            >
              {l.text}
            </p>
          ))}
        </motion.div>
      </div>
      {onNext && <div className="voice-next"><button className="btn" onClick={onNext}>{TEXT.next}</button></div>}
    </motion.div>
  );
}
