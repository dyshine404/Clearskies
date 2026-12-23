import { useSyncExternalStore } from 'react';
import { LESSONS, isQuestion } from './content';

/** Days between reviews for each Leitner box. A correct answer moves a card up a box; a miss sends it back to box 1. */
export const INTERVALS = [0, 1, 3, 7, 16, 35, 90];
export type Grade = 'again' | 'hard' | 'good' | 'easy';

export interface SrsItem { box: number; due: number; seen: number; lapses: number }
export interface State {
  onboarded: boolean; name: string; goal: number; startTier: number; sound: boolean; music: boolean; voice: boolean;
  xp: number; streak: number; lastDay: number; days: Record<string, number>;
  lessons: Record<string, { best: number; done: number; at: number }>;
  srs: Record<string, SrsItem>;
  faults: Record<string, boolean>;
  best: { gauge: number; match: number; exam: Record<string, number> };
  answered: number; correct: number;
}

const KEY = 'superheat.v1';
const fresh = (): State => ({
  onboarded: false, name: '', goal: 50, startTier: 1, sound: true, music: true, voice: true, xp: 0, streak: 0, lastDay: 0, days: {},
  lessons: {}, srs: {}, faults: {}, best: { gauge: 0, match: 0, exam: {} }, answered: 0, correct: 0,
});

export const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

let state: State = (() => {
  try { const raw = localStorage.getItem(KEY); if (raw) return { ...fresh(), ...JSON.parse(raw) }; } catch { /* private mode */ }
  return fresh();
})();
const subs = new Set<() => void>();

export function update(fn: (s: State) => void) {
  const next: State = JSON.parse(JSON.stringify(state));
  fn(next);
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  subs.forEach((f) => f());
}
export const getState = () => state;
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getState);
export const resetAll = () => update((s) => Object.assign(s, fresh()));

export const LEVELS = [
  { xp: 0, title: 'Helper' }, { xp: 150, title: 'Apprentice' }, { xp: 450, title: 'Installer' }, { xp: 1000, title: 'Service Tech' },
  { xp: 2000, title: 'Senior Tech' }, { xp: 3500, title: 'Lead Tech' }, { xp: 5500, title: 'Master Tech' },
];
export function levelOf(xp: number) {
  let i = 0;
  while (i < LEVELS.length - 1 && xp >= LEVELS[i + 1].xp) i++;
  const next = LEVELS[i + 1];
  return { index: i, title: LEVELS[i].title, next, progress: next ? (xp - LEVELS[i].xp) / (next.xp - LEVELS[i].xp) : 1 };
}

export function addXp(n: number) {
  update((s) => {
    const d = today();
    if (s.lastDay !== d) { s.streak = s.lastDay === d - 1 ? s.streak + 1 : 1; s.lastDay = d; }
    s.xp += n;
    s.days[d] = (s.days[d] || 0) + n;
  });
}
export const xpToday = (s: State) => s.days[today()] || 0;
export const liveStreak = (s: State) => (s.lastDay >= today() - 1 ? s.streak : 0);

export function recordAnswer(ok: boolean) { update((s) => { s.answered++; if (ok) s.correct++; }); }

/** Spaced repetition: schedule the next review of a card from how well it was recalled. */
export function gradeCard(id: string, g: Grade) {
  update((s) => {
    const it = s.srs[id] || { box: 0, due: today(), seen: 0, lapses: 0 };
    it.seen++;
    if (g === 'again') { it.box = 1; it.lapses++; it.due = today(); }
    else {
      if (g === 'good') it.box = Math.min(6, it.box + 1);
      if (g === 'easy') it.box = Math.min(6, it.box + 2);
      if (g === 'hard') it.box = Math.max(1, it.box);
      it.due = today() + (g === 'hard' ? Math.max(1, Math.round(INTERVALS[it.box] / 2)) : INTERVALS[it.box]);
    }
    s.srs[id] = it;
  });
}

export function completeLesson(id: string, score: number, missed: number[]) {
  const lesson = LESSONS.find((l) => l.id === id)!;
  update((s) => {
    const prev = s.lessons[id];
    s.lessons[id] = { best: Math.max(prev?.best || 0, score), done: (prev?.done || 0) + 1, at: today() };
    lesson.flashcards.forEach((_, i) => { const k = `${id}#f${i}`; if (!s.srs[k]) s.srs[k] = { box: 0, due: today() + 1, seen: 0, lapses: 0 }; });
    missed.forEach((i) => { s.srs[`${id}#q${i}`] = { box: 0, due: today() + 1, seen: 0, lapses: 1 }; });
  });
}

export interface ReviewItem { id: string; lessonId: string; lessonTitle: string; kind: 'flash' | 'question'; index: number }
export function parseItem(id: string): ReviewItem | null {
  const [lessonId, rest] = id.split('#');
  const l = LESSONS.find((x) => x.id === lessonId);
  if (!l || !rest) return null;
  const index = Number(rest.slice(1));
  if (rest[0] === 'f' ? !l.flashcards[index] : !(l.cards[index] && isQuestion(l.cards[index]))) return null;
  return { id, lessonId, lessonTitle: l.title, kind: rest[0] === 'f' ? 'flash' : 'question', index };
}
export const dueItems = (s: State) =>
  Object.entries(s.srs).filter(([, v]) => v.due <= today()).sort((a, b) => a[1].due - b[1].due)
    .map(([k]) => parseItem(k)).filter((x): x is ReviewItem => !!x);

/** Mastery of a lesson, 0–1: quiz score blended with how far its cards have climbed the review boxes. */
export function mastery(s: State, lessonId: string) {
  const l = s.lessons[lessonId];
  if (!l) return 0;
  const cards = Object.entries(s.srs).filter(([k]) => k.startsWith(lessonId + '#'));
  const mem = cards.length ? cards.reduce((a, [, v]) => a + Math.min(v.box, 4) / 4, 0) / cards.length : 0;
  return 0.5 * l.best + 0.5 * mem;
}

export function nextLesson(s: State) {
  const from = LESSONS.filter((l) => l.tier >= s.startTier);
  return from.find((l) => !s.lessons[l.id]) || LESSONS.find((l) => !s.lessons[l.id]) || null;
}
