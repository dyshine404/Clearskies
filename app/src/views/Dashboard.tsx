import { LESSONS, posterUrl } from "../data";
import { levelFor, lessonComplete, PASS_SCORE, useProgress, XP } from "../progress";

export function Dashboard({ onPop }: { onPop: () => void }) {
  const s = useProgress();
  const lvl = levelFor(s.xp);
  const done = LESSONS.filter((l) => lessonComplete(s, l.id)).length;
  const nextLesson = LESSONS.find((l) => !lessonComplete(s, l.id));
  return (
    <div className="page">
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">African American Studies</p>
          <h1>Our story, from ancient empires to today.</h1>
          <p className="lede">
            Eight narrated video lessons, readings built on trusted sources, quizzes, and surprise pop quizzes.
            Earn XP, level up, collect badges, and graduate with a certificate.
          </p>
          <div className="hero-actions">
            {nextLesson && (
              <a className="btn primary big" href={`#/lesson/${nextLesson.id}`}>
                {done === 0 && !s.lessons[nextLesson.id] ? "Start Lesson 1" : `Continue: Lesson ${nextLesson.number}`}
              </a>
            )}
            {!nextLesson && <a className="btn primary big" href="#/certificate">🎓 View your certificate</a>}
            <button className="btn ghost big" onClick={onPop}>⚡ Pop quiz me</button>
          </div>
        </div>
        <div className="hero-card">
          <div className="stat"><span>{lvl.index}</span><small>Level · {lvl.name}</small></div>
          <div className="stat"><span>{s.xp}</span><small>XP earned</small></div>
          <div className="stat"><span>{done}/8</span><small>Lessons complete</small></div>
          <div className="stat"><span>🔥 {s.streak}</span><small>Day streak</small></div>
          <div className="level-bar">
            <div><span style={{ width: `${Math.round(lvl.pct * 100)}%` }} /></div>
            <small>{lvl.next ? `${lvl.next.xp - s.xp} XP to ${lvl.next.name}` : "Top level reached!"}</small>
          </div>
        </div>
      </section>

      <h2 className="section-title">Lessons</h2>
      <div className="timeline">
        {LESSONS.map((l) => {
          const p = s.lessons[l.id] ?? {};
          const complete = lessonComplete(s, l.id);
          return (
            <a key={l.id} className={`lesson-card ${complete ? "complete" : ""}`} href={`#/lesson/${l.id}`} style={{ ["--accent" as string]: l.color }}>
              <div className="lesson-thumb" style={{ backgroundImage: `url(${posterUrl(l.id)})` }}>
                <span className="lesson-num">{l.number}</span>
                {complete && <span className="seal" title="Era Seal earned">★</span>}
              </div>
              <div className="lesson-body">
                <p className="eyebrow">{l.era}</p>
                <h3>{l.title}</h3>
                <p>{l.summary}</p>
                <div className="checks">
                  <span className={p.videoDone ? "on" : ""}>▶ Video</span>
                  <span className={p.readingDone ? "on" : ""}>📖 Reading</span>
                  <span className={(p.bestScore ?? 0) >= PASS_SCORE ? "on" : ""}>✏️ Quiz {p.bestScore !== undefined ? `${p.bestScore}/5` : ""}</span>
                </div>
              </div>
            </a>
          );
        })}
      </div>

      <section className="how">
        <h2 className="section-title">How rewards work</h2>
        <ul>
          <li><b>+{XP.video} XP</b> for watching a lesson video</li>
          <li><b>+{XP.reading} XP</b> for finishing a reading</li>
          <li><b>+{XP.quizCorrect} XP</b> per correct quiz answer, plus <b>+{XP.quizPerfect}</b> for a perfect score</li>
          <li><b>+{XP.popCorrect} XP</b> per pop quiz, plus <b>+{XP.popFast}</b> if you answer in under 5 seconds</li>
          <li><b>+{XP.dailyStreak} XP</b> each day you come back. Keep your streak alive!</li>
          <li>Finish a lesson's video, reading, and quiz ({PASS_SCORE}/5 or better) to earn its <b>Era Seal</b>.</li>
        </ul>
      </section>
    </div>
  );
}
