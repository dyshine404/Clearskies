import { useState } from "react";
import { LEVEL_INFO, levelForAge } from "../data";
import { AVATARS, Profile, checkPin, createProfile, signIn, useProfiles } from "../profiles";
import { cloudEnabled, learnerSignIn } from "../cloud";

/** The sign-in screen: family-account sign-in when it is set up, otherwise profiles saved on this device. */
export function ProfileGate() {
  const [local, setLocal] = useState(false);
  if (!cloudEnabled || local) return <LocalGate onBack={cloudEnabled ? () => setLocal(false) : undefined} />;
  return <CloudGate onLocal={() => setLocal(true)} />;
}

function CloudGate({ onLocal }: { onLocal: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const err = await learnerSignIn(username, password);
    setBusy(false);
    if (err) setError(err);
  };
  return (
    <div className="gate">
      <div className="gate-card">
        <div className="kente" />
        <p className="eyebrow">Roots Rising · African American Studies</p>
        <form onSubmit={submit}>
          <h1>Welcome! Sign in to learn</h1>
          <label className="field">Username
            <input autoFocus autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} />
          </label>
          <label className="field">Password
            <span className="pw-row">
              <input type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="link-btn" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
            </span>
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="gate-actions">
            <button className="btn primary big" disabled={busy || !username.trim() || !password}>{busy ? "Signing in…" : "Sign in"}</button>
          </div>
          <p className="muted small">No account yet? A parent or teacher creates one for you in the family account.</p>
        </form>
        <div className="gate-links">
          <a href="#parents">👪 Parents &amp; teachers: sign in or create a family account</a>
          <button className="link-btn" onClick={onLocal}>Use without an account (saved on this device only)</button>
        </div>
      </div>
    </div>
  );
}

/** "Who's learning today?" Each learner picks their profile (and enters their secret code if they set one). */
function LocalGate({ onBack }: { onBack?: () => void }) {
  const { profiles } = useProfiles();
  const [mode, setMode] = useState<"pick" | "new">(profiles.length ? "pick" : "new");
  const [unlock, setUnlock] = useState<Profile | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  const choose = (p: Profile) => {
    if (!p.pin) return signIn(p.id);
    setUnlock(p);
    setPin("");
    setError("");
  };
  const tryUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlock && checkPin(unlock, pin)) signIn(unlock.id);
    else setError("That code doesn't match. Try again.");
  };

  return (
    <div className="gate">
      <div className="gate-card">
        <div className="kente" />
        <p className="eyebrow">Roots Rising · African American Studies</p>
        {unlock ? (
          <form onSubmit={tryUnlock}>
            <h1>{unlock.avatar} Hi, {unlock.name}!</h1>
            <label className="field">Enter your 4-digit secret code
              <input autoFocus inputMode="numeric" type="password" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="gate-actions">
              <button type="button" className="btn ghost" onClick={() => setUnlock(null)}>← Back</button>
              <button className="btn primary big" disabled={pin.length !== 4}>Let's go</button>
            </div>
          </form>
        ) : mode === "pick" ? (
          <>
            <h1>Who's learning today?</h1>
            <div className="profile-grid">
              {profiles.map((p) => (
                <button key={p.id} className="profile-tile" onClick={() => choose(p)}>
                  <span className="avatar">{p.avatar}</span>
                  <b>{p.name}</b>
                  <small>{LEVEL_INFO[p.level].icon} {LEVEL_INFO[p.level].name}{p.pin ? " · 🔒" : ""}</small>
                </button>
              ))}
              <button className="profile-tile add" onClick={() => setMode("new")}>
                <span className="avatar">＋</span>
                <b>New learner</b>
                <small>Add a profile</small>
              </button>
            </div>
          </>
        ) : (
          <NewProfile onCancel={profiles.length ? () => setMode("pick") : undefined} />
        )}
        {!unlock && (
          <p className="gate-parent">
            <a href={cloudEnabled ? "#parents-device" : "#parents"}>👪 Parents &amp; teachers: see progress and time</a>
            {onBack && <> · <button className="link-btn" onClick={onBack}>Sign in with an account instead</button></>}
          </p>
        )}
      </div>
    </div>
  );
}

function NewProfile({ onCancel }: { onCancel?: () => void }) {
  const [name, setName] = useState("");
  const [age, setAge] = useState(10);
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [pin, setPin] = useState("");
  const level = LEVEL_INFO[levelForAge(age)];
  const ok = name.trim().length > 0 && (pin.length === 0 || pin.length === 4);

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ok) createProfile({ name, age, avatar, pin: pin || undefined }); }}>
      <h1>Create your learner profile</h1>
      <label className="field">First name or nickname
        <input autoFocus value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="e.g. Maya" />
      </label>
      <label className="field">How old are you?
        <select value={age} onChange={(e) => setAge(Number(e.target.value))}>
          {Array.from({ length: 13 }, (_, i) => i + 6).map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </label>
      <p className="level-preview">{level.icon} <b>{level.name}</b> level ({level.ages}). {level.blurb}</p>
      <div className="field">Pick your avatar
        <div className="avatar-picker">
          {AVATARS.map((a) => (
            <button type="button" key={a} className={a === avatar ? "on" : ""} onClick={() => setAvatar(a)} aria-label={`Avatar ${a}`} aria-pressed={a === avatar}>{a}</button>
          ))}
        </div>
      </div>
      <label className="field">Secret code (optional, 4 digits)
        <input inputMode="numeric" type="password" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="Leave empty for no code" />
      </label>
      <p className="muted small">Profiles and progress stay on this device. Use a first name or nickname only.</p>
      <div className="gate-actions">
        {onCancel && <button type="button" className="btn ghost" onClick={onCancel}>← Back</button>}
        <button className="btn primary big" disabled={!ok}>Start learning</button>
      </div>
    </form>
  );
}
