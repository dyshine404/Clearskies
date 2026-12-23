import { useEffect, useState } from 'react';
import type { Visual } from '../lib/content';
import { Rack, Recip, Rtu, Scroll, Txv } from './Machines';

const HOT = '#ff4d6d', WARM = '#ffa23d', MIX = '#4f7cff', COOL = '#38d6ff';

interface Part { id: string; name: string; state: string; detail: string }
const COOLING: Part[] = [
  { id: 'comp', name: 'Compressor', state: 'Low-pressure vapor in, high-pressure vapor out', detail: 'The pump of the system. It squeezes cool suction vapor into hot, high-pressure discharge gas. It must never be fed liquid.' },
  { id: 'dis', name: 'Discharge line', state: 'Hot, high-pressure superheated vapor', detail: 'The hottest line in the system. It carries the heat picked up indoors plus the heat of compression to the condenser.' },
  { id: 'cond', name: 'Condenser (outdoor coil)', state: 'Vapor condenses to liquid', detail: 'Rejects heat to the outdoor air. The gas cools to saturation, condenses, then subcools a few degrees as liquid.' },
  { id: 'liq', name: 'Liquid line', state: 'Warm, high-pressure subcooled liquid', detail: 'A small line carrying solid liquid to the metering device. Subcooling is measured here.' },
  { id: 'meter', name: 'Metering device', state: 'Pressure drops, liquid starts to flash', detail: 'A TXV, piston or EEV. It creates the pressure drop that makes the refrigerant cold enough to absorb heat.' },
  { id: 'mix', name: 'Evaporator inlet', state: 'Cold, low-pressure liquid and vapor mix', detail: 'Mostly liquid with some flash gas, at the low-side saturation temperature.' },
  { id: 'evap', name: 'Evaporator (indoor coil)', state: 'Liquid boils to vapor', detail: 'Absorbs heat from indoor air. The refrigerant boils off, then picks up a few degrees of superheat.' },
  { id: 'suc', name: 'Suction line', state: 'Cool, low-pressure superheated vapor', detail: 'The large insulated line back to the compressor. Superheat is measured here.' },
];
const HEATING: Part[] = [
  { id: 'comp', name: 'Compressor', state: 'Runs the same direction in both modes', detail: 'The compressor never reverses. The reversing valve redirects its discharge gas to the indoor coil for heating.' },
  { id: 'dis', name: 'Outdoor vapor path', state: 'Cool, low-pressure vapor back to the compressor', detail: 'In heating mode the outdoor coil is the evaporator, so vapor leaving it is the suction gas.' },
  { id: 'cond', name: 'Outdoor coil (now the evaporator)', state: 'Liquid boils, absorbing outdoor heat', detail: 'Even 20°F air holds heat. The coil runs colder than the air, so it frosts and needs a defrost cycle.' },
  { id: 'liq', name: 'Liquid line', state: 'Liquid flowing toward the outdoor coil', detail: 'Flow in the liquid line reverses in heating mode. The outdoor metering device is now the active one.' },
  { id: 'meter', name: 'Metering device', state: 'Pressure drop before the outdoor coil', detail: 'Heat pumps have a metering device for each coil, with check valves or a bidirectional TXV/EEV.' },
  { id: 'mix', name: 'Indoor liquid outlet', state: 'Warm, high-pressure liquid', detail: 'Refrigerant leaves the indoor coil as liquid after giving its heat to the house.' },
  { id: 'evap', name: 'Indoor coil (now the condenser)', state: 'Hot gas condenses, heating the air', detail: 'Hot discharge gas condenses here and its heat goes into the supply air.' },
  { id: 'suc', name: 'Vapor line', state: 'Hot, high-pressure discharge gas', detail: 'The large line is hot in heating mode. Pressures here are high side, so mind your gauge connections.' },
];

export function CycleDiagram({ heat = false, interactive = true }: { heat?: boolean; interactive?: boolean }) {
  const [sel, setSel] = useState<string | null>(null);
  const parts = heat ? HEATING : COOLING;
  const part = parts.find((p) => p.id === sel);
  // line colors for cooling; heating swaps hot and cold sides
  const c = heat ? { dis: COOL, liq: WARM, mix: WARM, suc: HOT, cond: [COOL, MIX], evap: [HOT, WARM] } : { dis: HOT, liq: WARM, mix: MIX, suc: COOL, cond: [HOT, WARM], evap: [MIX, COOL] };
  const hit = (id: string) => (interactive ? { onClick: () => setSel(id === sel ? null : id), style: { cursor: 'pointer' } } : {});
  const on = (id: string) => (sel === id ? 1 : sel ? 0.35 : 1);
  const pipe = (id: string, d: string, color: string) => (
    <g {...hit(id)} opacity={on(id)}>
      <path d={d} stroke="transparent" strokeWidth="22" fill="none" />
      <path d={d} stroke={color} strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".28" />
      <path d={d} stroke={color} strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 11" className={heat && (id === 'liq' || id === 'mix' || id === 'dis' || id === 'suc') ? 'flow rev' : 'flow'} />
    </g>
  );
  const coil = (id: string, x: number, cols: string[]) => (
    <g {...hit(id)} opacity={on(id)}>
      <rect x={x} y="66" width="74" height="118" rx="14" fill={`url(#g-${id}${heat ? 'h' : ''})`} opacity=".16" />
      <rect x={x} y="66" width="74" height="118" rx="14" fill="none" stroke={cols[0]} strokeOpacity=".5" strokeWidth="1.2" />
      <path d={`M${x + 37} 66 v10 h-22 v14 h44 v14 h-44 v14 h44 v14 h-44 v14 h44 v14 h-22 v10`} fill="none" stroke={`url(#g-${id}${heat ? 'h' : ''})`} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
  return (
    <div className="visual">
      <svg viewBox="0 0 340 262" className="cycle">
        <defs>
          {(['cond', 'evap'] as const).map((k) => (
            <linearGradient key={k} id={`g-${k}${heat ? 'h' : ''}`} x1="0" y1={k === 'cond' ? '1' : '0'} x2="0" y2={k === 'cond' ? '0' : '1'}>
              <stop offset="0" stopColor={c[k][0]} /><stop offset="1" stopColor={c[k][1]} />
            </linearGradient>
          ))}
          <radialGradient id="g-comp" cx=".35" cy=".3"><stop offset="0" stopColor="#3a4763" /><stop offset="1" stopColor="#121a2c" /></radialGradient>
        </defs>
        {pipe('dis', 'M198 222 H287 V184', c.dis)}
        {pipe('liq', 'M287 66 V36 H188', c.liq)}
        {pipe('mix', 'M152 36 H53 V66', c.mix)}
        {pipe('suc', 'M53 184 V222 H142', c.suc)}
        {coil('evap', 16, c.evap)}
        {coil('cond', 250, c.cond)}
        <g {...hit('meter')} opacity={on('meter')}>
          <path d="M152 24 l18 12 -18 12z M188 24 l-18 12 18 12z" fill="#1a2440" stroke="#ffc857" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="170" cy="36" r="3" fill="#ffc857" />
        </g>
        <g {...hit('comp')} opacity={on('comp')}>
          <rect x="142" y="196" width="56" height="52" rx="18" fill="url(#g-comp)" stroke="#8fa3c8" strokeOpacity=".6" strokeWidth="1.2" />
          <g className="spin" style={{ transformOrigin: '170px 222px' }}>
            <path d="M170 208 a14 14 0 0 1 14 14 h-6 a8 8 0 0 0 -8 -8z M170 236 a14 14 0 0 1 -14 -14 h6 a8 8 0 0 0 8 8z" fill="#c9d6f2" opacity=".85" />
          </g>
        </g>
        <g className="lbl">
          <text x="98" y="118" textAnchor="start">{heat ? 'INDOOR' : 'EVAPORATOR'}</text>
          <text x="98" y="132" textAnchor="start" fill={c.evap[1]}>{heat ? 'condenser' : 'absorbs heat'}</text>
          <text x="242" y="118" textAnchor="end">{heat ? 'OUTDOOR' : 'CONDENSER'}</text>
          <text x="242" y="132" textAnchor="end" fill={c.cond[1]}>{heat ? 'evaporator' : 'rejects heat'}</text>
          <text x="170" y="16" textAnchor="middle">METERING DEVICE</text>
          <text x="170" y="259" textAnchor="middle">COMPRESSOR{heat ? ' + REVERSING VALVE' : ''}</text>
          <text x="112" y="29" textAnchor="middle" fill={c.mix}>{heat ? 'liquid' : 'cold mix'}</text>
          <text x="232" y="29" textAnchor="middle" fill={c.liq}>liquid</text>
          <text x="100" y="215" textAnchor="middle" fill={c.suc}>{heat ? 'hot gas' : 'suction'}</text>
          <text x="244" y="215" textAnchor="middle" fill={c.dis}>{heat ? 'suction' : 'discharge'}</text>
        </g>
      </svg>
      {interactive && (
        <div className={`visual-note ${part ? 'on' : ''}`}>
          {part ? (<><b>{part.name}</b><span className="state">{part.state}</span><span>{part.detail}</span></>) : <span className="muted">Tap any part or line to see what the refrigerant is doing there.</span>}
        </div>
      )}
    </div>
  );
}

function HeatFlow() {
  return (
    <div className="visual">
      <svg viewBox="0 0 340 150">
        <defs>
          <linearGradient id="hf-h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffb347" /><stop offset="1" stopColor={HOT} /></linearGradient>
          <linearGradient id="hf-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={COOL} /><stop offset="1" stopColor={MIX} /></linearGradient>
          <linearGradient id="hf-a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={WARM} /><stop offset="1" stopColor={COOL} /></linearGradient>
        </defs>
        <rect x="14" y="24" width="104" height="102" rx="20" fill="url(#hf-h)" opacity=".9" />
        <rect x="222" y="24" width="104" height="102" rx="20" fill="url(#hf-c)" opacity=".9" />
        <text x="66" y="72" textAnchor="middle" className="big">95°F</text><text x="66" y="94" textAnchor="middle" className="sm">HOT</text>
        <text x="274" y="72" textAnchor="middle" className="big">40°F</text><text x="274" y="94" textAnchor="middle" className="sm">COLD</text>
        {[50, 75, 100].map((y, i) => (
          <path key={y} d={`M128 ${y} H206`} stroke="url(#hf-a)" strokeWidth="4" strokeLinecap="round" strokeDasharray="3 12" className="flow fwd" style={{ animationDelay: `${i * -0.3}s` }} />
        ))}
        <path d="M200 66 l12 9 -12 9" fill="none" stroke={COOL} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <text x="170" y="140" textAnchor="middle" className="cap">Heat always moves from hot to cold</text>
      </svg>
    </div>
  );
}

function Saturation() {
  return (
    <div className="visual">
      <svg viewBox="0 0 340 170">
        <defs>
          <linearGradient id="sat-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={COOL} /><stop offset="1" stopColor={MIX} /></linearGradient>
          <clipPath id="sat-clip"><rect x="40" y="18" width="92" height="136" rx="26" /></clipPath>
        </defs>
        <rect x="40" y="18" width="92" height="136" rx="26" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.3)" strokeWidth="1.5" />
        <g clipPath="url(#sat-clip)">
          <rect x="40" y="92" width="92" height="70" fill="url(#sat-l)" opacity=".85" />
          <path d="M40 92 q11.5 -6 23 0 t23 0 t23 0 t23 0 v6 h-92z" fill={COOL} className="wave" />
          {[58, 80, 104, 118].map((x, i) => <circle key={x} cx={x} cy="140" r={2.5 + (i % 2)} fill="#fff" opacity=".7" className="bubble" style={{ animationDelay: `${i * -0.7}s` }} />)}
        </g>
        <text x="86" y="62" textAnchor="middle" className="sm">VAPOR</text>
        <text x="86" y="128" textAnchor="middle" className="sm" fill="#04121f">LIQUID</text>
        <text x="158" y="48" className="cap" textAnchor="start">Saturated: liquid and vapor together</text>
        <text x="158" y="84" className="big" textAnchor="start">118 psig</text>
        <text x="158" y="104" className="sm" textAnchor="start">R-410A at saturation</text>
        <text x="158" y="138" className="big" textAnchor="start" fill={COOL}>40°F</text>
        <text x="158" y="156" className="sm" textAnchor="start">one pressure, one temperature</text>
      </svg>
    </div>
  );
}

function Ohms() {
  const [cover, setCover] = useState<'V' | 'I' | 'R'>('V');
  const f = { V: 'V = I × R', I: 'I = V ÷ R', R: 'R = V ÷ I' }[cover];
  const cell = (k: 'V' | 'I' | 'R', x: number, y: number, name: string) => (
    <g onClick={() => setCover(k)} style={{ cursor: 'pointer' }} opacity={cover === k ? 0.28 : 1}>
      <circle cx={x} cy={y} r="27" fill="transparent" />
      <text x={x} y={y + 6} textAnchor="middle" className="huge">{k}</text>
      <text x={x} y={y + 24} textAnchor="middle" className="sm">{name}</text>
    </g>
  );
  return (
    <div className="visual">
      <svg viewBox="0 0 340 170">
        <defs><linearGradient id="ohm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffc857" /><stop offset="1" stopColor={WARM} /></linearGradient></defs>
        <path d="M105 14 L196 150 H14z" fill="rgba(255,200,87,.07)" stroke="url(#ohm)" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M52 94 H158 M105 94 V150" stroke="url(#ohm)" strokeWidth="2" opacity=".6" />
        {cell('V', 105, 62, 'volts')}{cell('I', 70, 118, 'amps')}{cell('R', 140, 118, 'ohms')}
        <text x="270" y="70" textAnchor="middle" className="sm">COVER WHAT YOU NEED</text>
        <text x="270" y="102" textAnchor="middle" className="big" fill="#ffc857">{f}</text>
        <text x="270" y="130" textAnchor="middle" className="cap">tap V, I or R</text>
      </svg>
    </div>
  );
}

function Thermostat() {
  const wires = [
    ['R', '#ff4d4d', '24 V power'], ['C', '#4f7cff', 'Common'], ['Y', '#ffd23d', 'Cooling / compressor'],
    ['G', '#3ddc97', 'Indoor fan'], ['W', '#f2f5fa', 'Heat'], ['O/B', '#ff8a3d', 'Reversing valve'],
  ];
  return (
    <div className="visual">
      <svg viewBox="0 0 340 206">
        <rect x="12" y="8" width="316" height="190" rx="18" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.12)" />
        {wires.map(([t, col, name], i) => {
          const y = 30 + i * 29;
          return (
            <g key={t}>
              <path d={`M12 ${y} H96`} stroke={col} strokeWidth="5" strokeLinecap="round" />
              <rect x="96" y={y - 11} width="52" height="22" rx="6" fill="#1a2440" stroke={col} strokeWidth="1.4" />
              <circle cx="108" cy={y} r="4.5" fill="#8fa3c8" /><path d={`M105 ${y} h6`} stroke="#1a2440" strokeWidth="1.4" />
              <text x="130" y={y + 4.5} textAnchor="middle" className="term">{t}</text>
              <text x="162" y={y + 4.5} className="cap" textAnchor="start">{name}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function Micron() {
  const [v, setV] = useState(5000);
  useEffect(() => {
    const t = setInterval(() => setV((x) => (x <= 320 ? 5000 : Math.max(320, Math.round(x * 0.9 - 8)))), 180);
    return () => clearInterval(t);
  }, []);
  const ok = v <= 500, w = Math.min(1, Math.log10(v / 100) / Math.log10(50));
  return (
    <div className="visual">
      <svg viewBox="0 0 340 150">
        <rect x="40" y="12" width="260" height="126" rx="20" fill="#0c1322" stroke="rgba(255,255,255,.14)" />
        <rect x="58" y="28" width="224" height="62" rx="10" fill="#07101c" stroke={ok ? '#3ddc97' : 'rgba(56,214,255,.35)'} />
        <text x="262" y="72" textAnchor="end" className="lcd" fill={ok ? '#3ddc97' : COOL}>{v.toLocaleString()}</text>
        <text x="70" y="46" className="sm" textAnchor="start">MICRONS</text>
        <rect x="58" y="104" width="224" height="8" rx="4" fill="rgba(255,255,255,.08)" />
        <rect x="58" y="104" width={224 * w} height="8" rx="4" fill={ok ? '#3ddc97' : COOL} style={{ transition: 'width .18s linear' }} />
        <path d={`M${58 + 224 * (Math.log10(5) / Math.log10(50))} 99 v18`} stroke="#ffc857" strokeWidth="2" />
        <text x={58 + 224 * (Math.log10(5) / Math.log10(50))} y="130" textAnchor="middle" className="sm" fill="#ffc857">500 TARGET</text>
      </svg>
    </div>
  );
}

export function VisualView({ kind }: { kind: Visual }) {
  switch (kind) {
    case 'cycle': return <CycleDiagram />;
    case 'heat-pump': return <CycleDiagram heat />;
    case 'heat-flow': return <HeatFlow />;
    case 'saturation': return <Saturation />;
    case 'ohms-law': return <Ohms />;
    case 'thermostat': return <Thermostat />;
    case 'micron': return <Micron />;
    case 'recip': return <Recip />;
    case 'scroll': return <Scroll />;
    case 'rack': return <Rack />;
    case 'rtu': return <Rtu />;
    case 'txv': return <Txv />;
  }
}
