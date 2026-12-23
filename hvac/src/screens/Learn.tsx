import { LESSONS, TIERS } from '../lib/content';
import { mastery, nextLesson, useStore } from '../lib/store';
import { Icon, tagIcon } from '../components/Icons';
import { Ring, go } from '../components/ui';

export function Learn() {
  const s = useStore();
  const next = nextLesson(s);
  return (
    <div className="screen">
      <h1>Learning path</h1>
      <p className="muted">Six tiers, beginner to expert. Everything is open, so start where the work is.</p>
      {TIERS.map((t) => {
        const ls = LESSONS.filter((l) => l.tier === t.n);
        return (
          <section key={t.n} className="tier" style={{ '--a1': t.color, '--a2': t.color2 } as React.CSSProperties}>
            <div className="tier-head"><span className="tier-num">{t.n}</span><div><h2>{t.name}</h2><span className="muted">{t.blurb}</span></div></div>
            <div className="tier-list">
              {ls.map((l) => {
                const m = mastery(s, l.id), done = !!s.lessons[l.id];
                return (
                  <button key={l.id} className={`lesson-row ${next?.id === l.id ? 'next' : ''}`} onClick={() => go(`/lesson/${l.id}`)}>
                    <Ring value={m} size={46} stroke={4} colors={[t.color, t.color2]}>{done ? <Icon name="check" size={18} stroke={2.6} /> : <Icon name={tagIcon(l.tags)} size={18} />}</Ring>
                    <div className="grow"><b>{l.title}</b><span>{l.summary}</span></div>
                    <span className="mins">{next?.id === l.id ? <em>Next</em> : `${l.minutes} min`}</span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
