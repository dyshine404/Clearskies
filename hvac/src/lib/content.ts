import t1 from '../content/tier1.json';
import t2 from '../content/tier2.json';
import t3 from '../content/tier3.json';
import t4 from '../content/tier4.json';
import t5 from '../content/tier5.json';
import t6 from '../content/tier6.json';
import t7 from '../content/tier7.json';
import t8 from '../content/tier8.json';
import t9 from '../content/tier9.json';
import t10 from '../content/tier10.json';
import epa from '../content/epa608.json';
import res from '../content/resources.json';
import sci from '../content/science.json';

export type Visual = 'cycle' | 'heat-pump' | 'heat-flow' | 'saturation' | 'ohms-law' | 'thermostat' | 'micron' | 'recip' | 'scroll' | 'rack' | 'rtu' | 'txv';
export interface Concept { type: 'concept'; title: string; body: string; tip?: string; visual?: Visual }
export interface Mcq { type: 'mcq'; prompt: string; choices: string[]; answer: number; explain: string }
export interface Tf { type: 'tf'; prompt: string; answer: boolean; explain: string }
export interface Numeric { type: 'numeric'; prompt: string; answer: number; tolerance: number; unit: string; explain: string }
export interface Order { type: 'order'; prompt: string; items: string[]; explain: string }
export interface Match { type: 'match'; prompt: string; pairs: [string, string][]; explain: string }
export type QuestionCard = Mcq | Tf | Numeric | Order | Match;
export type Card = Concept | QuestionCard;
export interface Lesson {
  id: string; tier: number; title: string; summary: string; minutes: number; tags: string[]; why: string;
  objectives: string[]; cards: Card[]; flashcards: { q: string; a: string }[];
}
export interface Resource { title: string; source: string; url: string; kind: string; tags: string[]; note: string }
export interface Science { principle: string; summary: string; evidence: string; url?: string }
export interface EpaQ extends Omit<Mcq, 'type'> { section: 'core' | 'type1' | 'type2' | 'type3' }

export const TIERS: { n: number; name: string; blurb: string; color: string; color2: string; deep?: boolean }[] = [
  { n: 1, name: 'Foundations', blurb: 'Day one. Safety, heat, pressure and the cycle.', color: '#38d6ff', color2: '#4f7cff' },
  { n: 2, name: 'Apprentice', blurb: 'Superheat, subcooling, electricity and airflow.', color: '#4f9bff', color2: '#7a5cff' },
  { n: 3, name: 'Technician', blurb: 'Charge, evacuate, braze, wire and heat.', color: '#9b7bff', color2: '#e05cff' },
  { n: 4, name: 'Diagnostics', blurb: 'Read the whole system and find the fault.', color: '#ff6bcb', color2: '#ff5c7a' },
  { n: 5, name: 'Commercial refrigeration', blurb: 'Walk-ins, defrost, valves and blends.', color: '#ff8a3d', color2: '#ff4d6d' },
  { n: 6, name: 'Expert', blurb: 'P-H diagrams, VRF, commissioning and design.', color: '#ffc857', color2: '#ff8a3d' },
  { n: 7, name: 'Compressors', blurb: 'Recip, scroll, screw and centrifugal: how they work and why they die.', color: '#5ee7ff', color2: '#3ddc97', deep: true },
  { n: 8, name: 'Racks and walk-ins', blurb: 'Supermarket racks, coolers and freezers, inside out.', color: '#7df0c0', color2: '#4f7cff', deep: true },
  { n: 9, name: 'Rooftop units', blurb: 'Packaged units, economizers, three-phase and controls.', color: '#ffb347', color2: '#e05cff', deep: true },
  { n: 10, name: 'Components up close', blurb: 'TXVs, EEVs, coils, reversing valves, driers and fans.', color: '#b79bff', color2: '#38d6ff', deep: true },
];

export const LESSONS = [t1, t2, t3, t4, t5, t6, t7, t8, t9, t10].flat() as unknown as Lesson[];
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
export const EPA = epa as EpaQ[];
export const RESOURCES = res as Resource[];
export const SCIENCE = sci as Science[];
export const isQuestion = (c: Card): c is QuestionCard => c.type !== 'concept';
export const tierOf = (n: number) => TIERS[n - 1];
export const tierLabel = (n: number) => (TIERS[n - 1].deep ? `Deep dive · ${TIERS[n - 1].name}` : `Tier ${n} · ${TIERS[n - 1].name}`);

export const resourcesFor = (tags: string[], max = 3) => {
  const scored = RESOURCES.map((r) => ({ r, s: r.tags.filter((t) => tags.includes(t)).length })).filter((x) => x.s > 0);
  return scored.sort((a, b) => b.s - a.s).slice(0, max).map((x) => x.r);
};

/** All term/meaning pairs from match cards, for the Speed Match game. */
export const allPairs = (lessonIds?: string[]) =>
  LESSONS.filter((l) => !lessonIds || lessonIds.includes(l.id))
    .flatMap((l) => l.cards.filter((c): c is Match => c.type === 'match').flatMap((c) => c.pairs));

export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
