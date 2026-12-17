import { TEXT } from '../config';

export default function Opened({ ready, error, onFinale, onRestart, onRetry }: {
  ready: boolean; error: boolean; onFinale: () => void; onRestart: () => void; onRetry: () => void;
}) {
  return (
    <div className="screen opened">
      <div className="opened-box">
        <svg className="opened-svg" viewBox="0 0 120 80" width="120" height="80" aria-hidden>
          <defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f6dc97" /><stop offset=".5" stopColor="#e3b45c" /><stop offset="1" stopColor="#a8742a" /></linearGradient></defs>
          <g fill="url(#gold)">
            <path d="M58 36 C40 10 12 8 10 24 C8 40 36 44 58 40 Z" />
            <path d="M62 36 C80 10 108 8 110 24 C112 40 84 44 62 40 Z" />
            <path d="M56 40 L40 76 L48 72 L52 78 L60 42 Z" />
            <path d="M64 40 L80 76 L72 72 L68 78 L60 42 Z" />
            <ellipse cx="60" cy="38" rx="8" ry="7" />
          </g>
          <g fill="rgba(80,45,10,.35)"><path d="M58 36 C44 18 22 16 20 26 C30 22 44 26 58 38 Z" /><path d="M62 36 C76 18 98 16 100 26 C90 22 76 26 62 38 Z" /></g>
        </svg>
        <h1>{TEXT.opened}</h1>
        {error ? (
          <>
            <p className="note">{TEXT.entryNetwork}</p>
            <button className="btn" onClick={onRetry}>{TEXT.retry}</button>
          </>
        ) : (
          <>
            <button className="btn gold" disabled={!ready} onClick={onFinale}>{TEXT.toFinale}</button>
            <button className="btn" disabled={!ready} onClick={onRestart}>{TEXT.restart}</button>
          </>
        )}
      </div>
    </div>
  );
}
