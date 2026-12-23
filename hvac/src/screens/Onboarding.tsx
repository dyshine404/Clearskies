import { useState } from 'react';
import { TIERS } from '../lib/content';
import { update } from '../lib/store';
import { fx } from '../lib/fx';
import { CycleDiagram } from '../components/Visuals';

const LEVELS = [
  { tier: 1, title: 'Brand new', text: 'I have never worked on equipment.' },
  { tier: 2, title: 'Helper or student', text: 'I know the basic cycle and want the next step.' },
  { tier: 3, title: 'Working tech', text: 'I run calls and want sharper diagnostics.' },
  { tier: 5, title: 'Experienced', text: 'I want commercial refrigeration and expert topics.' },
];
const GOALS = [{ xp: 30, label: 'Light', text: 'About 5 minutes a day' }, { xp: 50, label: 'Steady', text: 'About 10 minutes a day' }, { xp: 100, label: 'Serious', text: 'About 20 minutes a day' }];

export function Onboarding() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [tier, setTier] = useState(1);
  const [goal, setGoal] = useState(50);
  const next = () => {
    fx('tap');
    if (step < 2) setStep(step + 1);
    else update((s) => { s.onboarded = true; s.name = name.trim(); s.startTier = tier; s.goal = goal; });
  };
  return (
    <div className="screen onboard">
      <div className="dots">{[0, 1, 2].map((i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
      {step === 0 && (
        <div className="slide">
          <div className="brand"><img src="./icon.svg" alt="" /><span>Superheat</span></div>
          <h1>Learn HVAC and refrigeration, from first day to master tech.</h1>
          <CycleDiagram interactive={false} />
          <p className="muted">Short lessons, real service calls and practice that adapts to what you forget.</p>
          <input className="input" placeholder="First name (optional)" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} />
        </div>
      )}
      {step === 1 && (
        <div className="slide">
          <h1>Where are you starting from?</h1>
          <p className="muted">This only sets where we point you first. Every lesson stays open.</p>
          {LEVELS.map((l) => (
            <button key={l.tier} className={`pick ${tier === l.tier ? 'sel' : ''}`} onClick={() => { fx('tap'); setTier(l.tier); }}>
              <b>{l.title}</b><span>{l.text}</span><em style={{ color: TIERS[l.tier - 1].color }}>Starts at Tier {l.tier} · {TIERS[l.tier - 1].name}</em>
            </button>
          ))}
        </div>
      )}
      {step === 2 && (
        <div className="slide">
          <h1>Pick a daily goal.</h1>
          <p className="muted">Short daily sessions beat one long weekend session. You can change this any time.</p>
          {GOALS.map((g) => (
            <button key={g.xp} className={`pick ${goal === g.xp ? 'sel' : ''}`} onClick={() => { fx('tap'); setGoal(g.xp); }}>
              <b>{g.label}</b><span>{g.text}</span><em>{g.xp} XP</em>
            </button>
          ))}
        </div>
      )}
      <button className="btn block primary dock" onClick={next}>{step < 2 ? 'Continue' : 'Start learning'}</button>
    </div>
  );
}
