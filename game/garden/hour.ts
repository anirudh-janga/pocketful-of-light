import { clamp, ease, mix } from './geo.ts';
import type { Hour } from './pictures.ts';
// The light of each hour: how much of it is lamplight, and the tint of the day. The same as in the village.
const HOURS = [
  [0, 1, 1, 1, 1],
  [4.6, 1, 1, 1, 1],
  [5.8, 0.55, 1, 0.93, 1.02],
  [7, 0.08, 1.08, 0.95, 0.93],
  [8.5, 0, 1.04, 1.01, 1],
  [12, 0, 1.03, 1.05, 1.07],
  [16, 0, 1.03, 1.02, 0.98],
  [18, 0.04, 1.09, 0.95, 0.82],
  [19.2, 0.34, 1.08, 0.86, 0.78],
  [20.6, 0.84, 1, 0.9, 0.95],
  [21.4, 1, 1, 1, 1],
  [24, 1, 1, 1, 1],
];

export function lightAt(hour: number): Hour {
  const i = Math.max(
    1,
    HOURS.findIndex((h) => h[0] > hour),
  );
  const [a, b] = [HOURS[i - 1], HOURS[i]];
  const t = ease(clamp((hour - a[0]) / (b[0] - a[0]), 0, 1));
  const at = (k: number): number => mix(a[k], b[k], t);
  return { dusk: at(1), day: [at(2), at(3), at(4)] };
}
export function hourInWords(hour: number): string {
  const m = Math.floor(hour * 60) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(Math.floor((m % 60) / 10) * 10).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

/** An hour there is two and a half minutes. */
export const HOURS_A_SECOND = 1 / 150;
const KEY = 'lantern-halt-hour';
/** The hour it was when you left the last place, or a fine morning. */
export function keptHour(): number {
  try {
    return Number(localStorage.getItem(KEY) ?? 10) % 24 || 10;
  } catch {
    return 10;
  }
}
export function keepHour(hour: number): void {
  try {
    localStorage.setItem(KEY, hour.toFixed(3));
  } catch {
    /* then it is morning again next time */
  }
}
