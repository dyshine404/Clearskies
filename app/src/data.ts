import lessonsJson from "../../content/lessons.json";
import creditsJson from "../../content/image-credits.json";
import levelsJson from "../../content/levels.json";
import historianJson from "../../content/historian.json";
import sourcesJson from "../../content/sources.json";
import activitiesJson from "../../content/source-activities.json";

export type QuizQ = { q: string; choices: string[]; answer: number; explanation: string };
export type PopQ = { statement: string; answer: boolean; explanation: string };
export type Source = { title: string; publisher: string; url: string };
export type Section = { heading: string; body: string };
export type Lesson = {
  id: string; number: number; title: string; era: string; color: string; summary: string;
  reading: Section[];
  keyTerms: { term: string; definition: string }[];
  video: { scenes: { kind: string; heading: string; narration: string; image?: string }[] };
  quiz: QuizQ[]; popQuiz: PopQ[]; sources: Source[];
};
export type Credit = { file: string; title: string; caption: string; creator?: string; date?: string; source: string; url: string; rights: string };

/* ------------------------------------------------------------------ *
 * Difficulty levels, chosen from each learner's age
 * ------------------------------------------------------------------ */
export type LevelId = "explorer" | "trailblazer" | "scholar" | "historian";
export const LEVEL_INFO: Record<LevelId, { name: string; ages: string; icon: string; blurb: string; popSeconds: number; passPct: number }> = {
  explorer: { name: "Explorer", ages: "Ages 6–8", icon: "🌱", blurb: "Short, simple readings. 3-question quizzes with 3 choices. Extra time on pop quizzes.", popSeconds: 30, passPct: 0.66 },
  trailblazer: { name: "Trailblazer", ages: "Ages 9–12", icon: "🧭", blurb: "Clear, shorter readings. 5-question quizzes.", popSeconds: 20, passPct: 0.8 },
  scholar: { name: "Scholar", ages: "Ages 13–15", icon: "🎓", blurb: "Full readings. 7-question quizzes with challenge questions. Faster pop quizzes.", popSeconds: 15, passPct: 0.85 },
  historian: { name: "Historian", ages: "Ages 16–18", icon: "🏛️", blurb: "Full readings plus a section on how historians know. 10-question quizzes, source analysis, and written responses.", popSeconds: 15, passPct: 0.8 },
};
export const LEVEL_ORDER: LevelId[] = ["explorer", "trailblazer", "scholar", "historian"];
export const levelForAge = (age: number): LevelId => (age <= 8 ? "explorer" : age <= 12 ? "trailblazer" : age <= 15 ? "scholar" : "historian");

type LevelFile = Record<string, {
  explorer: { reading: Section[]; quiz: QuizQ[]; popQuiz: PopQ[] };
  trailblazer: { reading: Section[] };
  scholarQuiz: QuizQ[];
}>;
const LEVELS_DATA = levelsJson as unknown as LevelFile;
type HistorianFile = Record<string, { deeper: Section; quiz: QuizQ[]; popQuiz: PopQ[]; writing: string[]; sources: Source[] }>;
const HISTORIAN = historianJson as unknown as HistorianFile;

/* ------------------------------------------------------------------ *
 * Primary sources: historic newspapers, documents, photographs and maps
 * ------------------------------------------------------------------ */
export type PrimarySource = {
  id: string; kind: string; title: string; date: string; creator: string; image: string; detail?: string;
  what: string; excerpt?: string; excerptSource?: string; source: string; url: string; rights: string; sensitive?: boolean;
};
export type SourceActivity = {
  whatYoung: string; // a simpler description for the youngest learners
  young: { look: string; q: QuizQ }; // Explorer and Trailblazer: look closely
  older: { look: string; q: QuizQ }; // Scholar and Historian: analyze the source
};
export const SOURCES = sourcesJson as unknown as Record<string, PrimarySource[]>;
const ACTIVITIES = activitiesJson as unknown as Record<string, SourceActivity>;
export const ALL_SOURCES = Object.values(SOURCES).flat();
export const isYoung = (level: LevelId) => level === "explorer" || level === "trailblazer";
export function sourceActivity(src: PrimarySource, level: LevelId) {
  const a = ACTIVITIES[src.id];
  const tier = isYoung(level) ? a.young : a.older;
  return { what: level === "explorer" ? a.whatYoung : src.what, look: tier.look, q: tier.q, tier: isYoung(level) ? "young" : "older" };
}
export const sourceAudioUrl = (id: string, level: LevelId) => `audio/source-${id}${level === "explorer" ? "-explorer" : ""}.mp3`;
export const sourceVideoUrl = (id: string) => `videos/${id}-sources.mp4`;
export const sourcePosterUrl = (id: string) => `videos/${id}-sources.jpg`;

export const LESSONS = lessonsJson as unknown as Lesson[];
const raw = creditsJson as unknown as Record<string, Credit | string[]>;
export const CREDITS: Record<string, Credit> = Object.fromEntries(
  Object.entries(raw).filter(([k]) => k !== "missing") as [string, Credit][],
);

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
export const videoUrl = (id: string) => `videos/${id}.mp4`;
export const posterUrl = (id: string) => `videos/${id}.jpg`;
export const readingAudioUrl = (id: string, level: LevelId) =>
  level === "scholar" ? `audio/reading-${id}.mp3` : `audio/reading-${id}-${level}.mp3`;
export const writingPrompts = (lessonId: string, level: LevelId) => (level === "historian" ? HISTORIAN[lessonId].writing : []);
export const historianSources = (lessonId: string) => HISTORIAN[lessonId].sources;

export type PopItem = PopQ & { lessonId: string; id: string };

/** The reading, quiz and pop-quiz pool a learner at this level gets for a lesson. */
export function contentFor(lesson: Lesson, level: LevelId) {
  const extra = LEVELS_DATA[lesson.id];
  const hist = HISTORIAN[lesson.id];
  const reading = level === "explorer" ? extra.explorer.reading : level === "trailblazer" ? extra.trailblazer.reading
    : level === "historian" ? [...lesson.reading, hist.deeper] : lesson.reading;
  const quiz = level === "explorer" ? extra.explorer.quiz : level === "scholar" ? [...lesson.quiz, ...extra.scholarQuiz]
    : level === "historian" ? [...lesson.quiz, ...extra.scholarQuiz, ...hist.quiz] : lesson.quiz;
  // Explorer pop quizzes have their own ids ("x:<lesson>:<n>"); older levels share the standard pool.
  const pops: PopItem[] = level === "explorer"
    ? extra.explorer.popQuiz.map((p, i) => ({ ...p, lessonId: lesson.id, id: `x:${lesson.id}:${i}` }))
    : lesson.popQuiz.map((p, i) => ({ ...p, lessonId: lesson.id, id: `${lesson.id}:${i}` }));
  if (level === "historian") pops.push(...hist.popQuiz.map((p, i) => ({ ...p, lessonId: lesson.id, id: `h:${lesson.id}:${i}` })));
  const pass = Math.ceil(quiz.length * LEVEL_INFO[level].passPct);
  return { reading, quiz, pops, pass };
}
