import { TEXT } from '../config';

export default function Opened({ ready, error, onFinale, onRestart, onRetry }: {
  ready: boolean; error: boolean; onFinale: () => void; onRestart: () => void; onRetry: () => void;
}) {
  return (
    <div className="screen opened">
      <div className="opened-box">
        <div className="opened-bow" aria-hidden />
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
