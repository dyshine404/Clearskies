import { useSyncExternalStore } from "react";
import { ALL_SOURCES, LESSONS, LevelId, contentFor, lessonById } from "./data";
import { getActiveProfile, onProfileChange } from "./profiles";

/* ------------------------------------------------------------------ *
 * Reward rules (all XP values in one place)
 * ------------------------------------------------------------------ */
export const XP = {
  video: 50, // finish a lesson video
  reading: 20, // finish a lesson reading
  quizCorrect: 10, // per correct answer, first time each question is answered correctly
  quizPerfect: 25, // bonus for a perfect quiz (once per lesson)
  popCorrect: 15, // per pop-quiz statement, first time correct
  popFast: 5, // bonus for answering a pop quiz correctly within 5 seconds
  dailyStreak: 10, // first visit of each day
  sourceLook: 10, // examine a primary source and answer its question (once per source)
  sourceCorrect: 10, // answer a source question correctly (once per source)
  writing: 20, // save a written response of 25 words or more (once per prompt)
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

export type LessonProgress = {
  videoDone?: boolean;
  readingDone?: boolean;
  best?: { score: number; total: number }; // best quiz result
  passed?: boolean; // reached the pass mark for the learner's level
  perfect?: boolean; // got every question right
  correctQs?: string[]; // "<level>:<question index>" ever answered correctly
  perfectBonus?: boolean;
};

export type State = {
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
  /** For the parent dashboard: active minutes and visits per day (YYYY-MM-DD). */
  days: Record<string, { seconds: number; visits: number }>;
  lastActive?: string; // ISO time of the last activity
  quizLog: QuizRecord[];
  popLog: { t: string; lessonId: string; statement: string; correct: boolean; timedOut?: boolean }[];
  /** Primary sources examined: source id -> result of the learner's first answer. */
  sources: Record<string, { t: string; correct: boolean; gotIt?: boolean }>;
  /** Written responses (Historian level): "<lessonId>:<prompt index>" -> text. */
  journal: Record<string, { t: string; prompt: string; text: string; rewarded?: boolean }>;
  /** When this progress last changed (used to keep devices in sync for family accounts). */
  updatedAt?: string;
};

export type QuizRecord = { t: string; lessonId: string; level: LevelId; score: number; total: number; missed: string[] };

const LEGACY_KEY = "roots-rising-progress-v1"; // single-learner progress from before profiles existed
const keyFor = (profileId: string) => `roots-rising-progress-v1:${profileId}`;
const fresh = (): State => ({
  xp: 0, lessons: {}, popCorrect: [], popAnswered: 0, popRight: 0, fastPops: 0, badges: {}, streak: 0, log: [],
  days: {}, quizLog: [], popLog: [], sources: {}, journal: {},
});

let state: State = load();
const listeners = new Set<() => void>();
type Toast = { id: number; title: string; body: string; kind: "xp" | "badge" | "level" };
let toasts: Toast[] = [];
const toastListeners = new Set<() => void>();
let toastId = 0;

/** Convert progress saved by the earlier single-learner version (5-question quizzes). */
function migrate(raw: Record<string, unknown>): State {
  const s = { ...fresh(), ...raw } as State;
  const lessons: Record<string, LessonProgress> = {};
  for (const [id, old] of Object.entries(s.lessons ?? {})) {
    const o = old as LessonProgress & { bestScore?: number; correctQs?: (string | number)[] };
    const lp: LessonProgress = { ...o, correctQs: (o.correctQs ?? []).map((q) => (typeof q === "number" ? `trailblazer:${q}` : q)) };
    if (o.bestScore !== undefined && !o.best) {
      lp.best = { score: o.bestScore, total: 5 };
      lp.passed = o.bestScore >= 4;
      lp.perfect = o.bestScore === 5;
    }
    delete (lp as { bestScore?: number }).bestScore;
    lessons[id] = lp;
  }
  return { ...s, lessons };
}

function load(): State {
  const profile = getActiveProfile();
  if (!profile) return fresh();
  try {
    const raw = localStorage.getItem(keyFor(profile.id));
    if (raw) return migrate(JSON.parse(raw));
    // The first learner created on this device inherits any earlier single-learner progress.
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy && !profile.cloud) {
      localStorage.removeItem(LEGACY_KEY);
      return migrate(JSON.parse(legacy));
    }
  } catch {
    /* ignore corrupt or unavailable storage */
  }
  return fresh();
}

/** Read a learner's saved progress without signing them in (parent dashboard). */
export function readProgressFor(profileId: string): State {
  try {
    const raw = localStorage.getItem(keyFor(profileId));
    if (raw) return migrate(JSON.parse(raw));
  } catch {
    /* ignore */
  }
  return fresh();
}

/** Called after every change; the family-account module uses it to save progress online. */
const commitHooks = new Set<(profileId: string, s: State) => void>();
export const onCommit = (cb: (profileId: string, s: State) => void) => (commitHooks.add(cb), () => commitHooks.delete(cb));

/** Turn saved progress (from this device or the family account) into a full State. */
export const parseProgress = (raw: unknown): State => migrate((raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>);

/**
 * Use progress from the family account if it is newer than the copy on this device.
 * Returns true if it was adopted.
 */
export function adoptProgress(profileId: string, raw: unknown): boolean {
  const incoming = parseProgress(raw);
  const local = getActiveProfile()?.id === profileId ? state : readProgressFor(profileId);
  if ((local.updatedAt ?? "") >= (incoming.updatedAt ?? "") && local.updatedAt) return false;
  try {
    localStorage.setItem(keyFor(profileId), JSON.stringify(incoming));
  } catch {
    /* ignore */
  }
  if (getActiveProfile()?.id === profileId) {
    state = incoming;
    listeners.forEach((l) => l());
  }
  return true;
}

function commit(next: State) {
  state = { ...next, updatedAt: new Date().toISOString() };
  const profile = getActiveProfile();
  if (profile) {
    try {
      localStorage.setItem(keyFor(profile.id), JSON.stringify(state));
    } catch {
      /* storage may be unavailable (private mode) */
    }
    commitHooks.forEach((h) => h(profile.id, state));
  }
  listeners.forEach((l) => l());
}

// Switch to the signed-in learner's own progress whenever the active profile changes.
let loadedFor = getActiveProfile()?.id ?? null;
onProfileChange(() => {
  const id = getActiveProfile()?.id ?? null;
  if (id === loadedFor) return;
  loadedFor = id;
  state = load();
  listeners.forEach((l) => l());
});

const currentLevel = (): LevelId => getActiveProfile()?.level ?? "trailblazer";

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
  return !!p.videoDone && !!p.readingDone && !!p.passed;
};

export const BADGES: Badge[] = [
  { id: "first-steps", name: "First Steps", icon: "👣", desc: "Watch your first lesson video.", test: (s) => LESSONS.some((l) => lp(s, l.id).videoDone) },
  { id: "first-quiz", name: "Quiz Taker", icon: "✏️", desc: "Pass your first lesson quiz.", test: (s) => LESSONS.some((l) => lp(s, l.id).passed) },
  { id: "perfect", name: "Perfect Score", icon: "💯", desc: "Get every question right on any quiz.", test: (s) => LESSONS.some((l) => lp(s, l.id).perfect) },
  { id: "bookworm", name: "Bookworm", icon: "📚", desc: "Finish every reading.", test: (s) => LESSONS.every((l) => lp(s, l.id).readingDone) },
  { id: "cinephile", name: "Documentarian", icon: "🎬", desc: "Watch every lesson video.", test: (s) => LESSONS.every((l) => lp(s, l.id).videoDone) },
  { id: "pop-5", name: "Pop Quiz Pro", icon: "⚡", desc: "Answer 5 pop quizzes correctly.", test: (s) => s.popRight >= 5 },
  { id: "pop-15", name: "Quick Thinker", icon: "🧠", desc: "Answer 15 pop quizzes correctly.", test: (s) => s.popRight >= 15 },
  { id: "lightning", name: "Lightning Round", icon: "🌩️", desc: "Answer a pop quiz correctly in under 5 seconds.", test: (s) => s.fastPops >= 1 },
  { id: "myth-buster", name: "Myth Buster", icon: "🔍", desc: "Spot a myth about the Underground Railroad in a pop quiz.", test: (s) => s.popCorrect.includes("resistance:1") || s.popCorrect.includes("x:resistance:0") },
  { id: "archivist", name: "Archivist", icon: "🗞️", desc: "Examine 8 primary sources.", test: (s) => Object.keys(s.sources).length >= 8 },
  { id: "detective", name: "History Detective", icon: "🕵🏾", desc: "Examine every primary source in the archive.", test: (s) => ALL_SOURCES.every((x) => s.sources[x.id]) },
  { id: "streak-3", name: "On a Roll", icon: "🔥", desc: "Study 3 days in a row.", test: (s) => s.streak >= 3 },
  { id: "streak-7", name: "Dedicated", icon: "🏅", desc: "Study 7 days in a row.", test: (s) => s.streak >= 7 },
  { id: "halfway", name: "Halfway There", icon: "🧭", desc: "Complete 4 full lessons.", test: (s) => LESSONS.filter((l) => lessonComplete(s, l.id)).length >= 4 },
  { id: "master", name: "Master Quizzer", icon: "🏆", desc: "Get a perfect score on every quiz.", test: (s) => LESSONS.every((l) => lp(s, l.id).perfect) },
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
  if (!getActiveProfile() || state.lastVisit === t) return;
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

/** Record a finished quiz: `correctIdx` are the question indexes answered correctly, out of `total`. */
export function submitQuiz(id: string, correctIdx: number[], total: number, pass: number, missed: string[] = []) {
  const level = currentLevel();
  update((s) => {
    s = { ...s, quizLog: [{ t: new Date().toISOString(), lessonId: id, level, score: correctIdx.length, total, missed }, ...s.quizLog].slice(0, 120) };
    const p = lp(s, id);
    const prevCorrect = new Set(p.correctQs ?? []);
    const keys = correctIdx.map((i) => `${level}:${i}`);
    const newly = keys.filter((k) => !prevCorrect.has(k));
    const score = correctIdx.length;
    const better = !p.best || score / total > p.best.score / p.best.total;
    let next = setLesson(s, id, {
      best: better ? { score, total } : p.best,
      passed: p.passed || score >= pass,
      perfect: p.perfect || score === total,
      correctQs: [...new Set([...prevCorrect, ...keys])],
    });
    next = award(next, newly.length * XP.quizCorrect, `${newly.length} new correct answer${newly.length === 1 ? "" : "s"}`);
    if (score === total && !p.perfectBonus) {
      next = setLesson(next, id, { perfectBonus: true });
      next = award(next, XP.quizPerfect, "Perfect quiz bonus!");
    }
    return next;
  });
}

export function answerPop(popId: string, correct: boolean, seconds: number, info?: { lessonId: string; statement: string; timedOut?: boolean }) {
  update((s) => {
    let next: State = { ...s, popAnswered: s.popAnswered + 1, popRight: s.popRight + (correct ? 1 : 0) };
    if (info) next = { ...next, popLog: [{ t: new Date().toISOString(), ...info, correct }, ...s.popLog].slice(0, 120) };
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

/** Record the learner's answer to a primary-source question. XP is given once per source. */
export function answerSource(sourceId: string, title: string, correct: boolean) {
  update((s) => {
    const prev = s.sources[sourceId];
    let next: State = { ...s, sources: { ...s.sources, [sourceId]: { t: prev?.t ?? new Date().toISOString(), correct: prev?.correct ?? correct, gotIt: prev?.gotIt || correct } } };
    if (!prev) next = award(next, XP.sourceLook, `Examined a source: ${title}`);
    if (correct && !prev?.gotIt) next = award(next, XP.sourceCorrect, "Source question correct");
    return next;
  });
}

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
export const WRITING_MIN_WORDS = 25;

/** Save a written response. XP is given the first time a response reaches the minimum length. */
export function saveWriting(key: string, prompt: string, text: string) {
  update((s) => {
    const prev = s.journal[key];
    const earn = !prev?.rewarded && words(text) >= WRITING_MIN_WORDS;
    const next: State = { ...s, journal: { ...s.journal, [key]: { t: new Date().toISOString(), prompt, text, rewarded: prev?.rewarded || earn } } };
    return earn ? award(next, XP.writing, "Written response saved") : next;
  });
}

export function resetProgress() {
  commit(fresh());
}

/** Choose a pop quiz at the learner's level: prefer lessons they have started and questions not yet answered correctly. */
export function pickPop(preferLesson?: string) {
  const level = currentLevel();
  const started = LESSONS.filter((l) => {
    const p = lp(state, l.id);
    return p.videoDone || p.readingDone || p.best !== undefined;
  }).map((l) => l.id);
  const ids = preferLesson ? [preferLesson] : started.length ? started : [LESSONS[0].id];
  let pool = ids.flatMap((id) => contentFor(lessonById(id)!, level).pops);
  const unanswered = pool.filter((p) => !state.popCorrect.includes(p.id));
  if (unanswered.length) pool = unanswered;
  return pool[Math.floor(Math.random() * pool.length)];
}

/* ------------------------------------------------------------------ *
 * Time tracking for the parent dashboard
 * ------------------------------------------------------------------ */
export const TICK_SECONDS = 15;

/** Count one sign-in for today. */
export function recordVisit() {
  if (!getActiveProfile()) return;
  const t = today();
  const day = state.days[t] ?? { seconds: 0, visits: 0 };
  commit({ ...state, days: { ...state.days, [t]: { ...day, visits: day.visits + 1 } }, lastActive: new Date().toISOString() });
}

/** Add active learning time (called every TICK_SECONDS while the learner is actually using the app). */
export function addActiveTime(seconds: number) {
  if (!getActiveProfile()) return;
  const t = today();
  const day = state.days[t] ?? { seconds: 0, visits: 0 };
  const days = { ...state.days, [t]: { ...day, seconds: day.seconds + seconds } };
  // keep about four months of daily history
  const keys = Object.keys(days).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - 120))) delete days[k];
  commit({ ...state, days, lastActive: new Date().toISOString() });
}
