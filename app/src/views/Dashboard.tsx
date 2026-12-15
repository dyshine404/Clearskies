import { LESSONS, LEVEL_INFO, SOURCES, contentFor, posterUrl } from "../data";
import { useActiveProfile } from "../profiles";
import { levelFor, lessonComplete, useProgress, XP } from "../progress";

export function Dashboard() {
  const s = useProgress();
  const me = useActiveProfile()!;
  const info = LEVEL_INFO[me.level];
  const sample = contentFor(LESSONS[0], me.level);
  const lvl = levelFor(s.xp);
  const done = LESSONS.filter((l) => lessonComplete(s, l.id)).length;
  const nextLesson = LESSONS.find((l) => !lessonComplete(s, l.id));
  return (
    <div className="page">
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">{me.avatar} Welcome, {me.name} · {info.icon} {info.name} level</p>
          <h1>Our story, from ancient empires to today.</h1>
          <p className="lede">
            Eight narrated video lessons, real historic newspapers and documents to examine, readings and quizzes matched to your level, and surprise pop quizzes
            that can show up at any time. Earn XP, level up, collect badges, and graduate with a certificate.
          </p>
          <div className="hero-actions">
            {nextLesson && (
              <a className="btn primary big" href={`#lesson-${nextLesson.id}`}>
                {done === 0 && !s.lessons[nextLesson.id] ? "Start Lesson 1" : `Continue: Lesson ${nextLesson.number}`}
              </a>
            )}
            {!nextLesson && <a className="btn primary big" href="#certificate">🎓 View your certificate</a>}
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
            <a key={l.id} className={`lesson-card ${complete ? "complete" : ""}`} href={`#lesson-${l.id}`} style={{ ["--accent" as string]: l.color }}>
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
                  <span className={(SOURCES[l.id] ?? []).every((x) => s.sources[x.id]) ? "on" : ""}>🗞️ Archive {(SOURCES[l.id] ?? []).filter((x) => s.sources[x.id]).length}/{(SOURCES[l.id] ?? []).length}</span>
                  <span className={p.passed ? "on" : ""}>✏️ Quiz {p.best ? `${p.best.score}/${p.best.total}` : ""}</span>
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
          <li><b>+{XP.popCorrect} XP</b> per surprise pop quiz, plus <b>+{XP.popFast}</b> if you answer in under 5 seconds. You never know when one is coming!</li>
          <li><b>+{XP.sourceLook} XP</b> for examining a historic newspaper, document or photo in a lesson's archive, plus <b>+{XP.sourceCorrect}</b> for answering its question correctly</li>
          <li><b>+{XP.dailyStreak} XP</b> each day you come back. Keep your streak alive!</li>
          <li>Finish a lesson's video, reading, and quiz ({sample.pass}/{sample.quiz.length} or better) to earn its <b>Era Seal</b>.</li>
        </ul>
      </section>
    </div>
  );
}
