import lessonsJson from "../../content/lessons.json";
import creditsJson from "../../content/image-credits.json";

export type QuizQ = { q: string; choices: string[]; answer: number; explanation: string };
export type PopQ = { statement: string; answer: boolean; explanation: string };
export type Source = { title: string; publisher: string; url: string };
export type Lesson = {
  id: string; number: number; title: string; era: string; color: string; summary: string;
  reading: { heading: string; body: string }[];
  keyTerms: { term: string; definition: string }[];
  video: { scenes: { kind: string; heading: string; narration: string; image?: string }[] };
  quiz: QuizQ[]; popQuiz: PopQ[]; sources: Source[];
};
export type Credit = { file: string; title: string; caption: string; creator?: string; date?: string; source: string; url: string; rights: string };

export const LESSONS = lessonsJson as unknown as Lesson[];
const raw = creditsJson as unknown as Record<string, Credit | string[]>;
export const CREDITS: Record<string, Credit> = Object.fromEntries(
  Object.entries(raw).filter(([k]) => k !== "missing") as [string, Credit][],
);

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
export const videoUrl = (id: string) => `videos/${id}.mp4`;
export const posterUrl = (id: string) => `videos/${id}.jpg`;
export const readingAudioUrl = (id: string) => `audio/reading-${id}.mp3`;

/** Every pop-quiz item, tagged with its lesson, with a stable id. */
export const POP_POOL = LESSONS.flatMap((l) => l.popQuiz.map((p, i) => ({ ...p, lessonId: l.id, id: `${l.id}:${i}` })));
export type PopItem = (typeof POP_POOL)[number];
