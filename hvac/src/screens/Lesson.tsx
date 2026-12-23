import { useMemo, useState } from 'react';
import { isQuestion, lessonById, resourcesFor, tierOf, type QuestionCard } from '../lib/content';
import { addXp, completeLesson, recordAnswer } from '../lib/store';
import { fx } from '../lib/fx';
import { Question } from '../components/Question';
import { VisualView } from '../components/Visuals';
import { Icon, tagIcon } from '../components/Icons';
import { Confetti, Rich, Ring, go } from '../components/ui';

interface Step { index: number; retry: boolean }

export function LessonScreen({ id }: { id: string }) {
  const lesson = lessonById(id);
  const [phase, setPhase] = useState<'intro' | 'run' | 'done'>('intro');
  const [queue, setQueue] = useState<Step[]>([]);
  const [pos, setPos] = useState(0);
  const [missed, setMissed] = useState<number[]>([]);
  const [earned, setEarned] = useState(0);
  const total = useMemo(() => lesson?.cards.filter(isQuestion).length || 0, [lesson]);
  if (!lesson) return <div className="screen"><p>Lesson not found.</p><button className="btn" onClick={() => go('/learn')}>Back to lessons</button></div>;
  const tier = tierOf(lesson.tier);
  const accent = { '--a1': tier.color, '--a2': tier.color2 } as React.CSSProperties;

  if (phase === 'intro') {
    return (
      <div className="screen lesson-intro" style={accent}>
        <button className="icon-btn" onClick={() => go('/learn')} aria-label="Close"><Icon name="x" /></button>
        <div className="hero-badge"><Icon name={tagIcon(lesson.tags)} size={44} stroke={1.5} /></div>
        <div className="eyebrow">Tier {lesson.tier} · {tier.name}</div>
        <h1>{lesson.title}</h1>
        <div className="meta-row"><span><Icon name="clock" size={16} /> {lesson.minutes} min</span><span><Icon name="practice" size={16} /> {total} questions</span></div>
        <div className="card why"><div className="eyebrow">Why it matters on the job</div><p>{lesson.why}</p></div>
        <div className="card"><div className="eyebrow">After this lesson you can</div>
          <ul className="ticks">{lesson.objectives.map((o) => <li key={o}><Icon name="check" size={16} stroke={2.6} />{o.replace(/^After this lesson,? you can\s*/i, '').replace(/^./, (c) => c.toUpperCase())}</li>)}</ul>
        </div>
        <button className="btn block primary dock" onClick={() => { fx('tap'); setQueue(lesson.cards.map((_, index) => ({ index, retry: false }))); setPhase('run'); }}>Start lesson</button>
      </div>
    );
  }

  if (phase === 'done') {
    const score = total ? (total - missed.length) / total : 1;
    const links = resourcesFor(lesson.tags);
    return (
      <div className="screen lesson-done" style={accent}>
        <Confetti />
        <Ring value={score} size={150} stroke={12} colors={[tier.color, tier.color2]}><div className="ring-big">{Math.round(score * 100)}%</div><div className="ring-sm">first try</div></Ring>
        <h1>{score >= 0.8 ? 'Lesson complete' : 'Lesson complete. Review is queued'}</h1>
        <div className="stat-row">
          <div className="stat"><b>+{earned}</b><span>XP earned</span></div>
          <div className="stat"><b>{lesson.flashcards.length + missed.length}</b><span>cards to review</span></div>
        </div>
        <p className="muted center">Your review cards come back tomorrow, then at growing gaps. Recalling them just as they start to fade is what makes them stick.</p>
        {links.length > 0 && (
          <div className="card"><div className="eyebrow">Go deeper, free</div>
            {links.map((r) => (
              <a key={r.url} className="res" href={r.url} target="_blank" rel="noreferrer"><div><b>{r.title}</b><span>{r.source} · {r.kind}</span></div><Icon name="link" size={18} /></a>
            ))}
          </div>
        )}
        <button className="btn block primary dock" onClick={() => go('/')}>Continue</button>
      </div>
    );
  }

  const step = queue[pos];
  const card = lesson.cards[step.index];
  const next = (ok?: boolean) => {
    let q = queue, m = missed, xp = earned;
    if (ok !== undefined) {
      recordAnswer(ok);
      if (ok) { const n = step.retry ? 4 : 10; addXp(n); xp += n; }
      else {
        if (!step.retry) m = [...missed, step.index];
        if (!step.retry) q = [...queue, { index: step.index, retry: true }]; // mastery: a missed question comes back once more at the end
      }
    }
    if (pos + 1 >= q.length) {
      addXp(20); xp += 20;
      completeLesson(lesson.id, total ? (total - m.length) / total : 1, m);
      fx('win'); setPhase('done');
    } else setPos(pos + 1);
    setQueue(q); setMissed(m); setEarned(xp);
  };

  return (
    <div className="screen lesson-run" style={accent}>
      <div className="run-top">
        <button className="icon-btn" onClick={() => { if (confirm('Leave this lesson? Progress in it will be lost.')) go('/learn'); }} aria-label="Close"><Icon name="x" /></button>
        <div className="bar"><div style={{ width: `${(pos / queue.length) * 100}%` }} /></div>
        <span className="run-count">{pos + 1}/{queue.length}</span>
      </div>
      <div className="slide" key={pos}>
        {card.type === 'concept' ? (
          <>
            <div className="eyebrow">{lesson.title}</div>
            <h2 className="concept-title">{card.title}</h2>
            {card.visual && <VisualView kind={card.visual} />}
            <div className="prose"><Rich text={card.body} /></div>
            {card.tip && <div className="tip"><Icon name="spark" size={18} /><div><b>Field tip</b><span>{card.tip}</span></div></div>}
            <button className="btn block primary dock" onClick={() => { fx('tap'); next(); }}>Continue</button>
          </>
        ) : (
          <>
            <div className="eyebrow">{step.retry ? 'Try it again' : 'Check yourself'}</div>
            <Question card={card as QuestionCard} onDone={next} />
          </>
        )}
      </div>
    </div>
  );
}
