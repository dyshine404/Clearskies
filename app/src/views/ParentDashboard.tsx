import { ReactNode, useMemo, useState } from "react";
import { ALL_SOURCES, LESSONS, LEVEL_INFO, LEVEL_ORDER, LevelId, SOURCES, lessonById } from "../data";
import { LEVELS, State, lessonComplete, levelFor, readProgressFor } from "../progress";
import { Profile, checkParentPin, hasParentPin, setLearnerPin, setParentPin, updateProfile, useProfiles } from "../profiles";

const OPEN_KEY = "roots-rising-parent-open";
const isOpen = () => {
  try {
    return sessionStorage.getItem(OPEN_KEY) === "1";
  } catch {
    return false;
  }
};
const setOpen = (v: boolean) => {
  try {
    if (v) sessionStorage.setItem(OPEN_KEY, "1");
    else sessionStorage.removeItem(OPEN_KEY);
  } catch {
    /* ignore */
  }
};

const dayKey = (d: Date) => d.toLocaleDateString("en-CA");
const lastNDays = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (n - 1 - i));
    return d;
  });

export function fmtDuration(seconds: number) {
  const m = Math.round(seconds / 60);
  if (seconds > 0 && m === 0) return "under 1 min";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min`;
}

export function ago(iso?: string) {
  if (!iso) return "never";
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 90) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Parent / teacher view: protected by its own code, shows each learner's time and results on this device. */
export function ParentDashboard() {
  const [open, setOpenState] = useState(isOpen);
  const unlock = () => {
    setOpen(true);
    setOpenState(true);
  };
  const lock = () => {
    setOpen(false);
    setOpenState(false);
  };
  return open ? <Reports onLock={lock} /> : <ParentLock onUnlock={unlock} />;
}

function ParentLock({ onUnlock }: { onUnlock: () => void }) {
  const setup = !hasParentPin();
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [error, setError] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (setup) {
      if (pin !== pin2) return setError("The two codes don't match.");
      setParentPin(pin);
      onUnlock();
    } else if (checkParentPin(pin)) onUnlock();
    else setError("That code doesn't match.");
  };
  const digits = (v: string) => v.replace(/\D/g, "").slice(0, 4);
  return (
    <div className="gate">
      <div className="gate-card">
        <div className="kente" />
        <p className="eyebrow">Parents &amp; teachers</p>
        <form onSubmit={submit}>
          <h1>{setup ? "Create a parent code" : "Parent / teacher view"}</h1>
          <p className="muted">
            {setup
              ? "Choose a 4-digit code that only grown-ups know. Learners can't open this page without it."
              : "Enter the parent code to see each learner's time and results."}
          </p>
          <label className="field">{setup ? "New parent code" : "Parent code"}
            <input autoFocus inputMode="numeric" type="password" maxLength={4} value={pin} onChange={(e) => { setPin(digits(e.target.value)); setError(""); }} />
          </label>
          {setup && (
            <label className="field">Type it again
              <input inputMode="numeric" type="password" maxLength={4} value={pin2} onChange={(e) => { setPin2(digits(e.target.value)); setError(""); }} />
            </label>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          {!setup && (
            <p className="muted small">
              Forgot it? The code is stored only in this browser. Clearing this site's data in the browser settings removes it,
              along with all profiles and progress on this device.
            </p>
          )}
          <div className="gate-actions">
            <a className="btn ghost" href="#">← Back to learners</a>
            <button className="btn primary big" disabled={pin.length !== 4 || (setup && pin2.length !== 4)}>
              {setup ? "Save code" : "Open"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Reports({ onLock }: { onLock: () => void }) {
  const { profiles } = useProfiles();
  const [selected, setSelected] = useState<string | null>(profiles[0]?.id ?? null);
  const learner = profiles.find((p) => p.id === selected) ?? profiles[0];

  return (
    <div className="parent">
      <header className="parent-top">
        <div>
          <p className="eyebrow">Roots Rising · Parent / teacher view</p>
          <h1>How everyone is doing</h1>
        </div>
        <div className="parent-top-actions">
          <a className="btn ghost" href="#">← Learners</a>
          <button className="btn primary" onClick={onLock}>🔒 Lock</button>
        </div>
      </header>
      <p className="muted parent-note">
        Progress is saved in this browser on this device. Time counts only while the app is on screen and the learner is
        tapping, scrolling, or watching or listening to a lesson. It stops after 2 idle minutes.
      </p>
      {profiles.length === 0 ? (
        <div className="panel"><p>No learners yet. Go back and add a learner profile first.</p></div>
      ) : (
        <>
          <Overview profiles={profiles} onPick={setSelected} selected={learner?.id} />
          {learner && <LearnerReport key={learner.id} learner={learner} />}
        </>
      )}
    </div>
  );
}

export function weekSeconds(s: State) {
  return lastNDays(7).reduce((sum, d) => sum + (s.days[dayKey(d)]?.seconds ?? 0), 0);
}

function Overview({ profiles, selected, onPick }: { profiles: Profile[]; selected?: string; onPick: (id: string) => void }) {
  return (
    <div className="overview" role="tablist" aria-label="Learners">
      {profiles.map((p) => {
        const s = readProgressFor(p.id);
        const done = LESSONS.filter((l) => lessonComplete(s, l.id)).length;
        return (
          <button key={p.id} role="tab" aria-selected={p.id === selected} className={`ov-card ${p.id === selected ? "on" : ""}`} onClick={() => onPick(p.id)}>
            <span className="avatar">{p.avatar}</span>
            <span className="ov-text">
              <b>{p.name}</b>
              <small>{fmtDuration(weekSeconds(s))} this week · {done}/8 lessons</small>
              <small>Last active {ago(s.lastActive)}</small>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export type ReportLearner = Pick<Profile, "id" | "name" | "avatar" | "age" | "level">;

/** One learner's report. Pass `state` for a learner whose progress comes from the family account. */
export function LearnerReport({ learner, state, settings }: { learner: ReportLearner; state?: State; settings?: ReactNode }) {
  const s = useMemo(() => state ?? readProgressFor(learner.id), [learner.id, state]);
  const today = s.days[dayKey(new Date())]?.seconds ?? 0;
  const week = weekSeconds(s);
  const total = Object.values(s.days).reduce((a, d) => a + d.seconds, 0);
  const activeDays30 = lastNDays(30).filter((d) => (s.days[dayKey(d)]?.seconds ?? 0) > 0).length;
  const done = LESSONS.filter((l) => lessonComplete(s, l.id)).length;
  const quizzes = s.quizLog;
  const avg = quizzes.length ? Math.round((quizzes.reduce((a, q) => a + q.score / q.total, 0) / quizzes.length) * 100) : null;
  const popPct = s.popAnswered ? Math.round((s.popRight / s.popAnswered) * 100) : null;
  const lvl = levelFor(s.xp);
  const [copied, setCopied] = useState<"" | "ok" | "show">("");

  const summary = [
    `Roots Rising report for ${learner.name} (${LEVEL_INFO[learner.level].name} level), ${new Date().toLocaleDateString()}`,
    `Time today: ${fmtDuration(today)} · Last 7 days: ${fmtDuration(week)} · All time: ${fmtDuration(total)}`,
    `Days active in the last 30: ${activeDays30} · Last active: ${ago(s.lastActive)}`,
    `Lessons completed: ${done} of 8 · Average quiz score: ${avg === null ? "no quizzes yet" : avg + "%"}`,
    `Primary sources examined: ${Object.keys(s.sources).length} of ${ALL_SOURCES.length}`,
    `Pop quizzes: ${s.popRight} of ${s.popAnswered} correct · XP ${s.xp} (Level ${lvl.index}, ${lvl.name})`,
    ...quizzes.slice(0, 5).map((q) => `- ${fmtDate(q.t)}: ${lessonById(q.lessonId)?.title ?? q.lessonId} quiz ${q.score}/${q.total}${q.missed.length ? `; missed: ${q.missed.join(" | ")}` : ""}`),
  ].join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied("ok");
    } catch {
      setCopied("show"); // clipboard blocked: show the text so it can be selected by hand
    }
  };

  return (
    <section className="report" aria-label={`Report for ${learner.name}`}>
      <div className="report-head">
        <h2>{learner.avatar} {learner.name} <span className="muted">· age {learner.age} · {LEVEL_INFO[learner.level].icon} {LEVEL_INFO[learner.level].name}</span></h2>
        <button className="btn ghost" onClick={copy}>{copied === "ok" ? "✓ Copied" : "Copy summary"}</button>
      </div>
      {copied === "show" && <textarea className="summary-text" readOnly value={summary} rows={8} onFocus={(e) => e.target.select()} />}

      <div className="stat-tiles">
        <Stat label="Today" value={fmtDuration(today)} />
        <Stat label="Last 7 days" value={fmtDuration(week)} />
        <Stat label="All time" value={fmtDuration(total)} />
        <Stat label="Days active (30 days)" value={String(activeDays30)} />
        <Stat label="Lessons completed" value={`${done} / 8`} />
        <Stat label="Average quiz score" value={avg === null ? "—" : `${avg}%`} />
        <Stat label="Sources examined" value={`${Object.keys(s.sources).length} / ${ALL_SOURCES.length}`} />
        <Stat label="Pop quizzes right" value={s.popAnswered ? `${s.popRight} / ${s.popAnswered} (${popPct}%)` : "—"} />
        <Stat label="XP & rank" value={`${s.xp} · ${lvl.name}`} sub={lvl.next ? `${lvl.next.xp - s.xp} XP to ${lvl.next.name}` : `Top rank of ${LEVELS.length}`} />
      </div>

      <MinutesChart s={s} />

      <div className="panel">
        <h3>Lessons</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Lesson</th><th>Video</th><th>Reading</th><th>Archive</th><th>Best quiz</th><th>Status</th></tr></thead>
            <tbody>
              {LESSONS.map((l) => {
                const p = s.lessons[l.id] ?? {};
                return (
                  <tr key={l.id}>
                    <td>{l.number}. {l.title}</td>
                    <td>{p.videoDone ? "✓ Watched" : "—"}</td>
                    <td>{p.readingDone ? "✓ Read" : "—"}</td>
                    <td className="num">{(SOURCES[l.id] ?? []).filter((x) => s.sources[x.id]).length}/{(SOURCES[l.id] ?? []).length}</td>
                    <td className="num">{p.best ? `${p.best.score}/${p.best.total}` : "—"}</td>
                    <td>{lessonComplete(s, l.id) ? "✅ Complete" : p.best && !p.passed ? "⚠️ Quiz not passed yet" : p.videoDone || p.readingDone ? "In progress" : "Not started"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <h3>Quiz history</h3>
        {quizzes.length === 0 ? (
          <p className="muted">No lesson quizzes taken yet.</p>
        ) : (
          <ul className="quiz-log">
            {quizzes.slice(0, 20).map((q, i) => (
              <li key={i}>
                <div className="ql-head">
                  <b>{lessonById(q.lessonId)?.title ?? q.lessonId}</b>
                  <span className={`score ${q.score === q.total ? "good" : ""}`}>{q.score}/{q.total}</span>
                </div>
                <small className="muted">{fmtDate(q.t)} · {LEVEL_INFO[q.level].name} level</small>
                {q.missed.length > 0 && (
                  <details>
                    <summary>Missed {q.missed.length} question{q.missed.length > 1 ? "s" : ""}: good things to talk about together</summary>
                    <ul>{q.missed.map((m, j) => <li key={j}>{m}</li>)}</ul>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="panel">
        <h3>Recent pop quizzes</h3>
        {s.popLog.length === 0 ? (
          <p className="muted">No pop quizzes answered yet. They appear at random after videos, readings and quizzes.</p>
        ) : (
          <ul className="pop-log">
            {s.popLog.slice(0, 15).map((p, i) => (
              <li key={i}>
                <span aria-label={p.correct ? "Correct" : "Incorrect"}>{p.correct ? "✅" : p.timedOut ? "⏱️" : "❌"}</span>
                <span>“{p.statement}” <small className="muted">· {fmtDate(p.t)}{p.timedOut ? " · ran out of time" : ""}</small></span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {Object.keys(s.journal).length > 0 && (
        <div className="panel">
          <h3>Written responses</h3>
          <ul className="quiz-log">
            {Object.entries(s.journal).map(([k, j]) => (
              <li key={k}>
                <b>{lessonById(k.split(":")[0])?.title}</b>
                <small className="muted"> · {fmtDate(j.t)}</small>
                <p className="muted small">{j.prompt}</p>
                <p className="journal-text">{j.text}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {settings ?? <LearnerSettings learner={learner as Profile} />}
    </section>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="stat-tile">
      <small>{label}</small>
      <b>{value}</b>
      {sub && <small className="muted">{sub}</small>}
    </div>
  );
}

/** Minutes of learning per day for the last 14 days: one series, so no legend. */
function MinutesChart({ s }: { s: State }) {
  const days = lastNDays(14).map((d) => ({
    key: dayKey(d),
    label: d.toLocaleDateString(undefined, { weekday: "short" }),
    date: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    minutes: Math.round((s.days[dayKey(d)]?.seconds ?? 0) / 60),
    visits: s.days[dayKey(d)]?.visits ?? 0,
  }));
  const max = Math.max(...days.map((d) => d.minutes));
  const step = [5, 10, 15, 30, 60, 120].find((st) => st * 4 >= max) ?? 120;
  const top = Math.max(step * Math.ceil(max / step), step);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const [table, setTable] = useState(false);
  const total = days.reduce((a, d) => a + d.minutes, 0);

  return (
    <div className="panel">
      <div className="chart-head">
        <h3>Minutes learning per day <span className="muted">· last 14 days, {total} min total</span></h3>
        <button className="link-btn" onClick={() => setTable(!table)}>{table ? "Show chart" : "Show as table"}</button>
      </div>
      {table ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Day</th><th className="num">Minutes</th><th className="num">Visits</th></tr></thead>
            <tbody>{days.map((d) => <tr key={d.key}><td>{d.label} {d.date}</td><td className="num">{d.minutes}</td><td className="num">{d.visits}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div className="mchart" role="img" aria-label={`Minutes per day for the last 14 days. ${total} minutes in total.`}>
          <div className="mchart-y">{ticks.slice().reverse().map((t) => <span key={t}>{t}</span>)}</div>
          <div className="mchart-plot">
            {ticks.map((t) => <div key={t} className="mchart-grid" style={{ bottom: `${(t / top) * 100}%` }} />)}
            <div className="mchart-cols">
              {days.map((d, i) => (
                <div key={d.key} className="mchart-col" tabIndex={0}>
                  {d.minutes > 0 && <div className="mchart-bar" style={{ height: `${(d.minutes / top) * 100}%` }} />}
                  <div className={`mchart-tip ${i > 9 ? "left" : ""}`} role="tooltip">
                    <b>{d.label}, {d.date}</b>
                    <span>{d.minutes} min · {d.visits} visit{d.visits === 1 ? "" : "s"}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div />
          <div className="mchart-x">{days.map((d, i) => <span key={d.key} className={i % 2 === 0 ? "alt" : ""}>{i === 13 ? "Today" : d.label.slice(0, 2)}</span>)}</div>
        </div>
      )}
    </div>
  );
}

function LearnerSettings({ learner }: { learner: Profile }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  return (
    <div className="panel">
      <h3>Settings for {learner.name}</h3>
      <div className="settings-row">
        <label className="field">Difficulty level
          <select value={learner.level} onChange={(e) => { updateProfile(learner.id, { level: e.target.value as LevelId }); setMsg("Level updated."); }}>
            {LEVEL_ORDER.map((id) => (
              <option key={id} value={id}>{LEVEL_INFO[id].icon} {LEVEL_INFO[id].name} ({LEVEL_INFO[id].ages})</option>
            ))}
          </select>
        </label>
        <form className="field" onSubmit={(e) => { e.preventDefault(); setLearnerPin(learner.id, code || undefined); setMsg(code ? "Secret code changed." : "Secret code removed."); setCode(""); }}>
          Learner's secret code {learner.pin ? "(set)" : "(none)"}
          <span className="inline-form">
            <input inputMode="numeric" type="password" maxLength={4} placeholder="4 digits, or blank for none" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))} />
            <button className="btn ghost" disabled={code.length !== 0 && code.length !== 4}>Save</button>
          </span>
        </form>
      </div>
      {msg && <p className="ok-msg" role="status">{msg}</p>}
    </div>
  );
}
