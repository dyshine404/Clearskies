import { BADGES, LEVELS, levelFor, sealFor, useProgress, lessonComplete } from "../progress";
import { LESSONS } from "../data";

export function Rewards() {
  const s = useProgress();
  const lvl = levelFor(s.xp);
  const earned = BADGES.filter((b) => s.badges[b.id]).length;
  return (
    <div className="page rewards">
      <p className="eyebrow">Your rewards</p>
      <h1>Level {lvl.index}: {lvl.name}</h1>
      <div className="level-bar wide">
        <div><span style={{ width: `${Math.round(lvl.pct * 100)}%` }} /></div>
        <small>{s.xp} XP · {lvl.next ? `${lvl.next.xp - s.xp} XP to ${lvl.next.name}` : "Top level reached!"}</small>
      </div>

      <h2 className="section-title">Level ladder</h2>
      <ol className="ladder">
        {LEVELS.map((l, i) => (
          <li key={l.name} className={s.xp >= l.xp ? "on" : ""}>
            <span className="rung">{i + 1}</span>
            <b>{l.name}</b>
            <small>{l.xp} XP</small>
          </li>
        ))}
      </ol>

      <h2 className="section-title">Era Seals</h2>
      <div className="seals">
        {LESSONS.map((l) => {
          const on = !!s.badges[sealFor(l.id)] || lessonComplete(s, l.id);
          return (
            <a key={l.id} href={`#/lesson/${l.id}`} className={`seal-card ${on ? "on" : ""}`} style={{ ["--accent" as string]: l.color }}>
              <span className="seal-icon">{on ? "★" : l.number}</span>
              <small>{l.title}</small>
            </a>
          );
        })}
      </div>

      <h2 className="section-title">Badges ({earned}/{BADGES.length})</h2>
      <div className="badges">
        {BADGES.map((b) => (
          <div key={b.id} className={`badge ${s.badges[b.id] ? "on" : ""}`}>
            <span className="badge-icon">{s.badges[b.id] ? b.icon : "🔒"}</span>
            <b>{b.name}</b>
            <small>{b.desc}</small>
          </div>
        ))}
      </div>

      <div className="stats-row">
        <div><b>{s.popRight}</b><small>pop quizzes right</small></div>
        <div><b>{s.popAnswered}</b><small>pop quizzes taken</small></div>
        <div><b>🔥 {s.streak}</b><small>day streak</small></div>
      </div>

      {s.log.length > 0 && (
        <>
          <h2 className="section-title">Recent activity</h2>
          <ul className="log">
            {s.log.slice(0, 12).map((e, i) => (
              <li key={i}><span>{e.text}</span><b>+{e.xp} XP</b></li>
            ))}
          </ul>
        </>
      )}
      {s.badges["graduate"] && <p><a className="btn primary big" href="#/certificate">🎓 View your certificate</a></p>}
    </div>
  );
}
