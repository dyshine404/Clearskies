import { useMemo, useState } from "react";
import { contentFor, lessonById, LESSONS } from "../data";
import { useActiveProfile } from "../profiles";
import { submitQuiz } from "../progress";

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export function QuizView({ id, onDone }: { id: string; onDone: (lessonId: string) => void }) {
  const lesson = lessonById(id);
  const level = useActiveProfile()!.level;
  const content = lesson ? contentFor(lesson, level) : null;
  const quiz = content?.quiz ?? [];
  const [attempt, setAttempt] = useState(0);
  // Shuffle answer order on each attempt so learners can't memorize positions.
  const orders = useMemo(() => quiz.map((q) => shuffle(q.choices.map((_, i) => i))), [lesson, level, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  if (!lesson || !content) return <div className="page"><p>Quiz not found.</p></div>;
  const q = quiz[i];
  const total = quiz.length;
  const next = LESSONS[LESSONS.indexOf(lesson) + 1];

  const choose = (choice: number) => {
    if (picked !== null) return;
    setPicked(choice);
    if (choice === q.answer) setCorrect((c) => [...c, i]);
  };
  const advance = () => {
    if (i + 1 < total) {
      setI(i + 1);
      setPicked(null);
    } else {
      setFinished(true);
      submitQuiz(id, correct, total, content.pass, quiz.filter((_, k) => !correct.includes(k)).map((x) => x.q));
      onDone(id);
    }
  };
  const retry = () => {
    setAttempt((a) => a + 1);
    setI(0);
    setPicked(null);
    setCorrect([]);
    setFinished(false);
  };

  if (finished) {
    const score = correct.length;
    const passed = score >= content.pass;
    return (
      <div className="page quiz" style={{ ["--accent" as string]: lesson.color }}>
        <div className="result">
          <div className="result-score">{score}/{total}</div>
          <h1>{score === total ? "Perfect score! 🎉" : passed ? "You passed! 👏" : "Keep studying. You've got this!"}</h1>
          <p className="lede">
            {passed
              ? "Nice work. Your progress has been saved."
              : `You need ${content.pass}/${total} to pass. Rewatch the video or review the reading, then try again.`}
          </p>
          <div className="hero-actions center">
            <button className="btn ghost big" onClick={retry}>↻ Try again</button>
            <a className="btn ghost big" href={`#lesson-${id}`}>Review lesson</a>
            {passed && next && <a className="btn primary big" href={`#lesson-${next.id}`}>Next: Lesson {next.number} →</a>}
            {passed && !next && <a className="btn primary big" href="#rewards">See your rewards →</a>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page quiz" style={{ ["--accent" as string]: lesson.color }}>
      <a href={`#lesson-${id}`} className="back">← Back to lesson</a>
      <p className="eyebrow">Lesson {lesson.number} quiz · Question {i + 1} of {total}</p>
      <div className="progress-dots">
        {quiz.map((_, k) => (
          <span key={k} className={k < i ? (correct.includes(k) ? "ok" : "bad") : k === i ? "cur" : ""} />
        ))}
      </div>
      <h1 className="question">{q.q}</h1>
      <div className="choices">
        {orders[i].map((ci, n) => {
          const state = picked === null ? "" : ci === q.answer ? "right" : ci === picked ? "wrong" : "dim";
          return (
            <button key={ci} className={`choice ${state}`} onClick={() => choose(ci)} disabled={picked !== null}>
              <span className="letter">{"ABCD"[n]}</span>
              {q.choices[ci]}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className={`feedback ${picked === q.answer ? "ok" : "bad"}`}>
          <strong>{picked === q.answer ? "✅ Correct!" : "❌ Not quite."}</strong> {q.explanation}
        </div>
      )}
      {picked !== null && (
        <div className="quiz-next">
          <button className="btn primary big" onClick={advance} autoFocus>
            {i + 1 < total ? "Next question →" : "See results"}
          </button>
        </div>
      )}
    </div>
  );
}
