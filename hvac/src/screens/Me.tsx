import { useState } from 'react';
import { LESSONS, RESOURCES, SCIENCE, TIERS } from '../lib/content';
import { TRACKS, stopVoice, syncMusic } from '../lib/audio';
import { LEVELS, levelOf, liveStreak, mastery, resetAll, today, update, useStore } from '../lib/store';
import { Icon } from '../components/Icons';
import { Ring } from '../components/ui';

export function Me() {
  const s = useStore();
  const [tab, setTab] = useState<'stats' | 'library' | 'method'>('stats');
  const [tag, setTag] = useState('all');
  const [armed, setArmed] = useState(false);
  const lvl = levelOf(s.xp), d0 = today();
  const week = Array.from({ length: 7 }, (_, i) => ({ day: d0 - 6 + i, xp: s.days[d0 - 6 + i] || 0 }));
  const max = Math.max(s.goal, ...week.map((w) => w.xp));
  const tags = ['all', ...Array.from(new Set(RESOURCES.flatMap((r) => r.tags))).sort()];
  const acc = s.answered ? Math.round((s.correct / s.answered) * 100) : 0;
  return (
    <div className="screen">
      <div className="me-head">
        <Ring value={lvl.progress} size={84} stroke={8} colors={['#38d6ff', '#7a5cff']}><div className="ring-big">{lvl.index + 1}</div></Ring>
        <div><h1>{s.name || 'Your progress'}</h1><span className="muted">{lvl.title} · {s.xp.toLocaleString()} XP</span></div>
      </div>
      <div className="seg">{(['stats', 'library', 'method'] as const).map((t) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{{ stats: 'Progress', library: 'Free library', method: 'How it works' }[t]}</button>)}</div>

      {tab === 'stats' && (
        <>
          <div className="stat-row three">
            <div className="stat"><b>{liveStreak(s)}</b><span>day streak</span></div>
            <div className="stat"><b>{Object.keys(s.lessons).length}/{LESSONS.length}</b><span>lessons</span></div>
            <div className="stat"><b>{acc}%</b><span>accuracy</span></div>
          </div>
          <div className="card"><div className="eyebrow">Last 7 days</div>
            <div className="week">{week.map((w) => (
              <div key={w.day} className="week-col"><div className="week-bar"><i className={w.xp >= s.goal ? 'hit' : ''} style={{ height: `${(w.xp / max) * 100}%` }} /></div>
                <span>{'SMTWTFS'[new Date(w.day * 86400000).getUTCDay()]}</span></div>
            ))}</div>
          </div>
          <div className="card"><div className="eyebrow">Mastery by tier</div>
            {TIERS.map((t) => {
              const ls = LESSONS.filter((l) => l.tier === t.n), m = ls.reduce((a, l) => a + mastery(s, l.id), 0) / ls.length;
              return <div key={t.n} className="path-row"><span className="tier-dot" style={{ background: `linear-gradient(135deg, ${t.color}, ${t.color2})` }}>{t.deep ? <Icon name="search" size={15} stroke={2.6} /> : t.n}</span>
                <div className="grow"><b>{t.name}</b><div className="bar thin"><div style={{ width: `${m * 100}%`, background: `linear-gradient(90deg, ${t.color}, ${t.color2})` }} /></div></div><span className="muted">{Math.round(m * 100)}%</span></div>;
            })}
            <p className="muted small">Mastery blends your first-try quiz score with how well you still recall the lesson's cards over time.</p>
          </div>
          <div className="card"><div className="eyebrow">Ranks</div>
            <div className="ranks">{LEVELS.map((l, i) => <div key={l.title} className={i <= lvl.index ? 'on' : ''}><Icon name={i <= lvl.index ? 'check' : 'lock'} size={14} stroke={2.4} /><b>{l.title}</b><span>{l.xp.toLocaleString()} XP</span></div>)}</div>
          </div>
          <div className="card"><div className="eyebrow">Settings</div>
            <div className="row between set"><span>Daily goal</span><div className="seg small">{[30, 50, 100].map((g) => <button key={g} className={s.goal === g ? 'on' : ''} onClick={() => update((x) => { x.goal = g; })}>{g} XP</button>)}</div></div>
            <div className="row between set"><span>Narration</span><div className="seg small"><button className={s.voice ? 'on' : ''} onClick={() => update((x) => { x.voice = true; })}>On</button><button className={!s.voice ? 'on' : ''} onClick={() => { update((x) => { x.voice = false; }); stopVoice(); }}>Off</button></div></div>
            <div className="row between set"><span>Music</span><div className="seg small"><button className={s.music ? 'on' : ''} onClick={() => { update((x) => { x.music = true; }); syncMusic(); }}>On</button><button className={!s.music ? 'on' : ''} onClick={() => { update((x) => { x.music = false; }); syncMusic(); }}>Off</button></div></div>
            <div className="row between set"><span>Sound effects</span><div className="seg small"><button className={s.sound ? 'on' : ''} onClick={() => update((x) => { x.sound = true; })}>On</button><button className={!s.sound ? 'on' : ''} onClick={() => update((x) => { x.sound = false; })}>Off</button></div></div>
            {armed
              ? <div className="row gap"><button className="btn small ghost" onClick={() => setArmed(false)}>Keep my progress</button><button className="btn small danger" onClick={resetAll}>Erase everything</button></div>
              : <button className="link danger" onClick={() => setArmed(true)}>Reset all progress</button>}
          </div>
          <div className="card"><div className="eyebrow">Audio credits</div>
            <p className="muted small">Music: {TRACKS.map((t) => `"${t.title}"`).join(', ')} by Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0, creativecommons.org/licenses/by/4.0</p>
            <p className="muted small">Narration: computer-generated with the open-source Kokoro text-to-speech model (Apache 2.0 licence).</p>
          </div>
        </>
      )}

      {tab === 'library' && (
        <>
          <p className="muted">{RESOURCES.length} free resources from across the trade, matched to the lessons. Links open the original site.</p>
          <div className="seg scroll">{tags.map((t) => <button key={t} className={tag === t ? 'on' : ''} onClick={() => setTag(t)}>{t.replace(/-/g, ' ')}</button>)}</div>
          {RESOURCES.filter((r) => tag === 'all' || r.tags.includes(tag)).map((r) => (
            <a key={r.url} className="card res-card" href={r.url} target="_blank" rel="noreferrer">
              <div className="row between"><span className="eyebrow">{r.source} · {r.kind}</span><Icon name="link" size={16} /></div><b>{r.title}</b><span>{r.note}</span>
            </a>
          ))}
        </>
      )}

      {tab === 'method' && (
        <>
          <p className="muted">Superheat is built on what research says works for adult learners. Here is each idea and where you meet it in the app.</p>
          {SCIENCE.map((x) => (
            <div key={x.principle} className="card sci"><b>{x.principle}</b><p>{x.summary}</p>
              {x.url ? <a href={x.url} target="_blank" rel="noreferrer">{x.evidence}</a> : <span className="muted small">{x.evidence}</span>}</div>
          ))}
          <p className="muted small">Superheat is a study aid. It does not replace hands-on training, manufacturer instructions, local codes or EPA certification. Lock out power and wear protection before you touch equipment.</p>
        </>
      )}
    </div>
  );
}
