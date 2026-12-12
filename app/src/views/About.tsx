import { CREDITS, LESSONS } from "../data";
import { useState } from "react";
import { resetProgress } from "../progress";

export function About() {
  const [confirming, setConfirming] = useState(false);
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
        <h2>Your data</h2>
        <p>Your progress is saved only in this browser (localStorage). Nothing is sent to a server.</p>
        {!confirming ? (
          <button className="btn ghost" onClick={() => setConfirming(true)}>Reset my progress</button>
        ) : (
          <p>
            Erase all XP, badges, and progress?{" "}
            <button className="btn primary" onClick={() => { resetProgress(); setConfirming(false); }}>Yes, reset</button>{" "}
            <button className="btn ghost" onClick={() => setConfirming(false)}>Cancel</button>
          </p>
        )}
      </section>
    </div>
  );
}
