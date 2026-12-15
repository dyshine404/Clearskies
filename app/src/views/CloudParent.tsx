import { useCallback, useEffect, useMemo, useState } from "react";
import { LEVEL_INFO, LEVEL_ORDER, LESSONS, LevelId, levelForAge } from "../data";
import { AVATARS } from "../profiles";
import { lessonComplete, parseProgress } from "../progress";
import {
  CloudLearner, createLearner, deleteLearner, finishRecovery, listLearners, parentResetPassword, parentSetPassword,
  parentSignIn, parentSignOut, parentSignUp, setLearnerPassword, updateLearner, useParentAuth,
} from "../cloud";
import { LearnerReport, ago, fmtDuration, weekSeconds } from "./ParentDashboard";

/** The family account: parents and teachers sign in here to create learner accounts and follow their progress. */
export function CloudParent() {
  const auth = useParentAuth();
  if (!auth.ready) return <Shell><p className="muted">Loading…</p></Shell>;
  if (auth.recovering && auth.session) return <NewPassword />;
  if (!auth.session) return <ParentAuthForm />;
  return <Family email={auth.session.user.email ?? ""} />;
}

function Shell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="gate">
      <div className={`gate-card ${wide ? "wide" : ""}`}>
        <div className="kente" />
        <p className="eyebrow">Roots Rising · Family account</p>
        {children}
      </div>
    </div>
  );
}

const PARENT_MIN = 8;

function ParentAuthForm() {
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    if (mode === "up" && password !== password2) return setError("The two passwords don't match.");
    setBusy(true);
    if (mode === "in") {
      const err = await parentSignIn(email.trim(), password);
      if (err) setError(err);
    } else if (mode === "up") {
      const r = await parentSignUp(email.trim(), password);
      if (r.error) setError(r.error);
      else if (r.confirm) setNotice(`Almost done! We sent a confirmation link to ${email.trim()}. Open it, then come back here and sign in.`);
    } else {
      const err = await parentResetPassword(email.trim());
      if (err) setError(err);
      else setNotice(`If ${email.trim()} has a family account, a link to choose a new password is on its way.`);
    }
    setBusy(false);
  };

  const ok = /\S+@\S+\.\S+/.test(email) && (mode === "forgot" || password.length >= (mode === "up" ? PARENT_MIN : 1)) && (mode !== "up" || agree);
  return (
    <Shell>
      <div className="seg" role="tablist">
        <button role="tab" aria-selected={mode === "in"} className={mode === "in" ? "on" : ""} onClick={() => { setMode("in"); setError(""); setNotice(""); }}>Sign in</button>
        <button role="tab" aria-selected={mode === "up"} className={mode === "up" ? "on" : ""} onClick={() => { setMode("up"); setError(""); setNotice(""); }}>Create family account</button>
      </div>
      <form onSubmit={submit}>
        <h1>{mode === "in" ? "Parent & teacher sign in" : mode === "up" ? "Create a family account" : "Reset your password"}</h1>
        {mode === "up" && (
          <p className="muted">
            For parents, guardians and teachers. You'll create a username and password for each learner, and see their time,
            lessons, quiz results and written work from any device.
          </p>
        )}
        <label className="field">Email
          <input type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {mode !== "forgot" && (
          <label className="field">Password{mode === "up" && <small className="muted"> (at least {PARENT_MIN} characters)</small>}
            <input type="password" autoComplete={mode === "up" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
        )}
        {mode === "up" && (
          <>
            <label className="field">Type the password again
              <input type="password" autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} />
            </label>
            <label className="check">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span>I am a parent, guardian or teacher, and I will only create accounts for children in my care. Learner accounts store a nickname, age, avatar and learning progress, which only I can see.</span>
            </label>
          </>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        {notice && <p className="ok-msg" role="status">{notice}</p>}
        <div className="gate-actions">
          <a className="btn ghost" href="#">← Back</a>
          <button className="btn primary big" disabled={busy || !ok}>
            {busy ? "Please wait…" : mode === "in" ? "Sign in" : mode === "up" ? "Create account" : "Send reset link"}
          </button>
        </div>
        {mode === "in" && <p className="small"><button type="button" className="link-btn" onClick={() => { setMode("forgot"); setError(""); }}>Forgot your password?</button></p>}
        {mode === "forgot" && <p className="small"><button type="button" className="link-btn" onClick={() => setMode("in")}>← Back to sign in</button></p>}
      </form>
    </Shell>
  );
}

function NewPassword() {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <Shell>
      <form onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const err = await parentSetPassword(pw);
        setBusy(false);
        if (err) setError(err);
        else finishRecovery();
      }}>
        <h1>Choose a new password</h1>
        <label className="field">New password <small className="muted">(at least {PARENT_MIN} characters)</small>
          <input type="password" autoComplete="new-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="gate-actions">
          <button className="btn primary big" disabled={busy || pw.length < PARENT_MIN}>Save password</button>
        </div>
      </form>
    </Shell>
  );
}

/* ------------------------------------------------------------------ *
 * Signed in: the family
 * ------------------------------------------------------------------ */
function Family({ email }: { email: string }) {
  const [learners, setLearners] = useState<CloudLearner[] | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | "new" | null>(null);
  const [updated, setUpdated] = useState<Date | null>(null);

  const load = useCallback(async () => {
    const r = await listLearners();
    if (r.error) return setError(r.error);
    setError("");
    setLearners(r.learners!);
    setUpdated(new Date());
  }, []);
  useEffect(() => {
    void load();
    const iv = window.setInterval(() => document.visibilityState === "visible" && void load(), 60_000);
    return () => window.clearInterval(iv);
  }, [load]);

  const current = learners?.find((l) => l.id === selected) ?? (selected === "new" ? null : learners?.[0]);
  const showNew = selected === "new" || (learners !== null && learners.length === 0);

  return (
    <div className="parent">
      <header className="parent-top">
        <div>
          <p className="eyebrow">Roots Rising · Family account</p>
          <h1>How everyone is doing</h1>
          <p className="muted small">Signed in as {email}</p>
        </div>
        <div className="parent-top-actions">
          <button className="btn ghost" onClick={() => void load()} title={updated ? `Updated ${updated.toLocaleTimeString()}` : ""}>↻ Refresh</button>
          <a className="btn ghost" href="#">← Learner sign-in</a>
          <button className="btn primary" onClick={() => void parentSignOut()}>Sign out</button>
        </div>
      </header>
      <p className="muted parent-note">
        Learners' progress is saved to this account, so you can check it from your own phone or computer. Time counts only while
        the app is on screen and the learner is tapping, scrolling, or watching or listening to a lesson.
        {" "}<a href="#parents-device">Profiles saved only on this device →</a>
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {learners === null && !error && <p className="muted">Loading learners…</p>}

      {learners && (
        <div className="overview" role="tablist" aria-label="Learners">
          {learners.map((l) => {
            const s = parseProgress(l.progress);
            const done = LESSONS.filter((x) => lessonComplete(s, x.id)).length;
            const on = !showNew && current?.id === l.id;
            return (
              <button key={l.id} role="tab" aria-selected={on} className={`ov-card ${on ? "on" : ""}`} onClick={() => setSelected(l.id)}>
                <span className="avatar">{l.avatar}</span>
                <span className="ov-text">
                  <b>{l.display_name}</b>
                  <small>{fmtDuration(weekSeconds(s))} this week · {done}/8 lessons</small>
                  <small>Last active {ago(s.lastActive)}</small>
                </span>
              </button>
            );
          })}
          <button role="tab" aria-selected={showNew} className={`ov-card add ${showNew ? "on" : ""}`} onClick={() => setSelected("new")}>
            <span className="avatar">＋</span>
            <span className="ov-text"><b>Add a learner</b><small>Create a username and password</small></span>
          </button>
        </div>
      )}

      {learners && showNew && <NewLearner onCreated={async (username) => { await load(); setSelected(null); setCreatedNote(username); }} />}
      {learners && !showNew && current && <CloudReport key={current.id} learner={current} onChanged={load} />}
    </div>
  );
}

// A small note shown after a learner is created (kept outside React state so it survives the reload of the list).
let createdNote = "";
const setCreatedNote = (u: string) => (createdNote = u);

function CloudReport({ learner, onChanged }: { learner: CloudLearner; onChanged: () => Promise<void> }) {
  const state = useMemo(() => parseProgress(learner.progress), [learner.progress]);
  const [note] = useState(() => {
    const n = createdNote === learner.username ? createdNote : "";
    createdNote = "";
    return n;
  });
  return (
    <>
      {note && (
        <div className="panel created">
          <h3>✅ {learner.display_name}'s account is ready</h3>
          <p>
            On the sign-in screen, {learner.display_name} enters the username <b className="mono">{learner.username}</b> and
            the password you chose. Write them down somewhere safe; you can reset the password here any time.
          </p>
        </div>
      )}
      <LearnerReport
        learner={{ id: learner.id, name: learner.display_name, avatar: learner.avatar, age: learner.age, level: learner.level }}
        state={state}
        settings={<CloudSettings learner={learner} onChanged={onChanged} />}
      />
    </>
  );
}

function CloudSettings({ learner, onChanged }: { learner: CloudLearner; onChanged: () => Promise<void> }) {
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [pw, setPw] = useState("");
  const [confirmDelete, setConfirmDelete] = useState("");
  const [deleting, setDeleting] = useState(false);
  const done = async (e: string | null, ok: string) => {
    setErr(e ?? "");
    setMsg(e ? "" : ok);
    if (!e) await onChanged();
  };
  return (
    <div className="panel">
      <h3>Settings for {learner.display_name}</h3>
      <p className="muted small">Signs in with the username <b className="mono">{learner.username}</b>.</p>
      <div className="settings-row">
        <label className="field">Difficulty level
          <select value={learner.level} onChange={async (e) => done(await updateLearner(learner.id, { level: e.target.value as LevelId }), "Level updated. It applies the next time they open the app.")}>
            {LEVEL_ORDER.map((id) => <option key={id} value={id}>{LEVEL_INFO[id].icon} {LEVEL_INFO[id].name} ({LEVEL_INFO[id].ages})</option>)}
          </select>
        </label>
        <label className="field">Age
          <select value={learner.age} onChange={async (e) => done(await updateLearner(learner.id, { age: Number(e.target.value) }), "Age updated.")}>
            {Array.from({ length: 13 }, (_, i) => i + 6).map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <form className="field" onSubmit={async (e) => { e.preventDefault(); const r = await setLearnerPassword(learner.id, pw); setPw(""); await done(r, "Password changed. They'll need the new password on every device."); }}>
          New password for {learner.display_name}
          <span className="inline-form">
            <input type="text" autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 6 characters" />
            <button className="btn ghost" disabled={pw.length < 6}>Change</button>
          </span>
        </form>
      </div>
      {msg && <p className="ok-msg" role="status">{msg}</p>}
      {err && <p className="form-error" role="alert">{err}</p>}
      <details className="danger">
        <summary>Delete this learner</summary>
        <p>This permanently deletes {learner.display_name}'s account and all their progress. Type <b className="mono">{learner.username}</b> to confirm.</p>
        <span className="inline-form">
          <input value={confirmDelete} onChange={(e) => setConfirmDelete(e.target.value)} aria-label="Type the username to confirm" />
          <button className="btn primary" disabled={confirmDelete !== learner.username || deleting} onClick={async () => { setDeleting(true); await done(await deleteLearner(learner.id), "Learner deleted."); setDeleting(false); }}>Delete forever</button>
        </span>
      </details>
    </div>
  );
}

const suggestUsername = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 14);

function NewLearner({ onCreated }: { onCreated: (username: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [touched, setTouched] = useState(false);
  const [age, setAge] = useState(10);
  const [level, setLevel] = useState<LevelId>(levelForAge(10));
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const user = (touched ? username : suggestUsername(name)).toLowerCase();
  const userOk = /^[a-z0-9_]{3,20}$/.test(user);
  const ok = name.trim() && userOk && password.length >= 6;

  return (
    <form className="panel new-learner" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true);
      const err = await createLearner({ username: user, password, name: name.trim(), avatar, age, level });
      setBusy(false);
      if (err) setError(err);
      else await onCreated(user);
    }}>
      <h3>Add a learner</h3>
      <p className="muted small">Use a first name or nickname. Learners never need an email address.</p>
      <div className="settings-row">
        <label className="field">First name or nickname
          <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="e.g. Maya" />
        </label>
        <label className="field">Username <small className="muted">(what they type to sign in)</small>
          <input value={user} maxLength={20} autoCapitalize="none" spellCheck={false} onChange={(e) => { setTouched(true); setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "")); }} placeholder="e.g. maya7" />
          {!userOk && user && <small className="form-error">3 to 20 lowercase letters, numbers or _</small>}
        </label>
        <label className="field">Password <small className="muted">(at least 6 characters)</small>
          <input type="text" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Something easy for them to remember" />
        </label>
      </div>
      <div className="settings-row">
        <label className="field">Age
          <select value={age} onChange={(e) => { const a = Number(e.target.value); setAge(a); setLevel(levelForAge(a)); }}>
            {Array.from({ length: 13 }, (_, i) => i + 6).map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <label className="field">Level
          <select value={level} onChange={(e) => setLevel(e.target.value as LevelId)}>
            {LEVEL_ORDER.map((id) => <option key={id} value={id}>{LEVEL_INFO[id].icon} {LEVEL_INFO[id].name} ({LEVEL_INFO[id].ages})</option>)}
          </select>
        </label>
      </div>
      <p className="level-preview">{LEVEL_INFO[level].icon} <b>{LEVEL_INFO[level].name}</b>: {LEVEL_INFO[level].blurb}</p>
      <div className="field">Avatar
        <div className="avatar-picker">
          {AVATARS.map((a) => (
            <button type="button" key={a} className={a === avatar ? "on" : ""} onClick={() => setAvatar(a)} aria-label={`Avatar ${a}`} aria-pressed={a === avatar}>{a}</button>
          ))}
        </div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="gate-actions">
        <button className="btn primary big" disabled={!ok || busy}>{busy ? "Creating…" : "Create account"}</button>
      </div>
    </form>
  );
}
