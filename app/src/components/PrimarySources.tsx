import { useMemo, useState } from "react";
import { LevelId, PrimarySource, SOURCES, sourceActivity, sourceAudioUrl, sourcePosterUrl, sourceVideoUrl } from "../data";
import { XP, answerSource, useProgress } from "../progress";

const KIND_LABEL: Record<string, string> = {
  newspaper: "🗞️ Newspaper", document: "📜 Document", photograph: "📷 Photograph", map: "🗺️ Map", print: "🖼️ Print", manuscript: "✒️ Manuscript",
};

/** The archive for one lesson: real newspapers, documents and photographs to examine, with a question for each. */
export function PrimarySources({ lessonId, level }: { lessonId: string; level: LevelId }) {
  const sources = SOURCES[lessonId] ?? [];
  const s = useProgress();
  const done = sources.filter((x) => s.sources[x.id]).length;
  return (
    <div className="archive">
      <div className="archive-intro">
        <div>
          <h2>From the archive</h2>
          <p className="muted">
            These are real pieces of history: things people made, printed, or photographed at the time. Historians call them
            <b> primary sources</b>. Look closely at each one, then answer its question. +{XP.sourceLook} XP each, +{XP.sourceCorrect} more if you get it right.
          </p>
        </div>
        <span className={`pill ${done === sources.length ? "on" : ""}`}>{done}/{sources.length} examined</span>
      </div>

      <div className="video-wrap small-video">
        <video controls preload="none" poster={sourcePosterUrl(lessonId)} src={sourceVideoUrl(lessonId)} />
      </div>
      <p className="muted video-note">▶ Source spotlight: a short narrated tour of these three sources.</p>

      {sources.map((src) => <SourceCard key={src.id} src={src} level={level} />)}
    </div>
  );
}

function SourceCard({ src, level }: { src: PrimarySource; level: LevelId }) {
  const s = useProgress();
  const act = sourceActivity(src, level);
  const saved = s.sources[src.id];
  const [zoom, setZoom] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(!src.sensitive);
  const [picked, setPicked] = useState<number | null>(null);
  // Shuffle the answer choices once per card so the right answer is not always in the same place.
  const order = useMemo(() => act.q.choices.map((_, i) => i).sort(() => Math.random() - 0.5), [src.id, act.tier]); // eslint-disable-line react-hooks/exhaustive-deps
  const answered = picked !== null;

  const choose = (i: number) => {
    if (answered) return;
    setPicked(i);
    answerSource(src.id, src.title, i === act.q.answer);
  };

  return (
    <article className="source-card">
      <header>
        <span className="kind">{KIND_LABEL[src.kind] ?? "📜 Source"}</span>
        <h3>{src.title}</h3>
        <p className="muted">{src.date} · {src.creator}{saved ? <span className="examined"> · ✓ Examined</span> : null}</p>
      </header>

      <div className="source-body">
        <div className="source-image">
          {revealed ? (
            <>
              <button className="img-btn" onClick={() => setZoom(src.image)} aria-label={`Zoom in on ${src.title}`}>
                <img src={src.image} alt={src.title} loading="lazy" />
                <span className="zoom-hint">🔍 Tap to zoom</span>
              </button>
              {src.detail && <button className="link-btn" onClick={() => setZoom(src.detail!)}>See a close-up</button>}
            </>
          ) : (
            <div className="content-note">
              <p><b>A note before you look.</b> This source comes from a time of great injustice. It shows or uses words that treated people as property. We study it as evidence of what really happened.</p>
              <button className="btn ghost" onClick={() => setRevealed(true)}>Show the source</button>
            </div>
          )}
        </div>

        <div className="source-text">
          <p>{act.what}</p>
          <div className="listen compact">
            <span>🎧 Listen</span>
            <audio controls preload="none" src={sourceAudioUrl(src.id, level)} />
          </div>
          {src.excerpt && level !== "explorer" && (
            <blockquote className="excerpt">
              “{src.excerpt}”
              <footer>In the words of the source{src.excerptSource && <> · <a href={src.excerptSource} target="_blank" rel="noreferrer">transcription</a></>}</footer>
            </blockquote>
          )}
          <p className="look"><b>{act.tier === "young" ? "👀 Look closely:" : "🔎 Analyze:"}</b> {act.look}</p>

          <fieldset className="source-q" disabled={!revealed}>
            <legend>{act.q.q}</legend>
            {order.map((i) => {
              const state = !answered ? "" : i === act.q.answer ? "right" : i === picked ? "wrong" : "dim";
              return <button key={i} className={`choice ${state}`} onClick={() => choose(i)} aria-disabled={answered}>{act.q.choices[i]}</button>;
            })}
            {answered && (
              <p className={`feedback ${picked === act.q.answer ? "ok" : "bad"}`} role="status">
                <b>{picked === act.q.answer ? "Correct!" : "Not quite."}</b> {act.q.explanation}{" "}
                {picked !== act.q.answer && <button className="link-btn" onClick={() => setPicked(null)}>Try again</button>}
              </p>
            )}
          </fieldset>
          <p className="credit muted">
            <a href={src.url} target="_blank" rel="noreferrer">{src.source}</a> · {src.rights}
          </p>
        </div>
      </div>

      {zoom && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={src.title} onClick={() => setZoom(null)}>
          <button className="btn primary lightbox-close" onClick={() => setZoom(null)}>✕ Close</button>
          <div className="lightbox-scroll" onClick={(e) => e.stopPropagation()}>
            <img src={zoom} alt={src.title} />
          </div>
        </div>
      )}
    </article>
  );
}
