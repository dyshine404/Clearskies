import { useEffect, useState } from "react";
import { Dashboard } from "./views/Dashboard";
import { LessonView } from "./views/LessonView";
import { QuizView } from "./views/QuizView";
import { Rewards } from "./views/Rewards";
import { About } from "./views/About";
import { Certificate } from "./views/Certificate";
import { PopQuiz, usePopQuizScheduler } from "./components/PopQuiz";
import { Toasts } from "./components/Toasts";
import { Header } from "./components/Header";
import { checkIn } from "./progress";
import { PopItem } from "./data";
import { ProfileGate } from "./views/ProfileGate";
import { useActiveProfile } from "./profiles";
import { ParentDashboard } from "./views/ParentDashboard";
import { useActivityTracker } from "./activity";
import { CloudParent } from "./views/CloudParent";
import { cloudEnabled, restoreLearnerSession } from "./cloud";

// An email link (confirm sign-up, reset password) returns with ?code=…: open the parent area to finish it.
if (cloudEnabled && /[?&]code=/.test(window.location.search) && !window.location.hash) window.location.hash = "parents";

/**
 * Routes are plain hashes (#lessons, #lesson-<id>, #quiz-<id>, #rewards, #sources, #certificate, #parents)
 * so the app works on any static host, including sandboxed embeds that only pass simple hashes.
 */
export function useRoute(): string[] {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => {
      setHash(window.location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const h = hash.replace(/^#/, "");
  const m = h.match(/^(lesson|quiz)-(.+)$/);
  if (m) return m[1] === "quiz" ? ["lesson", m[2], "quiz"] : ["lesson", m[2]];
  return [h];
}

export default function App() {
  const route = useRoute();
  const [pop, setPop] = useState<PopItem | null>(null);
  const parents = route[0] === "parents" || route[0] === "parents-device";
  const busy = parents || (route[0] === "lesson" && route[2] === "quiz");
  const me = useActiveProfile();
  const { milestone } = usePopQuizScheduler({ paused: busy || !!pop || !me, onFire: setPop });
  const page = route.join("/");

  // Learning time is not counted while a grown-up is looking at the parent view.
  useActivityTracker(parents ? undefined : me?.id);

  useEffect(() => {
    if (me) checkIn();
  }, [me]);

  // A family-account learner: check the saved session and pick up progress from other devices.
  useEffect(() => {
    void restoreLearnerSession();
  }, []);

  // Arriving on the lesson list or opening a lesson can (sometimes) set off a surprise quiz.
  useEffect(() => {
    if (!me || parents) return;
    if (route[0] === "lesson" && !route[2]) milestone("open", route[1]);
    else if (route[0] !== "lesson" && route[0] !== "sources" && route[0] !== "certificate") milestone("home");
  }, [page, me]); // eslint-disable-line react-hooks/exhaustive-deps

  if (route[0] === "parents") return cloudEnabled ? <CloudParent /> : <ParentDashboard />;
  if (route[0] === "parents-device") return <ParentDashboard />;
  if (!me) return <ProfileGate />;

  let view;
  if (route[0] === "lesson" && route[1] && route[2] === "quiz") view = <QuizView key={route[1]} id={route[1]} onDone={(id) => milestone("quiz", id)} />;
  else if (route[0] === "lesson" && route[1]) view = <LessonView id={route[1]} onMilestone={(id, kind) => milestone(kind, id)} />;
  else if (route[0] === "rewards") view = <Rewards />;
  else if (route[0] === "sources") view = <About />;
  else if (route[0] === "certificate") view = <Certificate />;
  else view = <Dashboard />;

  return (
    <>
      <Header />
      <main className="main">{view}</main>
      <footer className="footer">
        <div className="kente" />
        <p>
          Roots Rising · Content checked against the National Archives, Library of Congress, National Park Service,
          Smithsonian, and other reliable sources. <a href="#sources">Sources &amp; credits</a> · <a href="#parents">Parents &amp; teachers</a>
        </p>
      </footer>
      {pop && <PopQuiz item={pop} onClose={() => setPop(null)} />}
      <Toasts />
    </>
  );
}
