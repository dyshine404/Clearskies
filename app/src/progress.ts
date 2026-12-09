import { useSyncExternalStore } from "react";
import { LESSONS, POP_POOL } from "./data";

/* ------------------------------------------------------------------ *
 * Reward rules (all XP values in one place)
 * ------------------------------------------------------------------ */
export const XP = {
  video: 50, // finish a lesson video
  reading: 20, // finish a lesson reading
  quizCorrect: 10, // per correct answer, first time each question is answered correctly
  quizPerfect: 25, // bonus for a 5/5 quiz (once per lesson)
  popCorrect: 15, // per pop-quiz statement, first time correct
  popFast: 5, // bonus for answering a pop quiz correctly within 5 seconds
  dailyStreak: 10, // first visit of each day
};

export const LEVELS = [
  { xp: 0, name: "Seeker" },
  { xp: 100, name: "Learner" },
  { xp: 250, name: "Storyteller" },
  { xp: 450, name: "Scholar" },
  { xp: 700, name: "Griot" },
  { xp: 1000, name: "Historian" },
  { xp: 1300, name: "Keeper of Memory" },
  { xp: 1600, name: "Elder" },
];

export const PASS_SCORE = 4; // of 5

export type LessonProgress = {
  videoDone?: boolean;
  readingDone?: boolean;
  bestScore?: number; // 0-5
  correctQs?: number[]; // question indexes ever answered correctly
  perfectBonus?: boolean;
};

export type State = {
  name: string;
  xp: number;
  lessons: Record<string, LessonProgress>;
  popCorrect: string[]; // ids of pop questions answered correctly (for XP once)
  popAnswered: number; // total pop quizzes answered
  popRight: number; // total correct (including repeats)
  fastPops: number;
  badges: Record<string, string>; // badge id -> ISO date earned
  streak: number;
  lastVisit?: string; // YYYY-MM-DD
  log: { t: string; text: string; xp: number }[];
};

const KEY = "roots-rising-progress-v1";
const fresh = (): State => ({
  name: "", xp: 0, lessons: {}, popCorrect: [], popAnswered: 0, popRight: 0, fastPops: 0, badges: {}, streak: 0, log: [],
});

let state: State = load();
const listeners = new Set<() => void>();
type Toast = { id: number; title: string; body: string; kind: "xp" | "badge" | "level" };
let toasts: Toast[] = [];
const toastListeners = new Set<() => void>();
let toastId = 0;

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...JSON.parse(raw) };
  } catch {
    /* ignore corrupt storage */
  }
  return fresh();
}

function commit(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage may be unavailable (private mode) */
  }
  listeners.forEach((l) => l());
}

export function useProgress(): State {
  return useSyncExternalStore((cb) => (listeners.add(cb), () => listeners.delete(cb)), () => state);
}

export function useToasts(): Toast[] {
  return useSyncExternalStore((cb) => (toastListeners.add(cb), () => toastListeners.delete(cb)), () => toasts);
}

function toast(t: Omit<Toast, "id">) {
  const id = ++toastId;
  toasts = [...toasts, { ...t, id }];
  toastListeners.forEach((l) => l());
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== id);
    toastListeners.forEach((l) => l());
  }, 4200);
}

export function levelFor(xp: number) {
  let idx = 0;
  LEVELS.forEach((l, i) => {
    if (xp >= l.xp) idx = i;
  });
  const cur = LEVELS[idx];
  const next = LEVELS[idx + 1];
  const pct = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
  return { index: idx + 1, name: cur.name, next, pct };
}

/* ------------------------------------------------------------------ *
 * Badges
 * ------------------------------------------------------------------ */
export type Badge = { id: string; name: string; icon: string; desc: string; test: (s: State) => boolean };

const lp = (s: State, id: string) => s.lessons[id] ?? {};
const lessonComplete = (s: State, id: string) => {
  const p = lp(s, id);
  return !!p.videoDone && !!p.readingDone && (p.bestScore ?? 0) >= PASS_SCORE;
};

export const BADGES: Badge[] = [
  { id: "first-steps", name: "First Steps", icon: "👣", desc: "Watch your first lesson video.", test: (s) => LESSONS.some((l) => lp(s, l.id).videoDone) },
  { id: "first-quiz", name: "Quiz Taker", icon: "✏️", desc: "Pass your first lesson quiz.", test: (s) => LESSONS.some((l) => (lp(s, l.id).bestScore ?? 0) >= PASS_SCORE) },
  { id: "perfect", name: "Perfect Score", icon: "💯", desc: "Get 5 out of 5 on any quiz.", test: (s) => LESSONS.some((l) => lp(s, l.id).bestScore === 5) },
  { id: "bookworm", name: "Bookworm", icon: "📚", desc: "Finish every reading.", test: (s) => LESSONS.every((l) => lp(s, l.id).readingDone) },
  { id: "cinephile", name: "Documentarian", icon: "🎬", desc: "Watch every lesson video.", test: (s) => LESSONS.every((l) => lp(s, l.id).videoDone) },
  { id: "pop-5", name: "Pop Quiz Pro", icon: "⚡", desc: "Answer 5 pop quizzes correctly.", test: (s) => s.popRight >= 5 },
  { id: "pop-15", name: "Quick Thinker", icon: "🧠", desc: "Answer 15 pop quizzes correctly.", test: (s) => s.popRight >= 15 },
  { id: "lightning", name: "Lightning Round", icon: "🌩️", desc: "Answer a pop quiz correctly in under 5 seconds.", test: (s) => s.fastPops >= 1 },
  { id: "myth-buster", name: "Myth Buster", icon: "🔍", desc: "Correctly spot the Harriet Tubman myth in a pop quiz.", test: (s) => s.popCorrect.includes("resistance:1") },
  { id: "streak-3", name: "On a Roll", icon: "🔥", desc: "Study 3 days in a row.", test: (s) => s.streak >= 3 },
  { id: "streak-7", name: "Dedicated", icon: "🏅", desc: "Study 7 days in a row.", test: (s) => s.streak >= 7 },
  { id: "halfway", name: "Halfway There", icon: "🧭", desc: "Complete 4 full lessons.", test: (s) => LESSONS.filter((l) => lessonComplete(s, l.id)).length >= 4 },
  { id: "master", name: "Master Quizzer", icon: "🏆", desc: "Get 5 out of 5 on every quiz.", test: (s) => LESSONS.every((l) => lp(s, l.id).bestScore === 5) },
  { id: "graduate", name: "Roots Rising Graduate", icon: "🎓", desc: "Complete all 8 lessons. Unlocks your certificate!", test: (s) => LESSONS.every((l) => lessonComplete(s, l.id)) },
];

/** Era seals: one per lesson, earned by completing video + reading + passing quiz. */
export const sealFor = (id: string) => `seal:${id}`;
export { lessonComplete };

/* ------------------------------------------------------------------ *
 * Mutations
 * ------------------------------------------------------------------ */
function award(s: State, xp: number, text: string): State {
  if (xp <= 0) return s;
  toast({ kind: "xp", title: `+${xp} XP`, body: text });
  return { ...s, xp: s.xp + xp, log: [{ t: new Date().toISOString(), text, xp }, ...s.log].slice(0, 60) };
}

function settle(prev: State, next: State) {
  // level ups
  const a = levelFor(prev.xp);
  const b = levelFor(next.xp);
  if (b.index > a.index) toast({ kind: "level", title: `Level ${b.index}: ${b.name}!`, body: "You leveled up. Keep going!" });
  // badges + seals
  const badges = { ...next.badges };
  const now = new Date().toISOString();
  for (const badge of BADGES) {
    if (!badges[badge.id] && badge.test(next)) {
      badges[badge.id] = now;
      toast({ kind: "badge", title: `${badge.icon} Badge earned: ${badge.name}`, body: badge.desc });
    }
  }
  for (const l of LESSONS) {
    const id = sealFor(l.id);
    if (!badges[id] && lessonComplete(next, l.id)) {
      badges[id] = now;
      toast({ kind: "badge", title: `Era Seal earned: Lesson ${l.number}`, body: l.title });
    }
  }
  commit({ ...next, badges });
}

function update(fn: (s: State) => State) {
  const prev = state;
  settle(prev, fn(prev));
}

const setLesson = (s: State, id: string, patch: Partial<LessonProgress>): State => ({
  ...s,
  lessons: { ...s.lessons, [id]: { ...s.lessons[id], ...patch } },
});

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

export function checkIn() {
  const t = today();
  if (state.lastVisit === t) return;
  update((s) => {
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const streak = s.lastVisit === y.toLocaleDateString("en-CA") ? s.streak + 1 : 1;
    const next = { ...s, lastVisit: t, streak };
    return award(next, XP.dailyStreak, streak > 1 ? `Daily streak: day ${streak}` : "Welcome! Daily check-in");
  });
}

export function completeVideo(id: string) {
  if (lp(state, id).videoDone) return;
  update((s) => award(setLesson(s, id, { videoDone: true }), XP.video, "Watched a lesson video"));
}

export function completeReading(id: string) {
  if (lp(state, id).readingDone) return;
  update((s) => award(setLesson(s, id, { readingDone: true }), XP.reading, "Finished a reading"));
}

export function submitQuiz(id: string, correctIdx: number[]) {
  update((s) => {
    const p = lp(s, id);
    const prevCorrect = new Set(p.correctQs ?? []);
    const newly = correctIdx.filter((i) => !prevCorrect.has(i));
    const score = correctIdx.length;
    let next = setLesson(s, id, {
      bestScore: Math.max(p.bestScore ?? 0, score),
      correctQs: [...new Set([...prevCorrect, ...correctIdx])],
    });
    next = award(next, newly.length * XP.quizCorrect, `${newly.length} new correct answer${newly.length === 1 ? "" : "s"}`);
    if (score === 5 && !p.perfectBonus) {
      next = setLesson(next, id, { perfectBonus: true });
      next = award(next, XP.quizPerfect, "Perfect quiz bonus!");
    }
    return next;
  });
}

export function answerPop(popId: string, correct: boolean, seconds: number) {
  update((s) => {
    let next: State = { ...s, popAnswered: s.popAnswered + 1, popRight: s.popRight + (correct ? 1 : 0) };
    if (!correct) return next;
    if (!s.popCorrect.includes(popId)) {
      next = { ...next, popCorrect: [...s.popCorrect, popId] };
      next = award(next, XP.popCorrect, "Pop quiz correct!");
    }
    if (seconds < 5) {
      next = { ...next, fastPops: s.fastPops + 1 };
      next = award(next, XP.popFast, "Lightning-fast answer");
    }
    return next;
  });
}

export function setName(name: string) {
  commit({ ...state, name });
}

export function resetProgress() {
  commit(fresh());
}

/** Choose a pop quiz: prefer lessons the learner has started and questions not yet answered correctly. */
export function pickPop(preferLesson?: string) {
  const started = LESSONS.filter((l) => {
    const p = lp(state, l.id);
    return p.videoDone || p.readingDone || p.bestScore !== undefined;
  }).map((l) => l.id);
  const lessons = preferLesson ? [preferLesson] : started.length ? started : [LESSONS[0].id];
  let pool = POP_POOL.filter((p) => lessons.includes(p.lessonId));
  const unanswered = pool.filter((p) => !state.popCorrect.includes(p.id));
  if (unanswered.length) pool = unanswered;
  return pool[Math.floor(Math.random() * pool.length)];
}
