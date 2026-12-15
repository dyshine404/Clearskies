import { levelFor, useProgress } from "../progress";
import { signOut, useActiveProfile } from "../profiles";
import { LEVEL_INFO } from "../data";
import { useSyncState } from "../cloud";

const SYNC_TEXT = {
  idle: "Progress is saved to your account",
  saving: "Saving your progress…",
  saved: "Progress saved to your account",
  offline: "Offline: progress is kept on this device and will be saved when you reconnect",
};

export function Header() {
  const s = useProgress();
  const lvl = levelFor(s.xp);
  const me = useActiveProfile();
  const sync = useSyncState();
  return (
    <header className="header">
      <a href="#lessons" className="brand">
        <span className="brand-mark">RR</span>
        <span>
          <strong>Roots Rising</strong>
          <small>African American Studies</small>
        </span>
      </a>
      <nav className="nav">
        <a href="#lessons">Lessons</a>
        <a href="#rewards">Rewards</a>
        <a href="#sources">Sources</a>
      </nav>
      <a href="#rewards" className="hud" title="Your level and XP">
        <span className="hud-streak" title="Daily streak">🔥 {s.streak}</span>
        <span className="hud-level">
          Lv {lvl.index} · {lvl.name}
          <span className="bar"><span style={{ width: `${Math.round(lvl.pct * 100)}%` }} /></span>
        </span>
        <span className="hud-xp">{s.xp} XP</span>
      </a>
      {me && (
        <button className="who" onClick={signOut} title={me.cloud ? "Sign out" : "Switch learner"}>
          <span className="avatar sm">{me.avatar}</span>
          <span>
            <b>{me.name}</b>
            <small>
              {LEVEL_INFO[me.level].name} · {me.cloud ? "sign out" : "switch"}
              {me.cloud && <span className={`sync ${sync}`} title={SYNC_TEXT[sync]} aria-label={SYNC_TEXT[sync]}>{sync === "offline" ? " ⚠️" : " ☁️"}</span>}
            </small>
          </span>
        </button>
      )}
    </header>
  );
}
