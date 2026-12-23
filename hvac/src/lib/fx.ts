import { getState } from './store';

let ctx: AudioContext | null = null;
function tone(freq: number, at: number, dur: number, type: OscillatorType = 'sine', vol = 0.06) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, ctx.currentTime + at);
  g.gain.linearRampToValueAtTime(vol, ctx.currentTime + at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + at); o.stop(ctx.currentTime + at + dur + 0.02);
}
/** Short synthesized feedback sounds (no audio files) plus a haptic tick where the device supports it. */
export function fx(kind: 'tap' | 'good' | 'bad' | 'win') {
  try {
    if (kind !== 'tap') navigator.vibrate?.(kind === 'bad' ? [30, 40, 30] : kind === 'win' ? [20, 30, 20, 30, 40] : 15);
    if (!getState().sound) return;
    ctx = ctx || new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (kind === 'tap') tone(520, 0, 0.05, 'triangle', 0.03);
    if (kind === 'good') { tone(660, 0, 0.12); tone(990, 0.09, 0.18); }
    if (kind === 'bad') { tone(220, 0, 0.16, 'sawtooth', 0.035); tone(165, 0.1, 0.22, 'sawtooth', 0.035); }
    if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.26));
  } catch { /* audio not available */ }
}
