import data from '../data/pt.json';

interface Table { min: number; max: number; bubble: number[]; dew?: number[] }
const PT = data as Record<string, Table>;
export const REFRIGERANTS = Object.keys(PT);
export const hasGlide = (r: string) => !!PT[r].dew;
export const range = (r: string) => [PT[r].min, PT[r].max] as const;

/** Saturation pressure in psig at a temperature in °F. side: 'dew' (vapor, for superheat) or 'bubble' (liquid, for subcooling). */
export function psig(r: string, tempF: number, side: 'dew' | 'bubble' = 'dew'): number {
  const t = PT[r];
  const arr = side === 'dew' && t.dew ? t.dew : t.bubble;
  const x = Math.min(t.max, Math.max(t.min, tempF)) - t.min;
  const i = Math.min(arr.length - 2, Math.floor(x));
  return arr[i] + (arr[i + 1] - arr[i]) * (x - i);
}

/** Saturation temperature in °F at a pressure in psig. */
export function satTemp(r: string, p: number, side: 'dew' | 'bubble' = 'dew'): number {
  const t = PT[r];
  const arr = side === 'dew' && t.dew ? t.dew : t.bubble;
  if (p <= arr[0]) return t.min;
  for (let i = 0; i < arr.length - 1; i++) {
    if (p <= arr[i + 1]) return t.min + i + (p - arr[i]) / (arr[i + 1] - arr[i]);
  }
  return t.max;
}
