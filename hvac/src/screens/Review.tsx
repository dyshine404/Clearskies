import { useMemo, useState } from 'react';
import { lessonById, shuffle, type QuestionCard } from '../lib/content';
import { addXp, dueItems, getState, gradeCard, recordAnswer, type Grade } from '../lib/store';
import { fx } from '../lib/fx';
import { Question } from '../components/Question';
import { Confetti, TopBar, go } from '../components/ui';

/** Spaced, interleaved review: due cards from every lesson, shuffled together. */
export function Review() {
  const items = useMemo(() => shuffle(dueItems(getState())).slice(0, 20), []);
  const [pos, setPos] = useState(0);
  const [shown, setShown] = useState(false);
  const [sure, setSure] = useState<null | boolean>(null);
  const [stats, setStats] = useState({ good: 0, again: 0 });
  if (!items.length) {
    return (
      <div className="screen"><TopBar title="Review" onBack={() => go('/')} />
        <div className="empty"><h2>Nothing due right now</h2><p className="muted">Cards come back at growing gaps: 1, 3, 7, 16, 35 and 90 days. Finish a lesson to add more.</p>
          <button className="btn primary" onClick={() => go('/learn')}>Go to lessons</button></div>
      </div>
    );
  }
  if (pos >= items.length) {
    return (
      <div className="screen lesson-done"><Confetti />
        <h1>Review complete</h1>
        <div className="stat-row"><div className="stat"><b>{stats.good}</b><span>remembered</span></div><div className="stat"><b>{stats.again}</b><span>coming back soon</span></div></div>
        <p className="muted center">Cards you missed return today. The rest move to a longer gap.</p>
        <button className="btn block primary dock" onClick={() => go('/')}>Done</button>
      </div>
    );
  }
  const it = items[pos], lesson = lessonById(it.lessonId)!;
  const grade = (g: Grade) => {
    gradeCard(it.id, g);
    if (g === 'again') setStats((x) => ({ ...x, again: x.again + 1 })); else { addXp(5); setStats((x) => ({ ...x, good: x.good + 1 })); }
    fx('tap'); setShown(false); setSure(null); setPos(pos + 1);
  };
  return (
    <div className="screen lesson-run">
      <div className="run-top">
        <button className="icon-btn" onClick={() => go('/')} aria-label="Close">✕</button>
        <div className="bar"><div style={{ width: `${(pos / items.length) * 100}%` }} /></div>
        <span className="run-count">{pos + 1}/{items.length}</span>
      </div>
      <div className="slide" key={pos}>
        <div className="eyebrow">{lesson.title}</div>
        {it.kind === 'question' ? (
          <Question card={lesson.cards[it.index] as QuestionCard} onDone={(ok) => { recordAnswer(ok); grade(ok ? 'good' : 'again'); }} />
        ) : (
          <>
            <div className={`flash ${shown ? 'shown' : ''}`}>
              <div className="flash-q">{lesson.flashcards[it.index].q}</div>
              {shown && <div className="flash-a">{lesson.flashcards[it.index].a}</div>}
            </div>
            {!shown && sure === null && (
              <div className="dock">
                <p className="muted center">Say the answer in your head first. How sure are you?</p>
                <div className="row gap"><button className="btn ghost grow" onClick={() => { setSure(false); setShown(true); }}>Not sure</button><button className="btn primary grow" onClick={() => { setSure(true); setShown(true); }}>I know it</button></div>
              </div>
            )}
            {shown && (
              <div className="dock">
                <p className="muted center">{sure ? 'Were you right?' : 'How close were you?'}</p>
                <div className="grades">
                  <button className="g again" onClick={() => grade('again')}><b>Missed</b><span>today</span></button>
                  <button className="g hard" onClick={() => grade('hard')}><b>Hard</b><span>soon</span></button>
                  <button className="g good" onClick={() => grade('good')}><b>Got it</b><span>later</span></button>
                  <button className="g easy" onClick={() => grade('easy')}><b>Easy</b><span>much later</span></button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
