import lessons from "../../content/lessons.json";
import manifest from "../../content/narration-manifest.json";

export type Scene = { kind: "title" | "image" | "fact"; heading: string; narration: string; image?: string; fact?: string };
export type Lesson = { id: string; number: number; title: string; era: string; color: string; video: { scenes: Scene[] } };
export type Credit = { file: string; caption: string };

import sourceVideos from "../../content/source-videos.json";

/** Lesson videos plus one "source spotlight" video per lesson (ids end in "-sources"). */
export const LESSONS = [...(lessons as unknown as Lesson[]), ...(Object.values(sourceVideos) as unknown as Lesson[])];
export const MANIFEST = manifest as Record<string, { voice: string; scenes: { file: string; seconds: number }[] }>;

export const FPS = 30;
export const PAD = 0.6; // seconds of breathing room after each scene's narration
export const INTRO = 1.0; // seconds before first narration starts
export const OUTRO = 2.5;

export const sceneFrames = (lessonId: string) =>
  MANIFEST[lessonId].scenes.map((s, i) => Math.ceil((s.seconds + PAD + (i === 0 ? INTRO : 0)) * FPS));

export const totalFrames = (lessonId: string) =>
  sceneFrames(lessonId).reduce((a, b) => a + b, 0) + OUTRO * FPS;
