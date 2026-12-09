import { useMemo, useState } from "react";
import { lessonById, LESSONS } from "../data";
import { PASS_SCORE, submitQuiz } from "../progress";

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export function QuizView({ id }: { id: string }) {
  const lesson = lessonById(id);
  const [attempt, setAttempt] = useState(0);
  // Shuffle answer order on each attempt so learners can't memorize positions.
  const orders = useMemo(() => lesson?.quiz.map((q) => shuffle(q.choices.map((_, i) => i))) ?? [], [lesson, attempt]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  if (!lesson) return <div className="page"><p>Quiz not found.</p></div>;
  const q = lesson.quiz[i];
  const next = LESSONS[LESSONS.indexOf(lesson) + 1];

  const choose = (choice: number) => {
    if (picked !== null) return;
    setPicked(choice);
    if (choice === q.answer) setCorrect((c) => [...c, i]);
  };
  const advance = () => {
    if (i + 1 < lesson.quiz.length) {
      setI(i + 1);
      setPicked(null);
    } else {
      setFinished(true);
      submitQuiz(id, correct);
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
    const passed = score >= PASS_SCORE;
    return (
      <div className="page quiz" style={{ ["--accent" as string]: lesson.color }}>
        <div className="result">
          <div className="result-score">{score}/5</div>
          <h1>{score === 5 ? "Perfect score! 🎉" : passed ? "You passed! 👏" : "Keep studying. You've got this!"}</h1>
          <p className="lede">
            {passed
              ? "Nice work. Your progress has been saved."
              : `You need ${PASS_SCORE}/5 to pass. Rewatch the video or review the reading, then try again.`}
          </p>
          <div className="hero-actions center">
            <button className="btn ghost big" onClick={retry}>↻ Try again</button>
            <a className="btn ghost big" href={`#/lesson/${id}`}>Review lesson</a>
            {passed && next && <a className="btn primary big" href={`#/lesson/${next.id}`}>Next: Lesson {next.number} →</a>}
            {passed && !next && <a className="btn primary big" href="#/rewards">See your rewards →</a>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page quiz" style={{ ["--accent" as string]: lesson.color }}>
      <a href={`#/lesson/${id}`} className="back">← Back to lesson</a>
      <p className="eyebrow">Lesson {lesson.number} quiz · Question {i + 1} of {lesson.quiz.length}</p>
      <div className="progress-dots">
        {lesson.quiz.map((_, k) => (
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
            {i + 1 < lesson.quiz.length ? "Next question →" : "See results"}
          </button>
        </div>
      )}
    </div>
  );
}
