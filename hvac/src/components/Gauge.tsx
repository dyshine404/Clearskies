/** Analog manifold gauge: 270° sweep, glass highlight, spring-loaded needle. */
export function Gauge({ value, max, side, label, sub }: { value: number; max: number; side: 'low' | 'high'; label: string; sub?: string }) {
  const col = side === 'low' ? ['#38d6ff', '#4f7cff'] : ['#ff8a3d', '#ff4d6d'];
  const ang = -135 + 270 * Math.min(1, Math.max(0, value / max));
  const pt = (a: number, r: number) => { const t = ((a - 90) * Math.PI) / 180; return [100 + r * Math.cos(t), 100 + r * Math.sin(t)]; };
  const ticks = Array.from({ length: 41 }, (_, i) => i);
  const [ax, ay] = pt(-135, 78), [bx, by] = pt(135, 78);
  return (
    <div className="gauge">
      <svg viewBox="0 0 200 200">
        <defs>
          <radialGradient id={`gf-${side}`} cx=".5" cy=".35" r=".75"><stop offset="0" stopColor="#1b2540" /><stop offset="1" stopColor="#090e1a" /></radialGradient>
          <linearGradient id={`gr-${side}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={col[0]} /><stop offset="1" stopColor={col[1]} /></linearGradient>
          <linearGradient id="g-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </defs>
        <circle cx="100" cy="100" r="97" fill={`url(#gr-${side})`} />
        <circle cx="100" cy="100" r="90" fill={`url(#gf-${side})`} />
        <path d={`M${ax} ${ay} A78 78 0 1 1 ${bx} ${by}`} fill="none" stroke={`url(#gr-${side})`} strokeWidth="3" strokeLinecap="round" opacity=".55" />
        {ticks.map((i) => {
          const a = -135 + (270 * i) / 40, major = i % 5 === 0;
          const [x1, y1] = pt(a, 74), [x2, y2] = pt(a, major ? 62 : 68);
          const [tx, ty] = pt(a, 50);
          return (
            <g key={i}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={major ? '#e8eefc' : '#6d7d9e'} strokeWidth={major ? 2 : 1} strokeLinecap="round" />
              {major && <text x={tx} y={ty + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#c9d6f2">{Math.round((max * i) / 40)}</text>}
            </g>
          );
        })}
        <text x="100" y="134" textAnchor="middle" fontSize="9" fontWeight="700" letterSpacing="1.5" fill="#6d7d9e">PSIG</text>
        <g style={{ transform: `rotate(${ang}deg)`, transformOrigin: '100px 100px', transition: 'transform 1.1s cubic-bezier(.3,1.5,.5,1)' }}>
          <path d="M100 30 L103.5 100 L100 114 L96.5 100z" fill={col[1]} />
          <path d="M100 30 L100 114 L96.5 100z" fill="#000" opacity=".25" />
        </g>
        <circle cx="100" cy="100" r="9" fill="#c9d6f2" /><circle cx="100" cy="100" r="4" fill="#1b2540" />
        <path d="M100 10 a90 90 0 0 1 90 90 a120 70 0 0 0 -180 0 a90 90 0 0 1 90 -90z" fill="url(#g-glass)" />
      </svg>
      <div className="gauge-read"><b style={{ color: col[0] }}>{value.toFixed(0)}</b> psig</div>
      <div className="gauge-label">{label}</div>
      {sub && <div className="gauge-sub">{sub}</div>}
    </div>
  );
}
