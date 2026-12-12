import { useEffect, useRef, useState } from "react";
import { CREDITS, LESSONS, LEVEL_INFO, contentFor, lessonById, posterUrl, readingAudioUrl, videoUrl } from "../data";
import { useActiveProfile } from "../profiles";
import { completeReading, completeVideo, useProgress } from "../progress";

export function LessonView({ id, onMilestone }: { id: string; onMilestone: (lessonId: string, kind: "video" | "reading") => void }) {
  const lesson = lessonById(id);
  const s = useProgress();
  const level = useActiveProfile()!.level;
  const [tab, setTab] = useState<"read" | "terms" | "sources">("read");
  const endRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Mark reading complete when the learner scrolls to the end of it.
  useEffect(() => {
    if (!lesson || tab !== "read" || !endRef.current) return;
    const ob = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting) && !s.lessons[id]?.readingDone) {
        completeReading(id);
        onMilestone(id, "reading");
      }
    }, { threshold: 1 });
    ob.observe(endRef.current);
    return () => ob.disconnect();
  }, [id, tab, lesson, s.lessons, onMilestone]);

  if (!lesson) return <div className="page"><p>Lesson not found. <a href="#lessons">Back to lessons</a></p></div>;
  const p = s.lessons[id] ?? {};
  const content = contentFor(lesson, level);
  const idx = LESSONS.indexOf(lesson);
  const prev = LESSONS[idx - 1];
  const next = LESSONS[idx + 1];
  const credits = lesson.video.scenes.map((sc) => sc.image && CREDITS[sc.image]).filter(Boolean);

  const onTime = () => {
    const v = videoRef.current;
    if (v && v.duration && v.currentTime / v.duration > 0.9 && !p.videoDone) {
      completeVideo(id);
    }
  };

  return (
    <div className="page lesson" style={{ ["--accent" as string]: lesson.color }}>
      <a href="#lessons" className="back">← All lessons</a>
      <p className="eyebrow">Lesson {lesson.number} · {lesson.era}</p>
      <h1>{lesson.title}</h1>
      <p className="lede">{lesson.summary}</p>

      <div className="video-wrap">
        <video
          ref={videoRef}
          key={id}
          controls
          preload="metadata"
          poster={posterUrl(id)}
          src={videoUrl(id)}
          onTimeUpdate={onTime}
          onEnded={() => onMilestone(id, "video")}
        />
      </div>
      <div className="video-meta">
        <span className={p.videoDone ? "pill on" : "pill"}>{p.videoDone ? "✓ Video watched" : "Watch to the end for +50 XP"}</span>
        <span className="muted">Narrated with an open-source neural voice. Captions are built into the video.</span>
      </div>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "read"} className={tab === "read" ? "on" : ""} onClick={() => setTab("read")}>📖 Reading</button>
        <button role="tab" aria-selected={tab === "terms"} className={tab === "terms" ? "on" : ""} onClick={() => setTab("terms")}>🔑 Key terms</button>
        <button role="tab" aria-selected={tab === "sources"} className={tab === "sources" ? "on" : ""} onClick={() => setTab("sources")}>📜 Sources</button>
      </div>

      {tab === "read" && (
        <article className="reading">
          <div className="listen">
            <span>🎧 Listen to this reading</span>
            <audio key={level} controls preload="none" src={readingAudioUrl(id, level)} />
          </div>
          {content.reading.map((r) => (
            <section key={r.heading}>
              <h2>{r.heading}</h2>
              <p>{r.body}</p>
            </section>
          ))}
          <div ref={endRef} className="reading-end">
            {p.readingDone ? "✓ Reading complete" : "Reached the end. Reading complete!"}
          </div>
        </article>
      )}
      {tab === "terms" && (
        <dl className="terms">
          {lesson.keyTerms.map((t) => (
            <div key={t.term}><dt>{t.term}</dt><dd>{t.definition}</dd></div>
          ))}
        </dl>
      )}
      {tab === "sources" && (
        <div className="sources">
          <p className="muted">Facts in this lesson were checked against these sources:</p>
          <ul>
            {lesson.sources.map((src) => (
              <li key={src.url}><a href={src.url} target="_blank" rel="noreferrer">{src.title}</a> <span className="muted">· {src.publisher}</span></li>
            ))}
          </ul>
          {credits.length > 0 && (
            <>
              <h3>Video image credits</h3>
              <ul>
                {credits.map((c) => c && (
                  <li key={c.url}><a href={c.url} target="_blank" rel="noreferrer">{c.caption}</a> <span className="muted">· {c.source}. {c.rights}</span></li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <div className="quiz-cta">
        <div>
          <h2>Ready for the quiz?</h2>
          <p>{LEVEL_INFO[level].icon} {LEVEL_INFO[level].name} quiz · {content.quiz.length} questions · score {content.pass}/{content.quiz.length} to pass {p.best && <>· your best: <b>{p.best.score}/{p.best.total}</b></>}</p>
        </div>
        <a className="btn primary big" href={`#quiz-${id}`}>Take the quiz →</a>
      </div>

      <div className="pager">
        {prev ? <a href={`#lesson-${prev.id}`}>← Lesson {prev.number}: {prev.title}</a> : <span />}
        {next ? <a href={`#lesson-${next.id}`}>Lesson {next.number}: {next.title} →</a> : <span />}
      </div>
    </div>
  );
}
