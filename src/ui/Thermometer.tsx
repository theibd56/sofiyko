const MIN = -35, MAX = 35;

/** Стеклянный градусник: столбик от тёплого к холодному. */
export default function Thermometer({ value }: { value: number }) {
  const f = (value - MIN) / (MAX - MIN);
  const warm = Math.min(1, Math.max(0, (value + 10) / 38));
  const color = `rgb(${Math.round(110 + 120 * warm)}, ${Math.round(150 - 60 * warm)}, ${Math.round(235 - 170 * warm)})`;
  return (
    <div className="thermo" aria-label={`${value} градусов`}>
      <div className="thermo-val">{value > 0 ? '+' : value < 0 ? '−' : ''}{Math.abs(value)}°</div>
      <div className="thermo-tube">
        <div className="thermo-fill" style={{ height: `${f * 100}%`, background: color }} />
        <div className="thermo-ticks" />
      </div>
      <div className="thermo-bulb" style={{ background: color }} />
    </div>
  );
}
