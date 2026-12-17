import { TEXT } from '../config';

/** Временная заглушка экрана до его задачи. */
export default function Stub({ title, onDone }: { title: string; onDone?: () => void }) {
  return (
    <div className="screen" style={{ background: '#1b1512' }}>
      <p className="title">{title}</p>
      {onDone && <div className="bottom"><button className="btn" onClick={onDone}>{TEXT.next}</button></div>}
    </div>
  );
}
