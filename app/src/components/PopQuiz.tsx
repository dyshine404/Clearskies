import { useCallback, useEffect, useRef, useState } from "react";
import { LEVEL_INFO, PopItem, lessonById } from "../data";
import { useActiveProfile } from "../profiles";
import { answerPop, pickPop, XP } from "../progress";

export type Milestone = "video" | "reading" | "quiz" | "home" | "open";

/** How likely a surprise quiz is after each kind of moment. Nothing is guaranteed, so learners can't predict it. */
const CHANCE: Record<Milestone, number> = { video: 0.6, reading: 0.5, quiz: 0.45, home: 0.3, open: 0.15 };
const MIN_GAP_MS = 45_000; // never two pop quizzes back to back
const DROUGHT_LIMIT = 3; // ...but after 3 quiet moments in a row, the next one always fires

/**
 * Surprise pop quizzes. They can appear:
 *  - a few seconds after a learner finishes a video, a reading or a quiz, returns to the lesson list
 *    or opens a lesson (each with its own odds, after a random 1.5–7 second pause), and
 *  - at a random moment every 100–300 seconds while the app is in use.
 * They never interrupt a quiz in progress or a playing video, and wait until the learner is free.
 */
export function usePopQuizScheduler({ paused, onFire }: { paused: boolean; onFire: (p: PopItem) => void }) {
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const lastPop = useRef(0);
  const drought = useRef(0);
  const pending = useRef<number | null>(null);

  const blocked = () =>
    pausedRef.current ||
    document.visibilityState !== "visible" ||
    Array.from(document.querySelectorAll("video, audio")).some((m) => !(m as HTMLMediaElement).paused);

  // Try to show a quiz now; if the learner is busy, keep trying for about a minute.
  const attempt = useCallback(
    (lesson: string | undefined, triesLeft: number) => {
      if (pending.current) window.clearTimeout(pending.current);
      pending.current = null;
      if (blocked()) {
        if (triesLeft > 0) pending.current = window.setTimeout(() => attempt(lesson, triesLeft - 1), 4000);
        return;
      }
      const item = pickPop(lesson);
      if (!item) return;
      lastPop.current = Date.now();
      drought.current = 0;
      onFire(item);
    },
    [onFire],
  );

  useEffect(() => {
    let t: number;
    const schedule = () => {
      t = window.setTimeout(() => {
        if (Date.now() - lastPop.current > MIN_GAP_MS && !blocked()) attempt(undefined, 0);
        schedule();
      }, (100 + Math.random() * 200) * 1000);
    };
    schedule();
    return () => {
      window.clearTimeout(t);
      if (pending.current) window.clearTimeout(pending.current);
    };
  }, [attempt]);

  const milestone = useCallback(
    (kind: Milestone, lesson?: string) => {
      if (Date.now() - lastPop.current < MIN_GAP_MS || pending.current) return;
      const due = drought.current >= DROUGHT_LIMIT && kind !== "open";
      if (!due && Math.random() > CHANCE[kind]) {
        drought.current += 1;
        return;
      }
      pending.current = window.setTimeout(() => attempt(lesson, 15), 1500 + Math.random() * 5500);
    },
    [attempt],
  );
  return { milestone };
}

export function PopQuiz({ item, onClose }: { item: PopItem; onClose: () => void }) {
  const LIMIT = LEVEL_INFO[useActiveProfile()?.level ?? "trailblazer"].popSeconds; // younger learners get more time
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
        answerPop(item.id, false, LIMIT, { lessonId: item.lessonId, statement: item.statement, timedOut: true });
      }
    }, 200);
    return () => window.clearInterval(iv);
  }, [done, item.id, LIMIT]);

  const choose = (v: boolean) => {
    if (done) return;
    setAnswer(v);
    answerPop(item.id, v === item.answer, (performance.now() - started.current) / 1000, { lessonId: item.lessonId, statement: item.statement });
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
