import { LESSONS, TIERS, tierLabel, tierOf } from '../lib/content';
import { dueItems, levelOf, liveStreak, nextLesson, useStore, xpToday } from '../lib/store';
import { Icon, tagIcon } from '../components/Icons';
import { Ring, go } from '../components/ui';

export function Home() {
  const s = useStore();
  const lvl = levelOf(s.xp), due = dueItems(s).length, next = nextLesson(s), today = xpToday(s);
  const done = Object.keys(s.lessons).length;
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const t = next && tierOf(next.tier);
  return (
    <div className="screen">
      <header className="home-head">
        <div><div className="muted">{hello}{s.name ? `, ${s.name}` : ''}</div><h1>{lvl.title}</h1></div>
        <div className="streak" title="Day streak"><Icon name="flame" size={20} /><b>{liveStreak(s)}</b></div>
      </header>

      <div className="card goal">
        <Ring value={today / s.goal} size={92} stroke={10} colors={['#ffb347', '#ff4d6d']}><div className="ring-big">{today}</div><div className="ring-sm">/ {s.goal} XP</div></Ring>
        <div className="goal-text">
          <div className="eyebrow">Today</div>
          <b>{today >= s.goal ? 'Daily goal reached' : `${s.goal - today} XP to your daily goal`}</b>
          <div className="bar thin"><div style={{ width: `${lvl.progress * 100}%` }} /></div>
          <span className="muted">{lvl.next ? `${lvl.next.xp - s.xp} XP to ${lvl.next.title}` : 'Top rank reached'}</span>
        </div>
      </div>

      {due > 0 && (
        <button className="card action review" onClick={() => go('/review')}>
          <span className="action-ico"><Icon name="repeat" /></span>
          <div><b>{due} card{due === 1 ? '' : 's'} due for review</b><span>Recall them now, before they fade.</span></div>
          <Icon name="right" />
        </button>
      )}

      {next && t ? (
        <button className="card next" style={{ '--a1': t.color, '--a2': t.color2 } as React.CSSProperties} onClick={() => go(`/lesson/${next.id}`)}>
          <div className="next-art"><Icon name={tagIcon(next.tags)} size={96} stroke={1} /></div>
          <div className="eyebrow">{done ? 'Up next' : 'Start here'} · {tierLabel(next.tier)}</div>
          <h2>{next.title}</h2>
          <p>{next.summary}</p>
          <span className="btn primary small">{done ? 'Continue' : 'Begin'} · {next.minutes} min</span>
        </button>
      ) : (
        <div className="card"><h2>Every lesson complete</h2><p className="muted">Keep your reviews up and sharpen diagnostics in Practice.</p></div>
      )}

      <div className="section-head"><h3>Practice</h3><button className="link" onClick={() => go('/practice')}>See all</button></div>
      <div className="grid2">
        <button className="card tile-card" onClick={() => go('/practice/fault')}><span className="tile-ico hot"><Icon name="search" /></span><b>Fault Finder</b><span>Diagnose a service call</span></button>
        <button className="card tile-card" onClick={() => go('/practice/gauges')}><span className="tile-ico cold"><Icon name="gauge" /></span><b>Gauge Reader</b><span>Superheat and subcooling</span></button>
      </div>

      <div className="section-head"><h3>Your path</h3><button className="link" onClick={() => go('/learn')}>Open</button></div>
      <div className="card path-mini">
        {TIERS.map((tr) => {
          const ls = LESSONS.filter((l) => l.tier === tr.n), d = ls.filter((l) => s.lessons[l.id]).length;
          return (
            <div key={tr.n} className="path-row">
              <span className="tier-dot" style={{ background: `linear-gradient(135deg, ${tr.color}, ${tr.color2})` }}>{tr.deep ? <Icon name="search" size={15} stroke={2.6} /> : tr.n}</span>
              <div className="grow"><b>{tr.name}</b><div className="bar thin"><div style={{ width: `${(d / ls.length) * 100}%`, background: `linear-gradient(90deg, ${tr.color}, ${tr.color2})` }} /></div></div>
              <span className="muted">{d}/{ls.length}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
