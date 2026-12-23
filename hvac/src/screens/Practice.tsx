import { useEffect, useMemo, useRef, useState } from 'react';
import { EPA, allPairs, shuffle, tierOf, type EpaQ } from '../lib/content';
import { SCENARIOS, type Scenario } from '../content/scenarios';
import { psig, hasGlide } from '../lib/pt';
import { addXp, dueItems, recordAnswer, update, useStore } from '../lib/store';
import { fx } from '../lib/fx';
import { Gauge } from '../components/Gauge';
import { Question } from '../components/Question';
import { Icon } from '../components/Icons';
import { Confetti, Ring, TopBar, go } from '../components/ui';

export function PracticeHub() {
  const s = useStore();
  const solved = Object.keys(s.faults).length, due = dueItems(s).length;
  const items = [
    { to: '/practice/fault', icon: 'search', tone: 'hot', title: 'Fault Finder', text: 'Take a service call. Choose your tests, read the system, name the fault.', meta: `${solved}/${SCENARIOS.length} solved` },
    { to: '/practice/gauges', icon: 'gauge', tone: 'cold', title: 'Gauge Reader', text: 'Read the manifold, work out superheat and subcooling, judge the charge.', meta: s.best.gauge ? `Best streak ${s.best.gauge}` : 'New' },
    { to: '/practice/match', icon: 'layers', tone: 'violet', title: 'Speed Match', text: 'Pair terms with meanings against the clock.', meta: s.best.match ? `Best ${s.best.match}s` : 'New' },
    { to: '/practice/exam', icon: 'award', tone: 'gold', title: 'EPA 608 practice', text: 'Core, Type I, II and III. Quick drills or a full 25-question section.', meta: `${Object.keys(s.best.exam).length}/4 sections passed` },
    { to: '/review', icon: 'repeat', tone: 'green', title: 'Spaced review', text: 'Cards from finished lessons, brought back just before you forget them.', meta: `${due} due` },
  ];
  return (
    <div className="screen">
      <h1>Practice</h1>
      <p className="muted">Knowing it is not the same as doing it. These build the judgment you use on a call.</p>
      {items.map((x) => (
        <button key={x.to} className="card action big" onClick={() => go(x.to)}>
          <span className={`tile-ico ${x.tone}`}><Icon name={x.icon} size={26} /></span>
          <div><b>{x.title}</b><span>{x.text}</span><em>{x.meta}</em></div><Icon name="right" />
        </button>
      ))}
    </div>
  );
}

const fill = (t: string) => t.replace(/\{(dew|bub) (\S+) (-?\d+)\}/g, (_, side, r, temp) => psig(r, Number(temp), side === 'dew' ? 'dew' : 'bubble').toFixed(0));

export function FaultList() {
  const s = useStore();
  return (
    <div className="screen"><TopBar title="Fault Finder" onBack={() => go('/practice')} />
      <p className="muted">Each call is a real pattern from the field. Run only the tests you need, then commit to a diagnosis.</p>
      {SCENARIOS.map((sc) => {
        const t = tierOf(sc.tier);
        return (
          <button key={sc.id} className="card action" onClick={() => go(`/practice/fault/${sc.id}`)}>
            <span className="tier-dot" style={{ background: `linear-gradient(135deg, ${t.color}, ${t.color2})` }}>{s.faults[sc.id] ? <Icon name="check" size={16} stroke={3} /> : sc.tier}</span>
            <div><b>{sc.title}</b><span>{sc.system}</span></div><Icon name="right" />
          </button>
        );
      })}
    </div>
  );
}

export function FaultCall({ id }: { id: string }) {
  const sc = SCENARIOS.find((x) => x.id === id) as Scenario | undefined;
  const [run, setRun] = useState<string[]>([]);
  const [pick, setPick] = useState<number | null>(null);
  const [result, setResult] = useState<null | boolean>(null);
  const [tries, setTries] = useState(0);
  const order = useMemo(() => shuffle((sc?.choices || []).map((_, i) => i)), [sc]);
  if (!sc) return <div className="screen"><TopBar title="Fault Finder" /><p>Call not found.</p></div>;
  const submit = () => {
    const ok = pick === sc.answer;
    recordAnswer(ok); setTries(tries + 1); setResult(ok);
    if (ok) { fx('win'); addXp(tries === 0 ? 40 : 15); update((s) => { s.faults[sc.id] = true; }); } else fx('bad');
  };
  return (
    <div className="screen fault"><TopBar title="Service call" onBack={() => go('/practice/fault')} />
      {result && <Confetti />}
      <div className="card ticket"><div className="eyebrow">{sc.system}</div><h2>{sc.title}</h2><p className="quote">{sc.complaint}</p></div>
      <div className="section-head"><h3>Run tests</h3><span className="muted">{run.length} of {sc.tests.length} used</span></div>
      <div className="tests">
        {sc.tests.map((t) => run.includes(t.id) ? (
          <div key={t.id} className="test done"><span className="test-ico"><Icon name={t.icon} size={18} /></span><div><b>{t.label}</b><p>{fill(t.result)}</p></div></div>
        ) : (
          <button key={t.id} className="test" disabled={result === true} onClick={() => { fx('tap'); setRun([...run, t.id]); }}><span className="test-ico"><Icon name={t.icon} size={18} /></span><b>{t.label}</b><Icon name="right" size={18} /></button>
        ))}
      </div>
      <div className="section-head"><h3>Your diagnosis</h3></div>
      {run.length < 2 ? <p className="muted">Run at least two tests before you commit.</p> : (
        <div className="choices">
          {order.map((i) => (
            <button key={i} disabled={result === true} className={`choice ${result === true && i === sc.answer ? 'right' : result === false && i === pick ? 'wrong' : pick === i ? 'sel' : ''}`}
              onClick={() => { fx('tap'); setPick(i); setResult(null); }}>{sc.choices[i]}</button>
          ))}
        </div>
      )}
      {result === null && run.length >= 2 && <button className="btn block primary" disabled={pick === null} onClick={submit}>Commit diagnosis</button>}
      {result === false && <div className="sheet no inline"><div className="sheet-head">Not this one</div><p>Look at the readings again. What does the pattern rule out? Run another test if you need it, then choose again.</p></div>}
      {result === true && (
        <div className="sheet ok inline"><div className="sheet-head"><span className="sheet-ico"><Icon name="check" size={18} stroke={3} /></span>Solved{tries === 1 ? ' on the first try' : ''}</div>
          <p>{sc.explain}</p><p><b>The fix: </b>{sc.fix}</p>
          <button className="btn block" onClick={() => go('/practice/fault')}>Next call</button></div>
      )}
    </div>
  );
}

interface Round { r: string; evap: number; cond: number; sh: number; sc: number; cause: number }
const CAUSES = ['Charge looks correct', 'Undercharged', 'Overcharged', 'Liquid line restriction'];
const rnd = (a: number, b: number) => Math.round(a + Math.random() * (b - a));
function makeRound(): Round {
  const r = ['R-410A', 'R-410A', 'R-454B', 'R-32', 'R-22'][rnd(0, 4)], cause = rnd(0, 3);
  const cond = rnd(100, 122);
  if (cause === 0) return { r, cause, evap: rnd(38, 47), cond, sh: rnd(8, 14), sc: rnd(8, 13) };
  if (cause === 1) return { r, cause, evap: rnd(20, 30), cond: cond - 10, sh: rnd(26, 40), sc: rnd(0, 3) };
  if (cause === 2) return { r, cause, evap: rnd(46, 54), cond: cond + 10, sh: rnd(4, 7), sc: rnd(22, 30) };
  return { r, cause, evap: rnd(18, 28), cond, sh: rnd(28, 40), sc: rnd(19, 26) };
}

export function GaugeGame() {
  const [round, setRound] = useState(makeRound);
  const [assist, setAssist] = useState(false);
  const [sh, setSh] = useState(''); const [sc, setSc] = useState('');
  const [pick, setPick] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [streak, setStreak] = useState(0);
  const lowP = psig(round.r, round.evap, 'dew'), highP = psig(round.r, round.cond, 'bubble');
  const okSh = Math.abs(parseFloat(sh) - round.sh) <= 2, okSc = Math.abs(parseFloat(sc) - round.sc) <= 2, okCause = pick === round.cause;
  const all = okSh && okSc && okCause;
  const check = () => {
    setChecked(true); recordAnswer(all);
    if (all) { fx('good'); addXp(assist ? 10 : 20); const n = streak + 1; setStreak(n); update((s) => { s.best.gauge = Math.max(s.best.gauge, n); }); } else { fx('bad'); setStreak(0); }
  };
  const next = () => { setRound(makeRound()); setSh(''); setSc(''); setPick(null); setChecked(false); };
  return (
    <div className="screen"><TopBar title="Gauge Reader" onBack={() => go('/practice')} right={<span className="pill"><Icon name="flame" size={14} /> {streak}</span>} />
      <div className="card manifold">
        <div className="eyebrow">{round.r} · TXV system · running 15 minutes</div>
        <div className="gauges">
          <Gauge side="low" value={lowP} max={round.r === 'R-22' ? 200 : 320} label="Suction" sub={assist ? `sat ${round.evap}°F` : undefined} />
          <Gauge side="high" value={highP} max={round.r === 'R-22' ? 400 : 640} label="Liquid" sub={assist ? `sat ${round.cond}°F` : undefined} />
        </div>
        <div className="clamps"><div><Icon name="thermo" size={16} />Suction line <b>{round.evap + round.sh}°F</b></div><div><Icon name="thermo" size={16} />Liquid line <b>{round.cond - round.sc}°F</b></div></div>
        {!assist && !checked && <button className="link" onClick={() => setAssist(true)}>Show saturation temperatures (half XP)</button>}
        {!assist && <p className="muted small">Find saturation in Tools → PT chart, or use the assist.{hasGlide(round.r) ? ' This blend has glide: use dew point for superheat and bubble point for subcooling.' : ''}</p>}
      </div>
      <div className="grid2">
        <label className="field"><span>Superheat °F</span><input className={`input ${checked ? (okSh ? 'right' : 'wrong') : ''}`} inputMode="decimal" value={sh} disabled={checked} onChange={(e) => setSh(e.target.value)} />{checked && !okSh && <em>{round.sh}°F</em>}</label>
        <label className="field"><span>Subcooling °F</span><input className={`input ${checked ? (okSc ? 'right' : 'wrong') : ''}`} inputMode="decimal" value={sc} disabled={checked} onChange={(e) => setSc(e.target.value)} />{checked && !okSc && <em>{round.sc}°F</em>}</label>
      </div>
      <div className="choices compact">
        {CAUSES.map((c, i) => <button key={c} disabled={checked} className={`choice ${checked ? (i === round.cause ? 'right' : i === pick ? 'wrong' : 'dim') : pick === i ? 'sel' : ''}`} onClick={() => { fx('tap'); setPick(i); }}>{c}</button>)}
      </div>
      {checked ? (
        <div className={`sheet inline ${all ? 'ok' : 'no'}`}><div className="sheet-head">{all ? 'Nailed it' : 'Check the working'}</div>
          <p>Superheat = suction line {round.evap + round.sh}°F − saturation {round.evap}°F = <b>{round.sh}°F</b>. Subcooling = saturation {round.cond}°F − liquid line {round.cond - round.sc}°F = <b>{round.sc}°F</b>.</p>
          <p>{['Both are in the normal range for a TXV system.', 'High superheat with low subcooling: starved on both sides.', 'Low superheat with high subcooling: liquid is stacked in the condenser.', 'High superheat WITH high subcooling: the refrigerant is there but cannot get through.'][round.cause]}</p>
          <button className="btn block" onClick={next}>Next reading</button></div>
      ) : <button className="btn block primary" disabled={!sh || !sc || pick === null} onClick={check}>Check</button>}
    </div>
  );
}

export function SpeedMatch() {
  const s = useStore();
  const [seed, setSeed] = useState(0);
  const deck = useMemo(() => {
    const done = Object.keys(s.lessons);
    let pool = allPairs(done.length ? done : undefined);
    if (pool.length < 6) pool = allPairs();
    const pairs = shuffle(pool).slice(0, 6);
    return shuffle(pairs.flatMap((p, i) => [{ k: i, text: p[0] }, { k: i, text: p[1] }]));
  }, [seed]); // eslint-disable-line
  const [open, setOpen] = useState<number | null>(null);
  const [gone, setGone] = useState<number[]>([]);
  const [bad, setBad] = useState<number[]>([]);
  const [time, setTime] = useState(0);
  const start = useRef(Date.now());
  const won = gone.length === 6;
  useEffect(() => { if (won) return; const t = setInterval(() => setTime((Date.now() - start.current) / 1000), 100); return () => clearInterval(t); }, [won, seed]);
  const tap = (i: number) => {
    if (open === null) { fx('tap'); setOpen(i); return; }
    if (open === i) { setOpen(null); return; }
    if (deck[open].k === deck[i].k) {
      const g = [...gone, deck[i].k]; setGone(g); setOpen(null); fx('good');
      if (g.length === 6) { const secs = Math.round((Date.now() - start.current) / 100) / 10; setTime(secs); fx('win'); addXp(15); update((st) => { st.best.match = st.best.match ? Math.min(st.best.match, secs) : secs; }); }
    } else { fx('bad'); start.current -= 3000; setBad([open, i]); setOpen(null); setTimeout(() => setBad([]), 450); }
  };
  const again = () => { setGone([]); setOpen(null); setTime(0); start.current = Date.now(); setSeed(seed + 1); };
  return (
    <div className="screen"><TopBar title="Speed Match" onBack={() => go('/practice')} right={<span className="pill"><Icon name="clock" size={14} /> {time.toFixed(1)}s</span>} />
      {won ? (
        <div className="lesson-done"><Confetti /><h1>{time.toFixed(1)} seconds</h1><p className="muted center">Best: {s.best.match}s. Wrong pairs cost 3 seconds.</p><button className="btn primary" onClick={again}>Play again</button></div>
      ) : (
        <>
          <p className="muted">Tap a term, then its meaning. A wrong pair costs 3 seconds.</p>
          <div className="match-grid">
            {deck.map((d, i) => <button key={i} disabled={gone.includes(d.k)} className={`tile ${gone.includes(d.k) ? 'gone' : open === i ? 'sel' : bad.includes(i) ? 'wrong shake' : ''}`} onClick={() => tap(i)}>{d.text}</button>)}
          </div>
        </>
      )}
    </div>
  );
}

const SECTIONS = [
  { id: 'core', name: 'Core', text: 'Ozone, regulations, the three Rs, safety' },
  { id: 'type1', name: 'Type I', text: 'Small appliances, 5 lb or less' },
  { id: 'type2', name: 'Type II', text: 'High-pressure appliances' },
  { id: 'type3', name: 'Type III', text: 'Low-pressure chillers' },
] as const;

export function Exam() {
  const s = useStore();
  const [run, setRun] = useState<null | { section: string; qs: EpaQ[]; full: boolean }>(null);
  const [pos, setPos] = useState(0);
  const [wrong, setWrong] = useState<EpaQ[]>([]);
  if (!run) {
    return (
      <div className="screen"><TopBar title="EPA 608 practice" onBack={() => go('/practice')} />
        <p className="muted">Original practice questions on the topics the exam covers. Each real section is 25 questions and you need 18 right (70%) to pass. Universal certification means passing all four.</p>
        {SECTIONS.map((sec) => {
          const start = (full: boolean) => { fx('tap'); setPos(0); setWrong([]); setRun({ section: sec.id, full, qs: shuffle(EPA.filter((q) => q.section === sec.id)).slice(0, full ? 25 : 10) }); };
          return (
            <div key={sec.id} className="card exam-card">
              <div className="row"><div className="grow"><b>{sec.name}</b><span className="muted">{sec.text}</span></div>{s.best.exam[sec.id] !== undefined && <span className={`pill ${s.best.exam[sec.id] >= 18 ? 'ok' : ''}`}>Best {s.best.exam[sec.id]}/25</span>}</div>
              <div className="row gap"><button className="btn ghost grow" onClick={() => start(false)}>Drill 10</button><button className="btn primary grow" onClick={() => start(true)}>Full section</button></div>
            </div>
          );
        })}
        <p className="muted small">Practice only. The certification exam itself is given by EPA-approved organizations.</p>
      </div>
    );
  }
  const n = run.qs.length;
  if (pos >= n) {
    const score = n - wrong.length, pass = score / n >= 0.7;
    return (
      <div className="screen lesson-done">{pass && <Confetti />}
        <Ring value={score / n} size={150} stroke={12} colors={pass ? ['#3ddc97', '#38d6ff'] : ['#ffb347', '#ff4d6d']}><div className="ring-big">{score}/{n}</div><div className="ring-sm">{pass ? 'pass' : 'not yet'}</div></Ring>
        <h1>{pass ? 'Passing score' : 'Keep drilling'}</h1>
        {wrong.length > 0 && <div className="card left"><div className="eyebrow">Review what you missed</div>
          {wrong.map((q, i) => <div key={i} className="missed"><b>{q.prompt}</b><span className="ans">{q.choices[q.answer]}</span><span>{q.explain}</span></div>)}</div>}
        <button className="btn block primary dock" onClick={() => setRun(null)}>Done</button>
      </div>
    );
  }
  const q = run.qs[pos];
  const done = (ok: boolean) => {
    recordAnswer(ok); if (ok) addXp(5);
    const w = ok ? wrong : [...wrong, q];
    setWrong(w);
    if (pos + 1 >= n) {
      const score = n - w.length;
      if (run.full) update((st) => { st.best.exam[run.section] = Math.max(st.best.exam[run.section] ?? 0, score); });
      if (score / n >= 0.7) { fx('win'); addXp(run.full ? 50 : 10); }
    }
    setPos(pos + 1);
  };
  return (
    <div className="screen lesson-run">
      <div className="run-top"><button className="icon-btn" onClick={() => { if (confirm('End this session?')) setRun(null); }} aria-label="Close">✕</button>
        <div className="bar"><div style={{ width: `${(pos / n) * 100}%` }} /></div><span className="run-count">{pos + 1}/{n}</span></div>
      <div className="slide" key={pos}><div className="eyebrow">{run.full ? 'Exam conditions · answers at the end' : 'Drill'}</div>
        <Question card={{ ...q, type: 'mcq' }} silent={run.full} onDone={done} /></div>
    </div>
  );
}
