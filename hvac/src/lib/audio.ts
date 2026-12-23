import { useSyncExternalStore } from 'react';
import manifest from '../data/voice.json';
import { getState } from './store';

/** Background music and lesson narration. Both are plain audio files in public/, loaded only when played. */
export const TRACKS = [
  { file: 'deliberate-thought', title: 'Deliberate Thought' },
  { file: 'floating-cities', title: 'Floating Cities' },
  { file: 'at-rest', title: 'At Rest' },
  { file: 'dreamy-flashback', title: 'Dreamy Flashback' },
];
const VOICE = manifest as Record<string, string[]>;
const MUSIC_VOL = 0.22, DUCKED = 0.06;

let music: HTMLAudioElement | null = null;
let voice: HTMLAudioElement | null = null;
let order: number[] = [];
let fade = 0;
let snap = { clip: '', playing: false, progress: 0 };
const subs = new Set<() => void>();
const set = (next: Partial<typeof snap>) => { snap = { ...snap, ...next }; subs.forEach((f) => f()); };

function fadeTo(target: number) {
  if (!music) return;
  cancelAnimationFrame(fade);
  const tick = () => {
    if (!music) return;
    const d = target - music.volume;
    if (Math.abs(d) < 0.01) { music.volume = target; return; }
    music.volume = Math.min(1, Math.max(0, music.volume + d * 0.12));
    fade = requestAnimationFrame(tick);
  };
  tick();
}
function nextTrack() {
  if (!music) return;
  if (!order.length) order = TRACKS.map((_, i) => i).sort(() => Math.random() - 0.5);
  music.src = `music/${TRACKS[order.pop()!].file}.mp3`;
  music.play().catch(() => { /* waits for the next tap */ });
}
/** Starts, resumes or stops the music to match the setting. Browsers only allow this after a tap, so it is also called on every first touch. */
export function syncMusic() {
  try {
    const want = getState().music && !document.hidden;
    if (!want) { music?.pause(); return; }
    if (!music) {
      music = new Audio(); music.preload = 'none'; music.volume = snap.playing ? DUCKED : MUSIC_VOL;
      music.addEventListener('ended', nextTrack);
      nextTrack();
    } else if (music.paused) music.play().catch(() => {});
  } catch { /* audio not available */ }
}

export const hasVoice = (lesson: string, clip: string) => !!VOICE[lesson]?.includes(clip);
export function stopVoice() {
  if (voice && !voice.paused) voice.pause();
  if (snap.playing || snap.clip) set({ clip: '', playing: false, progress: 0 });
  fadeTo(MUSIC_VOL);
}
/** Plays one narration clip, or pauses and resumes it if it is already the current one. */
export function toggleVoice(lesson: string, clip: string, restart = false) {
  try {
    if (!hasVoice(lesson, clip)) return;
    const id = `${lesson}/${clip}`;
    if (!voice) {
      voice = new Audio(); voice.preload = 'auto';
      voice.addEventListener('timeupdate', () => voice && voice.duration && set({ progress: voice.currentTime / voice.duration }));
      voice.addEventListener('ended', () => { set({ playing: false, progress: 1 }); fadeTo(MUSIC_VOL); });
      voice.addEventListener('pause', () => { if (snap.playing) { set({ playing: false }); fadeTo(MUSIC_VOL); } });
    }
    if (snap.clip === id && !restart) {
      if (!voice.paused) { voice.pause(); return; }
    } else { voice.src = `voice/${id}.mp3`; set({ clip: id, progress: 0 }); }
    set({ playing: true }); fadeTo(DUCKED);
    voice.play().catch(() => { set({ playing: false }); fadeTo(MUSIC_VOL); });
  } catch { /* audio not available */ }
}
export function useVoice(lesson: string, clip: string) {
  const s = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => snap);
  const mine = s.clip === `${lesson}/${clip}`;
  return { available: hasVoice(lesson, clip), playing: mine && s.playing, progress: mine ? s.progress : 0 };
}

if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', syncMusic);
  document.addEventListener('visibilitychange', () => { syncMusic(); if (document.hidden) voice?.pause(); });
}
