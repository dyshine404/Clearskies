import { useState } from 'react';
import { REFRIGERANTS, hasGlide, psig, range, satTemp } from '../lib/pt';
import { Icon } from '../components/Icons';

const num = (s: string) => { const n = parseFloat(s); return Number.isFinite(n) ? n : null; };
function Field({ label, value, set, unit }: { label: string; value: string; set: (v: string) => void; unit: string }) {
  return <label className="field"><span>{label}</span><div className="input-wrap"><input className="input" inputMode="decimal" value={value} onChange={(e) => set(e.target.value)} /><i>{unit}</i></div></label>;
}
function RefPick({ r, set }: { r: string; set: (r: string) => void }) {
  return <div className="seg scroll">{REFRIGERANTS.map((x) => <button key={x} className={x === r ? 'on' : ''} onClick={() => set(x)}>{x}</button>)}</div>;
}
const Out = ({ label, value, tone = '' }: { label: string; value: string; tone?: string }) => <div className={`out ${tone}`}><span>{label}</span><b>{value}</b></div>;

function PtTool() {
  const [r, setR] = useState('R-410A');
  const [lo, hi] = range(r);
  const [t, setT] = useState(40);
  const temp = Math.min(hi, Math.max(lo, t));
  return (
    <>
      <RefPick r={r} set={setR} />
      <div className="pt-read"><div><span>Temperature</span><b>{temp}°F</b></div><div><span>{hasGlide(r) ? 'Dew (vapor)' : 'Pressure'}</span><b className="cold">{psig(r, temp, 'dew').toFixed(1)} <i>psig</i></b></div>
        {hasGlide(r) && <div><span>Bubble (liquid)</span><b className="hot">{psig(r, temp, 'bubble').toFixed(1)} <i>psig</i></b></div>}</div>
      <input type="range" min={lo} max={hi} value={temp} onChange={(e) => setT(Number(e.target.value))} className="slider" />
      <div className="row between muted small"><span>{lo}°F</span><span>{hi}°F</span></div>
      {hasGlide(r) && <p className="muted small">This blend has glide. Use dew point for superheat and bubble point for subcooling.</p>}
    </>
  );
}

function ShScTool() {
  const [r, setR] = useState('R-410A');
  const [sp, setSp] = useState('118'), [st, setSt] = useState('52'), [lp, setLp] = useState('340'), [lt, setLt] = useState('95');
  const a = num(sp), b = num(st), c = num(lp), d = num(lt);
  const sh = a !== null && b !== null ? b - satTemp(r, a, 'dew') : null;
  const sc = c !== null && d !== null ? satTemp(r, c, 'bubble') - d : null;
  const read = sh === null || sc === null ? '' :
    sh > 20 && sc < 5 ? 'High superheat with low subcooling suggests an undercharge.' :
    sh > 20 && sc > 16 ? 'High superheat with high subcooling suggests a liquid line or metering restriction.' :
    sh < 5 && sc > 16 ? 'Low superheat with high subcooling suggests an overcharge.' :
    sh < 5 ? 'Low superheat: check indoor airflow and the metering device before touching the charge.' :
    'Compare both against the data plate and the manufacturer\'s charging chart.';
  return (
    <>
      <RefPick r={r} set={setR} />
      <div className="grid2"><Field label="Suction pressure" value={sp} set={setSp} unit="psig" /><Field label="Suction line temp" value={st} set={setSt} unit="°F" />
        <Field label="Liquid pressure" value={lp} set={setLp} unit="psig" /><Field label="Liquid line temp" value={lt} set={setLt} unit="°F" /></div>
      <div className="outs"><Out tone="cold" label="Superheat" value={sh === null ? '—' : `${sh.toFixed(1)}°F`} /><Out tone="hot" label="Subcooling" value={sc === null ? '—' : `${sc.toFixed(1)}°F`} /></div>
      {a !== null && c !== null && <p className="muted small">Saturation: {satTemp(r, a, 'dew').toFixed(1)}°F suction, {satTemp(r, c, 'bubble').toFixed(1)}°F liquid. {read}</p>}
    </>
  );
}

function TargetSh() {
  const [wb, setWb] = useState('63'), [db, setDb] = useState('90');
  const a = num(wb), b = num(db);
  const t = a !== null && b !== null ? (3 * a - 80 - b) / 2 : null;
  return (
    <>
      <div className="grid2"><Field label="Indoor wet bulb" value={wb} set={setWb} unit="°F" /><Field label="Outdoor dry bulb" value={db} set={setDb} unit="°F" /></div>
      <div className="outs"><Out tone="cold" label="Target total superheat" value={t === null ? '—' : t < 5 ? 'Below 5°F' : `${t.toFixed(0)}°F`} /></div>
      <p className="muted small">For fixed-orifice (piston) systems only. Rule of thumb: (3 × indoor wet bulb − 80 − outdoor dry bulb) ÷ 2. If the target is below 5°F, conditions are not suitable for charging by superheat. The manufacturer's chart always wins.</p>
    </>
  );
}

function AirTool() {
  const [cfm, setCfm] = useState('1200'), [dt, setDt] = useState('20');
  const a = num(cfm), b = num(dt);
  const btu = a !== null && b !== null ? 1.08 * a * b : null;
  return (
    <>
      <div className="grid2"><Field label="Airflow" value={cfm} set={setCfm} unit="CFM" /><Field label="Temperature change" value={dt} set={setDt} unit="°F" /></div>
      <div className="outs"><Out tone="hot" label="Sensible heat" value={btu === null ? '—' : `${Math.round(btu).toLocaleString()} BTU/h`} /><Out label="Tons (sensible)" value={btu === null ? '—' : (btu / 12000).toFixed(2)} /></div>
      <p className="muted small">BTU/h = 1.08 × CFM × ΔT, for air near sea level. This is sensible heat only. Moisture removal (latent) is extra.</p>
    </>
  );
}

function OhmTool() {
  const [v, setV] = useState('24'), [i, setI] = useState(''), [r, setR] = useState('12');
  const V = num(v), I = num(i), R = num(r);
  const n = [V, I, R].filter((x) => x !== null).length;
  let out = { V, I, R };
  if (n === 2) out = { V: V ?? I! * R!, I: I ?? V! / R!, R: R ?? V! / I! };
  const f = (x: number | null, u: string) => (x === null || !Number.isFinite(x) ? '—' : `${+x.toFixed(2)} ${u}`);
  return (
    <>
      <div className="grid3"><Field label="Volts" value={v} set={setV} unit="V" /><Field label="Amps" value={i} set={setI} unit="A" /><Field label="Ohms" value={r} set={setR} unit="Ω" /></div>
      <div className="outs"><Out label="Volts" value={f(out.V, 'V')} /><Out label="Amps" value={f(out.I, 'A')} /><Out label="Ohms" value={f(out.R, 'Ω')} /><Out tone="hot" label="Watts" value={n >= 2 && out.V !== null && out.I !== null ? f(out.V * out.I, 'W') : '—'} /></div>
      <p className="muted small">{n === 2 ? 'Solved from the two values you entered.' : n === 3 ? 'Clear one box to solve for it.' : 'Enter any two values.'}</p>
    </>
  );
}

const TOOLS = [
  { id: 'pt', icon: 'gauge', name: 'PT chart', text: 'Pressure and saturation temperature for 8 refrigerants', C: PtTool },
  { id: 'shsc', icon: 'thermo', name: 'Superheat and subcooling', text: 'From your gauge and clamp readings', C: ShScTool },
  { id: 'tsh', icon: 'snow', name: 'Target superheat', text: 'Fixed-orifice charging target', C: TargetSh },
  { id: 'air', icon: 'wind', name: 'Airflow and capacity', text: 'Sensible heat from CFM and ΔT', C: AirTool },
  { id: 'ohm', icon: 'bolt', name: "Ohm's law", text: 'Volts, amps, ohms and watts', C: OhmTool },
];

export function Tools() {
  const [open, setOpen] = useState<string | null>('pt');
  return (
    <div className="screen">
      <h1>Field tools</h1>
      <p className="muted">Quick calculators for the truck. They work offline.</p>
      {TOOLS.map((t) => (
        <div key={t.id} className={`card tool ${open === t.id ? 'open' : ''}`}>
          <button className="tool-head" onClick={() => setOpen(open === t.id ? null : t.id)}>
            <span className="tile-ico cold"><Icon name={t.icon} /></span><div><b>{t.name}</b><span>{t.text}</span></div><Icon name="right" style={{ transform: open === t.id ? 'rotate(90deg)' : '', transition: 'transform .2s' }} />
          </button>
          {open === t.id && <div className="tool-body"><t.C /></div>}
        </div>
      ))}
      <p className="muted small">Pressure-temperature data is calculated from reference equations of state and can differ slightly from a manufacturer's printed chart. For training and quick checks: always follow the equipment manufacturer's instructions.</p>
    </div>
  );
}
