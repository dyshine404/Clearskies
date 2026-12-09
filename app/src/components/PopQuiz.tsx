import { useCallback, useEffect, useRef, useState } from "react";
import { PopItem, lessonById } from "../data";
import { answerPop, pickPop, XP } from "../progress";

const LIMIT = 20; // seconds to answer

/**
 * Fires surprise pop quizzes: on a random timer (every ~2–4 minutes of active use),
 * and sometimes right after the learner finishes a video or reading.
 */
export function usePopQuizScheduler({ paused, onFire }: { paused: boolean; onFire: (p: PopItem) => void }) {
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const fire = useCallback(
    (lesson?: string) => {
      const item = pickPop(lesson);
      if (item) onFire(item);
    },
    [onFire],
  );
  useEffect(() => {
    let t: number;
    const schedule = () => {
      const delay = (120 + Math.random() * 120) * 1000;
      t = window.setTimeout(() => {
        const videoPlaying = Array.from(document.querySelectorAll("video, audio")).some((v) => !(v as HTMLMediaElement).paused);
        if (!pausedRef.current && !videoPlaying && document.visibilityState === "visible") fire();
        schedule();
      }, delay);
    };
    schedule();
    return () => window.clearTimeout(t);
  }, [fire]);
  const trigger = useCallback(
    (lesson: string | undefined, chance: number) => {
      if (pausedRef.current || Math.random() > chance) return;
      window.setTimeout(() => fire(lesson), 900);
    },
    [fire],
  );
  return { trigger };
}

export function PopQuiz({ item, onClose }: { item: PopItem; onClose: () => void }) {
  const [left, setLeft] = useState(LIMIT);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const started = useRef(performance.now());
  const lesson = lessonById(item.lessonId)!;
  const done = answer !== null || timedOut;

  useEffect(() => {
    if (done) return;
    const iv = window.setInterval(() => {
      const remaining = LIMIT - Math.floor((performance.now() - started.current) / 1000);
      setLeft(remaining);
      if (remaining <= 0) {
        setTimedOut(true);
        answerPop(item.id, false, LIMIT);
      }
    }, 200);
    return () => window.clearInterval(iv);
  }, [done, item.id]);

  const choose = (v: boolean) => {
    if (done) return;
    setAnswer(v);
    answerPop(item.id, v === item.answer, (performance.now() - started.current) / 1000);
  };
  const correct = answer === item.answer;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="pop-title">
      <div className="modal pop" style={{ ["--accent" as string]: lesson.color }}>
        <div className="pop-head">
          <span className="pop-badge">⚡ POP QUIZ</span>
          <span className="pop-lesson">Lesson {lesson.number}: {lesson.title}</span>
          {!done && <span className={`pop-timer ${left <= 5 ? "urgent" : ""}`}>{left}s</span>}
        </div>
        {!done && <div className="pop-bar"><span style={{ width: `${(left / LIMIT) * 100}%` }} /></div>}
        <h2 id="pop-title" className="pop-q">True or false?</h2>
        <p className="pop-statement">“{item.statement}”</p>
        {!done ? (
          <div className="pop-actions">
            <button className="btn big true" onClick={() => choose(true)}>True</button>
            <button className="btn big false" onClick={() => choose(false)}>False</button>
          </div>
        ) : (
          <div className={`feedback ${correct ? "ok" : "bad"}`}>
            <strong>
              {timedOut ? "⏰ Time's up!" : correct ? `✅ Correct! +${XP.popCorrect} XP (first time)` : "❌ Not quite."}
            </strong>{" "}
            The answer is <b>{item.answer ? "True" : "False"}</b>. {item.explanation}
          </div>
        )}
        <div className="modal-foot">
          {done ? (
            <button className="btn primary" onClick={onClose} autoFocus>Continue</button>
          ) : (
            <button className="btn ghost" onClick={onClose}>Skip</button>
          )}
        </div>
      </div>
    </div>
  );
}
