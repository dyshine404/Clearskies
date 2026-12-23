import { useEffect, useState } from 'react';

const HOT = '#ff4d6d', WARM = '#ffa23d', MIX = '#4f7cff', COOL = '#38d6ff', GOLD = '#ffc857';

/** Seconds since mount, updated every animation frame. Frozen when the viewer prefers reduced motion. */
function useTick() {
  const [t, setT] = useState(0.35);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0; const t0 = performance.now();
    const loop = (now: number) => { setT((now - t0) / 1000); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return t;
}
const mix = (a: string, b: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`;
};

/** Reciprocating compressor: crank, rod, piston and reed valves through the four parts of a stroke. */
export function Recip() {
  const th = (useTick() * 1.6) % (2 * Math.PI); // 0 = top dead centre
  const cx = 110, cy = 172, r = 20, L = 56;
  const pinY = cy - (r * Math.cos(th) + Math.sqrt(L * L - (r * Math.sin(th)) ** 2));
  const top = pinY - 12, head = 52;
  const phase = th < 0.5 ? 0 : th < Math.PI ? 1 : th < 5.2 ? 2 : 3;
  const names = ['Re-expansion', 'Suction', 'Compression', 'Discharge'];
  const notes = [
    'Gas trapped in the clearance space expands first. No new gas enters yet.',
    'Cylinder pressure falls below suction pressure. The suction reed opens and vapor fills the cylinder.',
    'Both reeds are shut. The piston squeezes the vapor and it gets hot.',
    'Cylinder pressure rises above head pressure. The discharge reed opens and hot gas leaves.',
  ];
  const vol = (top - head) / 48, heat = phase === 1 ? 0 : phase === 0 ? 0.7 : Math.min(1, 1 - vol + 0.1);
  return (
    <div className="visual">
      <svg viewBox="0 0 340 214">
        <path d={`M40 30 H88 V${head}`} fill="none" stroke={COOL} strokeWidth="5" strokeLinecap="round" opacity={phase === 1 ? 1 : 0.3} />
        <path d={`M132 ${head} V30 H180`} fill="none" stroke={HOT} strokeWidth="5" strokeLinecap="round" opacity={phase === 3 ? 1 : 0.3} />
        <text x="40" y="22" className="sm" textAnchor="start" fill={COOL}>SUCTION</text><text x="180" y="22" className="sm" textAnchor="end" fill={HOT}>DISCHARGE</text>
        <rect x="80" y="44" width="60" height="118" rx="6" fill="#0c1322" stroke="#8fa3c8" strokeOpacity=".6" strokeWidth="1.5" />
        <rect x="83" y={head} width="54" height={Math.max(2, top - head)} fill={mix(COOL, HOT, heat)} opacity=".75" />
        <path d="M80 50 H140" stroke="#8fa3c8" strokeWidth="4" />
        <line x1="84" y1={head + 1} x2="100" y2={head + 1 + (phase === 1 ? 8 : 0)} stroke={COOL} strokeWidth="3" strokeLinecap="round" />
        <line x1="136" y1={head - 3} x2="120" y2={head - 3 - (phase === 3 ? 8 : 0)} stroke={HOT} strokeWidth="3" strokeLinecap="round" />
        <rect x="83" y={top} width="54" height="26" rx="4" fill="#c9d6f2" /><path d={`M83 ${top + 7} H137 M83 ${top + 12} H137`} stroke="#1b2540" strokeWidth="1.5" />
        <circle cx={cx} cy={cy} r={r + 12} fill="#121a2c" stroke="#8fa3c8" strokeOpacity=".4" />
        <line x1={cx} y1={pinY} x2={cx + r * Math.sin(th)} y2={cy - r * Math.cos(th)} stroke="#8fa3c8" strokeWidth="6" strokeLinecap="round" />
        <circle cx={cx} cy={pinY} r="4" fill="#1b2540" /><circle cx={cx} cy={cy} r="5" fill="#c9d6f2" />
        <circle cx={cx + r * Math.sin(th)} cy={cy - r * Math.cos(th)} r="5" fill={GOLD} />
        <text x="200" y="66" className="sm" textAnchor="start">STROKE</text>
        <text x="200" y="90" className="big" textAnchor="start" fill={[WARM, COOL, GOLD, HOT][phase]}>{names[phase]}</text>
        {names.map((n, i) => <g key={n} opacity={i === phase ? 1 : 0.35}><circle cx="204" cy={112 + i * 17} r="3.5" fill={[WARM, COOL, GOLD, HOT][i]} /><text x="214" y={115.5 + i * 17} className="cap" textAnchor="start">{n}</text></g>)}
        <text x="110" y="208" className="sm" textAnchor="middle">CRANKSHAFT</text>
      </svg>
      <div className="visual-note on"><b>{names[phase]}</b><span>{notes[phase]}</span></div>
    </div>
  );
}

const spiral = (cx: number, cy: number, rot: number) => {
  const pts: string[] = [];
  for (let a = 0.9; a <= 6.6 * Math.PI; a += 0.12) { const rad = 3 + 2.7 * a; pts.push(`${(cx + rad * Math.cos(a + rot)).toFixed(1)} ${(cy + rad * Math.sin(a + rot)).toFixed(1)}`); }
  return 'M' + pts.join(' L');
};
/** Scroll compressor: the orbiting scroll circles without rotating, walking gas pockets from the rim to the centre. */
export function Scroll() {
  const t = useTick() * 2.4, ro = 4.6, cx = 104, cy = 108;
  const fixed = spiral(cx, cy, 0), orb = spiral(cx + ro * Math.cos(t), cy + ro * Math.sin(t), Math.PI);
  return (
    <div className="visual">
      <svg viewBox="0 0 340 216">
        <defs><radialGradient id="sc-g"><stop offset="0" stopColor={HOT} /><stop offset=".45" stopColor={WARM} stopOpacity=".7" /><stop offset="1" stopColor={COOL} stopOpacity=".45" /></radialGradient></defs>
        <circle cx={cx} cy={cy} r="74" fill="#0c1322" stroke="#8fa3c8" strokeOpacity=".5" strokeWidth="1.5" />
        <circle cx={cx} cy={cy} r="66" fill="url(#sc-g)" opacity=".55" />
        <path d={fixed} fill="none" stroke="#c9d6f2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d={orb} fill="none" stroke={GOLD} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={cx} cy={cy} r="5" fill="#0c1322" stroke={HOT} strokeWidth="2" />
        <path d="M14 108 H30" stroke={COOL} strokeWidth="5" strokeLinecap="round" /><path d="M26 102 l8 6 -8 6" fill="none" stroke={COOL} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="170" y="206" className="sm" textAnchor="middle">GAS ENTERS AT THE RIM AND LEAVES AT THE CENTRE</text>
        <g><rect x="196" y="40" width="12" height="12" rx="3" fill="#c9d6f2" /><text x="216" y="50" className="cap" textAnchor="start">Fixed scroll</text>
          <rect x="196" y="62" width="12" height="12" rx="3" fill={GOLD} /><text x="216" y="72" className="cap" textAnchor="start">Orbiting scroll</text>
          <rect x="196" y="84" width="12" height="12" rx="3" fill={COOL} /><text x="216" y="94" className="cap" textAnchor="start">Suction pockets</text>
          <rect x="196" y="106" width="12" height="12" rx="3" fill={HOT} /><text x="216" y="116" className="cap" textAnchor="start">Discharge port</text></g>
        <text x="196" y="146" className="sm" textAnchor="start">NO VALVES · NO PISTONS</text>
        <text x="196" y="162" className="sm" textAnchor="start">IT ORBITS, IT DOES NOT SPIN</text>
      </svg>
    </div>
  );
}

const RACK_PARTS: Record<string, [string, string]> = {
  comp: ['Parallel compressors', 'Several compressors share one suction header and one discharge header. The controller turns them on and off in steps to match the store\'s load, and the rack keeps running if one fails.'],
  dis: ['Discharge header and oil separator', 'Hot gas from every compressor meets here. The separator strips out oil and sends it back to the compressors before the gas goes to the roof.'],
  cond: ['Condenser and receiver', 'The condenser rejects the store\'s heat outdoors. The receiver holds the liquid reserve that the changing load and defrosts need.'],
  liq: ['Liquid header', 'One liquid supply feeds every circuit. Each case line-up or walk-in taps off it through its own solenoid and expansion valve.'],
  circ: ['Circuits', 'Each circuit is its own evaporator load. A suction regulator (EPR) holds that circuit at its own temperature, above the common suction pressure.'],
  suc: ['Suction header', 'All circuits return here. The rack is controlled to hold this one pressure, set low enough for the coldest circuit on the group.'],
};
/** Parallel rack: compressors on common headers feeding several case circuits. */
export function Rack() {
  const [sel, setSel] = useState('comp');
  const hit = (id: string) => ({ onClick: () => setSel(id), style: { cursor: 'pointer' }, opacity: sel === id ? 1 : 0.7 });
  const line = (d: string, c: string) => (<><path d={d} stroke={c} strokeWidth="6" fill="none" opacity=".25" strokeLinecap="round" strokeLinejoin="round" /><path d={d} stroke={c} strokeWidth="3" fill="none" strokeDasharray="2 10" strokeLinecap="round" strokeLinejoin="round" className="flow" /></>);
  const rows = [['DAIRY CASES', '28°F'], ['MEAT CASES', '22°F'], ['WALK-IN COOLER', '25°F']];
  return (
    <div className="visual">
      <svg viewBox="0 0 340 226">
        <g {...hit('dis')}>{line('M62 78 H30 M62 112 H30 M62 146 H30 M62 180 H30 M30 180 V30 H44', HOT)}
          <rect x="44" y="18" width="16" height="26" rx="6" fill="#1a2440" stroke={GOLD} strokeWidth="1.4" /><text x="52" y="12" className="sm" textAnchor="middle">OIL SEP</text>{line('M60 30 H84', HOT)}</g>
        <g {...hit('cond')}><rect x="84" y="14" width="86" height="32" rx="9" fill="rgba(255,138,61,.14)" stroke={WARM} strokeOpacity=".7" />
          <path d="M92 24 H162 M92 30 H162 M92 36 H162" stroke={WARM} strokeWidth="2.5" strokeLinecap="round" /><text x="127" y="58" className="sm" textAnchor="middle">CONDENSER</text>
          {line('M170 30 H198', WARM)}<rect x="198" y="21" width="60" height="18" rx="9" fill="#1a2440" stroke={WARM} strokeWidth="1.4" /><text x="228" y="52" className="sm" textAnchor="middle">RECEIVER</text></g>
        <g {...hit('liq')}>{line('M258 30 H322 V190', WARM)}<text x="333" y="112" className="sm" textAnchor="middle" transform="rotate(90 333 112)">LIQUID HEADER</text></g>
        <g {...hit('circ')}>{rows.map(([n, tmp], i) => { const y = 88 + i * 46; return (
          <g key={n}>{line(`M322 ${y} H294`, WARM)}<path d={`M294 ${y - 6} l-10 6 10 6z M274 ${y - 6} l10 6 -10 6z`} fill="#1a2440" stroke={GOLD} strokeWidth="1.2" strokeLinejoin="round" />
            {line(`M274 ${y} H262`, MIX)}<rect x="178" y={y - 15} width="84" height="30" rx="8" fill="rgba(79,124,255,.16)" stroke={MIX} strokeOpacity=".7" />
            <text x="220" y={y - 2} className="sm" textAnchor="middle">{n}</text><text x="220" y={y + 10} className="cap" textAnchor="middle" fill={COOL}>{tmp} coil</text>
            {line(`M178 ${y} H160`, COOL)}<path d={`M160 ${y} l-7 -6 -7 6 7 6z`} fill="#1a2440" stroke={COOL} strokeWidth="1.2" strokeLinejoin="round" /></g>); })}</g>
        <g {...hit('suc')}>{line('M146 88 H118 M146 134 H118 M146 180 H118 M118 196 V70 M118 78 H86 M118 112 H86 M118 146 H86 M118 180 H86', COOL)}<text x="126" y="218" className="sm" textAnchor="start">SUCTION HEADER</text></g>
        <g {...hit('comp')}>{[78, 112, 146, 180].map((y, i) => <g key={y}><circle cx="74" cy={y} r="12" fill="#1a2440" stroke="#8fa3c8" strokeWidth="1.3" />
          <g className={i < 3 ? 'spin' : ''} style={{ transformOrigin: `74px ${y}px` }}><path d={`M74 ${y - 7} v14 M67 ${y} h14`} stroke={i < 3 ? '#c9d6f2' : '#56627d'} strokeWidth="2.2" strokeLinecap="round" /></g></g>)}
          <text x="70" y="206" className="sm" textAnchor="middle">COMPRESSORS</text></g>
      </svg>
      <div className="visual-note on"><b>{RACK_PARTS[sel][0]}</b><span>{RACK_PARTS[sel][1]}</span></div>
    </div>
  );
}

/** Rooftop unit cutaway with an economizer the learner can switch between minimum outdoor air and free cooling. */
export function Rtu() {
  const [free, setFree] = useState(false);
  const oa = free ? 80 : 15, ra = free ? 12 : 80; // damper blade angle from closed, degrees
  const blades = (x: number, y: number, vertical: boolean, ang: number, col: string) => [0, 1, 2].map((i) => {
    const bx = vertical ? x : x + 7 + i * 13, by = vertical ? y + 7 + i * 13 : y;
    return <line key={i} x1={bx - (vertical ? 0 : 6)} y1={by - (vertical ? 6 : 0)} x2={bx + (vertical ? 0 : 6)} y2={by + (vertical ? 6 : 0)} stroke={col} strokeWidth="2.6" strokeLinecap="round"
      style={{ transformOrigin: `${bx}px ${by}px`, transform: `rotate(${ang}deg)`, transition: 'transform .7s cubic-bezier(.2,.8,.2,1)' }} />;
  });
  const air = (d: string, c: string, w: number, o = 1) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeDasharray="2 9" strokeLinecap="round" strokeLinejoin="round" className="flow" opacity={o} style={{ transition: 'opacity .5s' }} />;
  return (
    <div className="visual">
      <svg viewBox="0 0 340 196">
        <rect x="26" y="150" width="190" height="14" fill="#1a2440" stroke="#56627d" /><text x="121" y="178" className="sm" textAnchor="middle">ROOF CURB</text>
        <rect x="26" y="50" width="290" height="100" rx="8" fill="#0c1322" stroke="#8fa3c8" strokeOpacity=".6" strokeWidth="1.5" />
        <path d="M216 50 V150" stroke="#8fa3c8" strokeOpacity=".5" strokeDasharray="3 4" />
        <path d="M26 58 L6 74 V100 H26" fill="#121a2c" stroke="#8fa3c8" strokeOpacity=".6" />
        {blades(30, 58, true, oa, COOL)}{blades(40, 140, false, 90 - ra, WARM)}
        <path d="M92 60 l8 9 -8 9 8 9 -8 9 8 9 -8 9 8 9 -8 9 8 9" fill="none" stroke="#c9d6f2" strokeWidth="1.6" opacity=".7" />
        <path d="M112 62 L124 62 L118 142 L106 142z" fill="rgba(56,214,255,.2)" stroke={COOL} strokeWidth="1.4" />
        <circle cx="150" cy="112" r="19" fill="#121a2c" stroke="#8fa3c8" strokeWidth="1.3" />
        <g className="spin" style={{ transformOrigin: '150px 112px' }}>{[0, 60, 120].map((a) => <line key={a} x1="150" y1="96" x2="150" y2="128" stroke="#c9d6f2" strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${a} 150 112)`} />)}</g>
        <rect x="178" y="62" width="30" height="40" rx="5" fill="rgba(255,138,61,.12)" stroke={WARM} strokeOpacity=".6" /><path d="M184 94 q4 -12 0 -22 M193 94 q4 -12 0 -22 M202 94 q4 -12 0 -22" stroke={WARM} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        {air('M2 84 H88', COOL, free ? 5 : 2.4, free ? 1 : 0.6)}{air('M60 172 V120 H88', WARM, free ? 2 : 4.5, free ? 0.25 : 1)}
        {air('M100 108 H132 M170 112 H192 V172', free ? COOL : MIX, 4.5)}
        <rect x="228" y="104" width="30" height="40" rx="12" fill="#1a2440" stroke="#8fa3c8" strokeWidth="1.2" />
        <g className={free ? '' : 'spin'} style={{ transformOrigin: '243px 124px' }}><path d="M243 114 v20 M233 124 h20" stroke={free ? '#56627d' : '#c9d6f2'} strokeWidth="2.2" strokeLinecap="round" /></g>
        <path d="M300 60 V142 M306 60 V142" stroke={free ? '#56627d' : HOT} strokeWidth="3" strokeLinecap="round" strokeDasharray="1 5" />
        <ellipse cx="270" cy="50" rx="24" ry="5" fill="#121a2c" stroke="#8fa3c8" strokeOpacity=".7" />
        {!free && air('M258 44 V18 M270 44 V14 M282 44 V18', HOT, 3)}
        <g className="lbl"><text x="4" y="46" textAnchor="start" fill={COOL}>outdoor air</text><text x="60" y="190" textAnchor="middle" fill={WARM}>return air</text><text x="192" y="190" textAnchor="middle" fill={MIX}>supply air</text>
          <text x="102" y="46" textAnchor="end">FILTERS</text><text x="150" y="146" textAnchor="middle">BLOWER</text><text x="193" y="46" textAnchor="middle">HEAT</text>
          <text x="266" y="164" textAnchor="middle">COMPRESSOR</text><text x="258" y="76" textAnchor="middle">CONDENSER</text><text x="110" y="46" textAnchor="start">COIL</text></g>
      </svg>
      <div className="seg"><button className={!free ? 'on' : ''} onClick={() => setFree(false)}>Mechanical cooling</button><button className={free ? 'on' : ''} onClick={() => setFree(true)}>Free cooling</button></div>
      <div className="visual-note on">{free
        ? <><b>Economizer open</b><span>Outdoor air is cool and dry enough to do the job. The outdoor damper opens, the return damper closes down, and the compressor stays off.</span></>
        : <><b>Minimum outdoor air</b><span>It is hot outside. The outdoor damper holds its minimum ventilation position, most air recirculates, and the compressor does the cooling.</span></>}</div>
    </div>
  );
}

/** Thermostatic expansion valve: bulb pressure opens it; evaporator pressure and the spring close it. */
export function Txv() {
  const [sh, setSh] = useState(1); // 0 low, 1 on target, 2 high
  const lift = [1, 5, 10][sh];
  const info = [
    ['Superheat too low', 'The suction line is cold, so bulb pressure drops. Spring and evaporator pressure win and push the pin toward closed. Less refrigerant enters the coil.'],
    ['Superheat on target', 'The three forces balance. The valve holds a steady opening and the coil leaves with a few degrees of superheat.'],
    ['Superheat too high', 'The suction line warms the bulb, its pressure rises and pushes the diaphragm down. The valve opens further and feeds more refrigerant.'],
  ][sh];
  const arrow = (x: number, y1: number, y2: number, c: string) => <g stroke={c} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d={`M${x} ${y1} V${y2}`} /><path d={`M${x - 6} ${y2 + (y2 > y1 ? -7 : 7)} L${x} ${y2} L${x + 6} ${y2 + (y2 > y1 ? -7 : 7)}`} /></g>;
  return (
    <div className="visual">
      <svg viewBox="0 0 340 206">
        <path d="M112 44 Q150 8 188 44z" fill="#1a2440" stroke={HOT} strokeWidth="1.6" />
        <path d={`M112 44 Q150 ${44 + lift} 188 44`} fill="none" stroke="#c9d6f2" strokeWidth="2.5" style={{ transition: 'all .6s' }} />
        <path d="M150 20 C150 4 250 4 262 30 S300 120 300 138" fill="none" stroke={HOT} strokeWidth="1.6" strokeDasharray="3 3" />
        <rect x="112" y="44" width="76" height="126" rx="8" fill="#0c1322" stroke="#8fa3c8" strokeOpacity=".6" strokeWidth="1.5" />
        <g style={{ transform: `translateY(${lift}px)`, transition: 'transform .6s cubic-bezier(.2,.8,.2,1)' }}>
          <path d="M150 46 V104" stroke="#c9d6f2" strokeWidth="3" /><path d="M142 104 H158 L150 118z" fill="#c9d6f2" />
        </g>
        <path d="M112 120 H140 M160 120 H188" stroke="#8fa3c8" strokeWidth="4" />
        <path d={`M140 ${132 + lift} l20 5 -20 5 20 5 -20 5 20 5 -20 5`} fill="none" stroke={GOLD} strokeWidth="2.2" strokeLinejoin="round" style={{ transition: 'all .6s' }} />
        <path d="M40 108 H112" stroke={WARM} strokeWidth="7" opacity=".3" strokeLinecap="round" /><path d="M40 108 H112" stroke={WARM} strokeWidth="3.4" strokeDasharray="2 10" strokeLinecap="round" className="flow" />
        <path d="M188 132 H240 V150 H336" stroke={MIX} strokeWidth="7" opacity=".3" fill="none" strokeLinejoin="round" /><path d="M188 132 H240 V150 H336" stroke={COOL} strokeWidth={1.6 + sh * 1.4} strokeDasharray="2 10" fill="none" strokeLinecap="round" strokeLinejoin="round" className="flow" style={{ transition: 'stroke-width .6s' }} />
        <rect x="278" y="138" width="44" height="12" rx="6" fill="#1a2440" stroke={HOT} strokeWidth="1.5" />
        {arrow(128, 54, 76, HOT)}{arrow(128, 164, 142, COOL)}{arrow(172, 164, 142, GOLD)}
        <g className="lbl"><text x="162" y="186" textAnchor="start" fill={GOLD}>spring closes</text><text x="138" y="186" textAnchor="end" fill={COOL}>evaporator pressure closes</text>
          <text x="106" y="64" textAnchor="end" fill={HOT}>bulb pressure opens</text><text x="60" y="98" textAnchor="middle" fill={WARM}>liquid in</text>
          <text x="300" y="132" textAnchor="middle" fill={HOT}>sensing bulb</text><text x="290" y="172" textAnchor="middle" fill={COOL}>suction line</text></g>
      </svg>
      <div className="seg">{['Low', 'On target', 'High'].map((n, i) => <button key={n} className={sh === i ? 'on' : ''} onClick={() => setSh(i)}>{n}</button>)}</div>
      <div className="visual-note on"><b>{info[0]}</b><span>{info[1]}</span></div>
    </div>
  );
}
