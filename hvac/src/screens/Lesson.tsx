import { useEffect, useMemo, useState } from 'react';
import { isQuestion, lessonById, resourcesFor, tierLabel, tierOf, type QuestionCard } from '../lib/content';
import { addXp, completeLesson, recordAnswer, update, useStore } from '../lib/store';
import { stopVoice, syncMusic, toggleVoice, useVoice } from '../lib/audio';
import { fx } from '../lib/fx';
import { Question } from '../components/Question';
import { VisualView } from '../components/Visuals';
import { Icon, tagIcon } from '../components/Icons';
import { CloseButton, Confetti, Rich, Ring, go } from '../components/ui';

interface Step { index: number; retry: boolean }

/** Play / pause pill for one narration clip, with a progress fill. */
function Listen({ lesson, clip }: { lesson: string; clip: string }) {
  const v = useVoice(lesson, clip);
  if (!v.available) return null;
  return (
    <button className={`listen ${v.playing ? 'on' : ''}`} onClick={() => toggleVoice(lesson, clip, v.progress >= 1)} aria-label={v.playing ? 'Pause narration' : 'Play narration'}>
      <i style={{ width: `${v.progress * 100}%` }} />
      <Icon name={v.playing ? 'pause' : 'play'} size={15} stroke={2.4} /><span>{v.playing ? 'Pause' : v.progress >= 1 ? 'Listen again' : v.progress > 0 ? 'Resume' : 'Listen'}</span>
    </button>
  );
}
/** Narration and music switches that sit in the lesson's top bar. */
function AudioToggles() {
  const s = useStore();
  return (
    <>
      <button className={`icon-btn mini ${s.voice ? 'lit' : ''}`} onClick={() => { update((x) => { x.voice = !x.voice; }); if (s.voice) stopVoice(); }} aria-label={s.voice ? 'Turn narration off' : 'Turn narration on'}><Icon name={s.voice ? 'sound' : 'mute'} size={18} /></button>
      <button className={`icon-btn mini ${s.music ? 'lit' : ''}`} onClick={() => { update((x) => { x.music = !x.music; }); syncMusic(); }} aria-label={s.music ? 'Turn music off' : 'Turn music on'}><Icon name="music" size={18} /></button>
    </>
  );
}

export function LessonScreen({ id }: { id: string }) {
  const lesson = lessonById(id);
  const [phase, setPhase] = useState<'intro' | 'run' | 'done'>('intro');
  const [queue, setQueue] = useState<Step[]>([]);
  const [pos, setPos] = useState(0);
  const [missed, setMissed] = useState<number[]>([]);
  const [earned, setEarned] = useState(0);
  const total = useMemo(() => lesson?.cards.filter(isQuestion).length || 0, [lesson]);
  const voiceOn = useStore().voice;
  const current = phase === 'run' && lesson ? lesson.cards[queue[pos]?.index] : undefined;
  const clip = current?.type === 'concept' ? String(queue[pos].index) : '';
  // read each teaching card aloud as it appears; stop when the learner moves on
  useEffect(() => { if (clip && voiceOn) toggleVoice(id, clip, true); return stopVoice; }, [id, clip, pos, voiceOn]);
  if (!lesson) return <div className="screen"><p>Lesson not found.</p><button className="btn" onClick={() => go('/learn')}>Back to lessons</button></div>;
  const tier = tierOf(lesson.tier);
  const accent = { '--a1': tier.color, '--a2': tier.color2 } as React.CSSProperties;

  if (phase === 'intro') {
    return (
      <div className="screen lesson-intro" style={accent}>
        <div className="run-top"><button className="icon-btn" onClick={() => go('/learn')} aria-label="Close"><Icon name="x" /></button><span className="grow" /><AudioToggles /></div>
        <div className="hero-badge"><Icon name={tagIcon(lesson.tags)} size={44} stroke={1.5} /></div>
        <div className="eyebrow">{tierLabel(lesson.tier)}</div>
        <h1>{lesson.title}</h1>
        <div className="meta-row"><span><Icon name="clock" size={16} /> {lesson.minutes} min</span><span><Icon name="practice" size={16} /> {total} questions</span></div>
        <div className="card why"><div className="row between"><div className="eyebrow">Why it matters on the job</div><Listen lesson={lesson.id} clip="why" /></div><p>{lesson.why}</p></div>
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
        <CloseButton onClose={() => go('/learn')} />
        <div className="bar"><div style={{ width: `${(pos / queue.length) * 100}%` }} /></div>
        <span className="run-count">{pos + 1}/{queue.length}</span>
        <AudioToggles />
      </div>
      <div className="slide" key={pos}>
        {card.type === 'concept' ? (
          <>
            <div className="row between"><div className="eyebrow">{lesson.title}</div><Listen lesson={lesson.id} clip={String(step.index)} /></div>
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
