import { useMemo, useState } from 'react';
import { shuffle, type QuestionCard } from '../lib/content';
import { fx } from '../lib/fx';
import { Icon } from './Icons';

/** Renders any question type, gives immediate explanatory feedback, then reports the result on Continue.
 *  With `silent`, no feedback is shown (exam conditions) and the result is reported at once. */
export function Question({ card, onDone, silent = false }: { card: QuestionCard; onDone: (correct: boolean) => void; silent?: boolean }) {
  const [result, setResult] = useState<null | boolean>(null);
  const finish = (ok: boolean) => {
    if (silent) { fx('tap'); onDone(ok); return; }
    fx(ok ? 'good' : 'bad');
    setResult(ok);
  };
  const locked = result !== null;
  return (
    <div className="q">
      <h2 className="q-prompt">{card.prompt}</h2>
      {card.type === 'mcq' && <McqBody card={card} locked={locked} onAnswer={finish} />}
      {card.type === 'tf' && <TfBody answer={card.answer} locked={locked} onAnswer={finish} />}
      {card.type === 'numeric' && <NumBody card={card} locked={locked} onAnswer={finish} />}
      {card.type === 'order' && <OrderBody items={card.items} locked={locked} onAnswer={finish} />}
      {card.type === 'match' && <MatchBody pairs={card.pairs} locked={locked} onAnswer={finish} />}
      {locked && (
        <div className={`sheet ${result ? 'ok' : 'no'}`} role="status">
          <div className="sheet-head"><span className="sheet-ico"><Icon name={result ? 'check' : 'x'} size={18} stroke={3} /></span>{result ? 'Correct' : 'Not quite'}</div>
          {!result && card.type === 'numeric' && <p><b>Answer: {card.answer} {card.unit}</b></p>}
          <p>{card.explain}</p>
          <button className="btn block" onClick={() => onDone(result!)}>Continue</button>
        </div>
      )}
    </div>
  );
}

function McqBody({ card, locked, onAnswer }: { card: Extract<QuestionCard, { type: 'mcq' }>; locked: boolean; onAnswer: (ok: boolean) => void }) {
  const order = useMemo(() => shuffle(card.choices.map((_, i) => i)), [card]);
  const [pick, setPick] = useState<number | null>(null);
  return (
    <>
      <div className="choices">
        {order.map((i, n) => {
          const cls = locked ? (i === card.answer ? 'right' : i === pick ? 'wrong' : 'dim') : i === pick ? 'sel' : '';
          return (
            <button key={i} className={`choice ${cls}`} disabled={locked} onClick={() => { fx('tap'); setPick(i); }}>
              <span className="choice-key">{'ABCD'[n]}</span><span>{card.choices[i]}</span>
            </button>
          );
        })}
      </div>
      {!locked && <button className="btn block primary dock" disabled={pick === null} onClick={() => onAnswer(pick === card.answer)}>Check</button>}
    </>
  );
}

function TfBody({ answer, locked, onAnswer }: { answer: boolean; locked: boolean; onAnswer: (ok: boolean) => void }) {
  const [pick, setPick] = useState<boolean | null>(null);
  return (
    <div className="tf">
      {[true, false].map((v) => {
        const cls = locked ? (v === answer ? 'right' : v === pick ? 'wrong' : 'dim') : '';
        return (
          <button key={String(v)} className={`choice tf-btn ${cls}`} disabled={locked} onClick={() => { setPick(v); onAnswer(v === answer); }}>
            <Icon name={v ? 'check' : 'x'} size={26} stroke={2.6} />{v ? 'True' : 'False'}
          </button>
        );
      })}
    </div>
  );
}

function NumBody({ card, locked, onAnswer }: { card: Extract<QuestionCard, { type: 'numeric' }>; locked: boolean; onAnswer: (ok: boolean) => void }) {
  const [v, setV] = useState('');
  const n = parseFloat(v.replace(',', '.'));
  const press = (k: string) => {
    fx('tap');
    setV((s) => (k === '⌫' ? s.slice(0, -1) : k === '±' ? (s.startsWith('-') ? s.slice(1) : '-' + s) : k === '.' && s.includes('.') ? s : (s + k).slice(0, 9)));
  };
  return (
    <>
      <div className={`num-display ${locked ? (Math.abs(n - card.answer) <= card.tolerance + 1e-9 ? 'right' : 'wrong') : ''}`}>
        <span className="num-val">{v || <i>0</i>}</span><span className="num-unit">{card.unit}</span>
      </div>
      {!locked && (
        <>
          <div className="keypad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '±', '0', '.'].map((k) => <button key={k} onClick={() => press(k)}>{k}</button>)}
          </div>
          <div className="row gap dock">
            <button className="btn ghost" onClick={() => press('⌫')} aria-label="Delete">⌫</button>
            <button className="btn primary grow" disabled={Number.isNaN(n)} onClick={() => onAnswer(Math.abs(n - card.answer) <= card.tolerance + 1e-9)}>Check</button>
          </div>
        </>
      )}
    </>
  );
}

function OrderBody({ items, locked, onAnswer }: { items: string[]; locked: boolean; onAnswer: (ok: boolean) => void }) {
  const pool = useMemo(() => shuffle(items.map((_, i) => i)), [items]);
  const [seq, setSeq] = useState<number[]>([]);
  const toggle = (i: number) => { fx('tap'); setSeq((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i])); };
  return (
    <>
      <div className="order-slots">
        {items.map((_, n) => {
          const i = seq[n];
          const cls = locked ? (i === n ? 'right' : 'wrong') : '';
          return (
            <button key={n} className={`slot ${i === undefined ? 'empty' : ''} ${cls}`} disabled={locked || i === undefined} onClick={() => toggle(i)}>
              <span className="choice-key">{n + 1}</span><span>{i === undefined ? '' : items[i]}{locked && i !== n ? <em> → {items[n]}</em> : null}</span>
            </button>
          );
        })}
      </div>
      {!locked && (
        <>
          <div className="order-pool">
            {pool.filter((i) => !seq.includes(i)).map((i) => <button key={i} className="chip-btn" onClick={() => toggle(i)}>{items[i]}</button>)}
          </div>
          <button className="btn block primary dock" disabled={seq.length < items.length} onClick={() => onAnswer(seq.every((i, n) => i === n))}>Check</button>
        </>
      )}
    </>
  );
}

function MatchBody({ pairs, locked, onAnswer }: { pairs: [string, string][]; locked: boolean; onAnswer: (ok: boolean) => void }) {
  const right = useMemo(() => shuffle(pairs.map((_, i) => i)), [pairs]);
  const [left, setLeft] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [bad, setBad] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const tapRight = (i: number) => {
    if (left === null || done.includes(i)) return;
    if (i === left) {
      const d = [...done, i];
      fx('tap'); setDone(d); setLeft(null);
      if (d.length === pairs.length) onAnswer(misses === 0);
    } else { fx('bad'); setMisses((m) => m + 1); setBad(i); setTimeout(() => setBad(null), 450); }
  };
  return (
    <div className="match">
      <div className="match-col">
        {pairs.map((p, i) => <button key={i} disabled={locked || done.includes(i)} className={`tile ${done.includes(i) ? 'right' : left === i ? 'sel' : ''}`} onClick={() => { fx('tap'); setLeft(i); }}>{p[0]}</button>)}
      </div>
      <div className="match-col">
        {right.map((i) => <button key={i} disabled={locked || done.includes(i)} className={`tile ${done.includes(i) ? 'right' : bad === i ? 'wrong shake' : ''}`} onClick={() => tapRight(i)}>{pairs[i][1]}</button>)}
      </div>
    </div>
  );
}
