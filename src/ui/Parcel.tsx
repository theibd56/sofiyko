import type { CSSProperties, ReactNode } from 'react';

/** Крафтовая коробка на CSS: фронт, кромка крышки, скотч, волокна. */
export default function Parcel({ width = 220, children, style, className = '' }: {
  width?: number; children?: ReactNode; style?: CSSProperties; className?: string;
}) {
  return (
    <div className={`parcel ${className}`} style={{ width, height: width * 0.72, ...style }}>
      <div className="parcel-top" />
      <div className="parcel-front">
        <div className="parcel-fibers" />
        <div className="parcel-tape" />
        {children}
      </div>
    </div>
  );
}

export function Label({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div className="label" style={style}>{children}</div>;
}
