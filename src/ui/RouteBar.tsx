/** «ДАНАНГ ····✈···· БРАТСК» с движущимся самолётиком. */
export default function RouteBar({ progress }: { progress: number }) {
  return (
    <div className="route">
      <span>ДАНАНГ</span>
      <div className="route-line">
        <div className="route-done" style={{ width: `${progress * 100}%` }} />
        <svg className="route-plane" style={{ left: `${progress * 100}%` }} viewBox="0 0 24 24" width="18" height="18" aria-hidden>
          <path fill="currentColor" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" transform="rotate(90 12 12)" />
        </svg>
      </div>
      <span>БРАТСК</span>
    </div>
  );
}
