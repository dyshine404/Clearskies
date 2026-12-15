import { CREDITS, LESSONS } from "../data";
import { useState } from "react";
import { resetProgress } from "../progress";
import { LEVEL_INFO, LEVEL_ORDER } from "../data";
import { deleteProfile, updateProfile, useActiveProfile } from "../profiles";

export function About() {
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const me = useActiveProfile()!;
  return (
    <div className="page about">
      <p className="eyebrow">About this app</p>
      <h1>Sources, accuracy &amp; credits</h1>
      <section>
        <h2>Our accuracy commitment</h2>
        <p>
          Every lesson, quiz question, and pop quiz was written from reliable sources: the National Archives, Library of Congress,
          National Park Service, Smithsonian museums, U.S. Senate and House historians, university research centers,
          and encyclopedias such as Britannica. Then it was independently fact-checked claim by claim.
          Where historians disagree or numbers are estimates (for example, slave-trade totals or the Tulsa death toll),
          the lessons say so. The app also corrects popular myths, such as the claim that Harriet Tubman rescued 300 people.
        </p>
        <p>History is always being researched. If you spot an error, please report it so it can be checked and fixed.</p>
      </section>
      <section>
        <h2>Sources by lesson</h2>
        {LESSONS.map((l) => (
          <div key={l.id} className="src-block">
            <h3>Lesson {l.number}: {l.title}</h3>
            <ul>
              {l.sources.map((s) => (
                <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> <span className="muted">· {s.publisher}</span></li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <section>
        <h2>Image credits</h2>
        <p className="muted">Historical images in the videos come from the Library of Congress and are marked “No known restrictions on publication” or are U.S. government works.</p>
        <ul>
          {Object.entries(CREDITS).map(([k, c]) => (
            <li key={k}><a href={c.url} target="_blank" rel="noreferrer">{c.caption}</a> <span className="muted">· {c.rights}</span></li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Voices &amp; video</h2>
        <p>
          Narration was generated with <a href="https://huggingface.co/hexgrad/Kokoro-82M" target="_blank" rel="noreferrer">Kokoro-82M</a>,
          a free, open-weight neural text-to-speech model (Apache 2.0 license). Videos were made in code with{" "}
          <a href="https://www.remotion.dev" target="_blank" rel="noreferrer">Remotion</a>.
        </p>
      </section>
      <section>
        <h2>Learner profile &amp; difficulty</h2>
        <p>
          Signed in as {me.avatar} <b>{me.name}</b>, age {me.age}. The level is set from the learner's age when the
          profile is created. {me.cloud ? "Your parent or teacher can change it in the family account." : "A parent or teacher can change it here at any time."}
        </p>
        {me.cloud ? (
          <p className="level-preview">{LEVEL_INFO[me.level].icon} <b>{LEVEL_INFO[me.level].name}</b> level ({LEVEL_INFO[me.level].ages}). {LEVEL_INFO[me.level].blurb}</p>
        ) : (
        <div className="level-choices">
          {LEVEL_ORDER.map((l) => (
            <button key={l} className={`level-choice ${me.level === l ? "on" : ""}`} onClick={() => updateProfile(me.id, { level: l })} aria-pressed={me.level === l}>
              <b>{LEVEL_INFO[l].icon} {LEVEL_INFO[l].name}</b>
              <small>{LEVEL_INFO[l].ages}</small>
              <span>{LEVEL_INFO[l].blurb}</span>
            </button>
          ))}
        </div>
        )}
      </section>
      {me.cloud ? (
        <section>
          <h2>Your account</h2>
          <p>
            You're signed in as <b>{me.username}</b>. Your progress is saved to your family account, so you can sign in on any
            device and pick up where you left off. Your parent or teacher can see your progress, but nobody else can.
          </p>
        </section>
      ) : (
      <section>
        <h2>Your data</h2>
        <p>Profiles and progress are saved only in this browser, on this device. Nothing is sent to a server, so a learner's progress does not follow them to another device.</p>
        {!confirming ? (
          <button className="btn ghost" onClick={() => setConfirming(true)}>Reset my progress</button>
        ) : (
          <p>
            Erase all XP, badges, and progress?{" "}
            <button className="btn primary" onClick={() => { resetProgress(); setConfirming(false); }}>Yes, reset</button>{" "}
            <button className="btn ghost" onClick={() => setConfirming(false)}>Cancel</button>
          </p>
        )}{" "}
        {!removing ? (
          <button className="btn ghost" onClick={() => setRemoving(true)}>Delete this profile</button>
        ) : (
          <p>
            Delete {me.name}'s profile and all its progress?{" "}
            <button className="btn primary" onClick={() => deleteProfile(me.id)}>Yes, delete</button>{" "}
            <button className="btn ghost" onClick={() => setRemoving(false)}>Cancel</button>
          </p>
        )}
      </section>
      )}
    </div>
  );
}
