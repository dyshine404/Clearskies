import { useState } from "react";
import { levelFor, setName, useProgress } from "../progress";

export function Certificate() {
  const s = useProgress();
  const [draft, setDraft] = useState(s.name);
  if (!s.badges["graduate"]) {
    return (
      <div className="page">
        <h1>🎓 Certificate locked</h1>
        <p className="lede">Complete all 8 lessons (video, reading, and a passing quiz score) to unlock your certificate.</p>
        <a className="btn primary big" href="#lessons">Back to lessons</a>
      </div>
    );
  }
  const date = new Date(s.badges["graduate"]).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  return (
    <div className="page">
      <div className="no-print name-row">
        <label>Name on certificate: <input value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => setName(draft.trim())} placeholder="Your name" /></label>
        <button className="btn primary" onClick={() => { setName(draft.trim()); try { window.print(); } catch { /* printing may be blocked when embedded */ } }}>🖨 Print / Save PDF</button>
        <small className="muted">If printing is blocked where you are viewing this, take a screenshot instead.</small>
      </div>
      <div className="certificate">
        <div className="kente" />
        <p className="eyebrow">Roots Rising · African American Studies</p>
        <h1>Certificate of Completion</h1>
        <p>This certifies that</p>
        <h2 className="cert-name">{s.name || "Your Name"}</h2>
        <p>has completed all eight lessons, from the Great Kingdoms of West Africa to Black Power, Black Studies, and Beyond,
          reaching Level {levelFor(s.xp).index}: <b>{levelFor(s.xp).name}</b> with {s.xp} XP.</p>
        <p className="muted">{date}</p>
        <div className="kente" />
      </div>
    </div>
  );
}
