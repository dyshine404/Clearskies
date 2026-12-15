import { useState } from "react";
import { XP, WRITING_MIN_WORDS, saveWriting, useProgress } from "../progress";

const count = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

/** Short written responses for the Historian level. Saved on this device; a parent or teacher can read them. */
export function Writing({ lessonId, prompts }: { lessonId: string; prompts: string[] }) {
  return (
    <section className="writing">
      <h2>✍🏾 Write like a historian</h2>
      <p className="muted">
        Answer in your own words, using evidence from the lesson and its sources. Responses of {WRITING_MIN_WORDS} words or more earn +{XP.writing} XP.
        They are saved on this device, and a parent or teacher can read them in the parent view.
      </p>
      {prompts.map((p, i) => <Response key={i} id={`${lessonId}:${i}`} prompt={p} />)}
    </section>
  );
}

function Response({ id, prompt }: { id: string; prompt: string }) {
  const saved = useProgress().journal[id];
  const [text, setText] = useState(saved?.text ?? "");
  const [justSaved, setJustSaved] = useState(false);
  const n = count(text);
  return (
    <div className="response">
      <label htmlFor={`w-${id}`}><b>{prompt}</b></label>
      <textarea id={`w-${id}`} rows={5} value={text} maxLength={3000} onChange={(e) => { setText(e.target.value); setJustSaved(false); }} placeholder="Write your response here…" />
      <div className="response-foot">
        <small className="muted">{n} word{n === 1 ? "" : "s"}{saved?.rewarded ? " · ✓ XP earned" : n < WRITING_MIN_WORDS ? ` · ${WRITING_MIN_WORDS - n} more for XP` : ""}</small>
        <button className="btn primary" disabled={!text.trim() || text === saved?.text} onClick={() => { saveWriting(id, prompt, text); setJustSaved(true); }}>
          {justSaved ? "✓ Saved" : "Save response"}
        </button>
      </div>
    </div>
  );
}
