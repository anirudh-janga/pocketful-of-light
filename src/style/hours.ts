import type { V3 } from '../lib/matrix.ts';
import { unit } from '../lib/matrix.ts';
import { clamp, mix } from '../lib/numbers.ts';
import { hue } from './paint.ts';
// The light at each hour, and where the sun and moon stand. Numbers only.

// lit, shade: clouds. sun, si: colour and strength of sun or moon. sky, gnd, amb: light from
// all round. zen, hor: the sky overhead and low down. fog, fd: its colour and thickness.
// mist: low cloud over water. glow: the sky round the sun. moon: 1 when moonlight has taken over.
interface Row {
  lit: string; shade: string; sun: string; si: number; sky: string; gnd: string; amb: number; zen: string; hor: string;
  fog: string; fd: number; lamp: number; star: number; mist: number; glow: string; moon: number;
}
export type Daylight = { [K in keyof Row]: Row[K] extends string ? V3 : number };

const HOURS: readonly (readonly [number, Row])[] = [
  [0, { lit: '#7f9fe0', shade: '#2c4488', sun: '#9fbcff', si: 1.0,
    sky: '#4c65ad', gnd: '#2f3a5c', amb: 0.95, zen: '#0c1742',
    hor: '#3f5a9c', fog: '#30468a', fd: 0.0026, lamp: 2.2, star: 1, mist: 0.12, glow: '#000000', moon: 1 }],
  [4.5, { lit: '#7f9fe0', shade: '#34498c', sun: '#a9bcff', si: 0.8,
    sky: '#5468b0', gnd: '#363f62', amb: 0.95, zen: '#14235a',
    hor: '#5a6cae', fog: '#40559a', fd: 0.0027, lamp: 2.1, star: 0.9, mist: 0.4, glow: '#2a1a3a', moon: 1 }],
  [5.4, { lit: '#d9a9c4', shade: '#6d6fae', sun: '#ffb0a0', si: 0.12,
    sky: '#8d92d0', gnd: '#6a6078', amb: 1.2, zen: '#3a4f9c',
    hor: '#f0a9a8', fog: '#9a93c0', fd: 0.003, lamp: 1.6, star: 0.3, mist: 1, glow: '#ff8a70', moon: 0 }],
  [6.3, { lit: '#ffd3b8', shade: '#b088b4', sun: '#ff9f6a', si: 2.9,
    sky: '#b8b0e0', gnd: '#a88a78', amb: 1.4, zen: '#5b83cc',
    hor: '#ffc79c', fog: '#e3b0a8', fd: 0.0028, lamp: 0.7, star: 0, mist: 0.95, glow: '#ff9a50', moon: 0 }],
  [7.6, { lit: '#fff0d8', shade: '#b8b6d8', sun: '#ffd9a0', si: 3.0,
    sky: '#b4c4ea', gnd: '#a89672', amb: 1.15, zen: '#4b90d6',
    hor: '#dfe6e4', fog: '#c8d4e2', fd: 0.0022, lamp: 0, star: 0, mist: 0.4, glow: '#7a5a30', moon: 0 }],
  [10, { lit: '#fffdf4', shade: '#b9cfe4', sun: '#fff1d6', si: 2.75,
    sky: '#b4cdec', gnd: '#a39c78', amb: 1.2, zen: '#3f8fd4',
    hor: '#c4e4f0', fog: '#b4d6ea', fd: 0.0017, lamp: 0, star: 0, mist: 0, glow: '#000000', moon: 0 }],
  [15, { lit: '#fffcf0', shade: '#b9cbe2', sun: '#ffefd0', si: 2.8,
    sky: '#b4cbea', gnd: '#a59a76', amb: 1.18, zen: '#3f8cd2',
    hor: '#c8e2ec', fog: '#b8d4e6', fd: 0.0017, lamp: 0, star: 0, mist: 0, glow: '#000000', moon: 0 }],
  [17.4, { lit: '#ffeac4', shade: '#c0a8c4', sun: '#ffc27a', si: 3.4,
    sky: '#b8b2e0', gnd: '#ae8a64', amb: 1.18, zen: '#4682cc',
    hor: '#ffdfa8', fog: '#e4c2a4', fd: 0.0021, lamp: 0.3, star: 0, mist: 0, glow: '#c87a30', moon: 0 }],
  [18.6, { lit: '#ffc88e', shade: '#b07aa6', sun: '#ff8a48', si: 3.4,
    sky: '#b8a0dc', gnd: '#b48466', amb: 1.4, zen: '#4a62b4',
    hor: '#ff9f62', fog: '#dc9a8a', fd: 0.002, lamp: 1.2, star: 0, mist: 0.06, glow: '#ff7a30', moon: 0 }],
  [19.4, { lit: '#f09a9a', shade: '#6d5a9c', sun: '#ff6a5a', si: 1.5,
    sky: '#a08cd2', gnd: '#866a80', amb: 1.5, zen: '#33408c',
    hor: '#f0787a', fog: '#a2709c', fd: 0.0027, lamp: 1.9, star: 0.15, mist: 0.12, glow: '#ff5a40', moon: 0 }],
  [20.2, { lit: '#8f8fd0', shade: '#3c4c94', sun: '#8a8ad8', si: 0.1,
    sky: '#6c7cc4', gnd: '#4a5278', amb: 1.25, zen: '#1a2a68',
    hor: '#8a78ba', fog: '#5a64a4', fd: 0.0027, lamp: 2.2, star: 0.6, mist: 0.14, glow: '#5a2a50', moon: 1 }],
  [21.4, { lit: '#7f9fe0', shade: '#2c4488', sun: '#9fbcff', si: 1.0,
    sky: '#4c65ad', gnd: '#2f3a5c', amb: 0.95, zen: '#0d1946',
    hor: '#415ca0', fog: '#31478a', fd: 0.0026, lamp: 2.2, star: 1, mist: 0.12, glow: '#000000', moon: 1 }],
  [24, { lit: '#7f9fe0', shade: '#2c4488', sun: '#9fbcff', si: 1.0,
    sky: '#4c65ad', gnd: '#2f3a5c', amb: 0.95, zen: '#0c1742',
    hor: '#3f5a9c', fog: '#30468a', fd: 0.0026, lamp: 2.2, star: 1, mist: 0.12, glow: '#000000', moon: 1 }],
];

const mixed = (a: Row, b: Row, t: number): Daylight => {
  const out: Record<string, V3 | number> = {};
  for (const k of Object.keys(a) as (keyof Row)[]) {
    const [p, q] = [a[k], b[k]];
    if (typeof p === 'string') {
      const [c, d] = [hue(p), hue(q as string)];
      out[k] = [mix(c[0], d[0], t), mix(c[1], d[1], t), mix(c[2], d[2], t)];
    } else out[k] = mix(p, q as number, t);
  }
  return out as Daylight;
};

const LATITUDE = (46.6 * Math.PI) / 180; // the middle of the Alps
const RISE = 5.7; // when the sun comes up and goes down in the table above
const SET = 19.1;
/** How high the sun goes in each season: the angle of the Earth's axis to it, in radians. */
export const TILT: readonly number[] = [0.12, 0.4, -0.12, -0.4]; // about 12 April, 1 July, 12 October, 1 January

/** Hours from noon to sunset. */
const halfDay = (tilt: number): number =>
  (Math.acos(clamp(-Math.tan(LATITUDE) * Math.tan(tilt), -1, 1)) * 12) / Math.PI;

/** What the clock says, as an hour in the table: long days in summer, short ones in winter. */
export function tableHour(hour: number, tilt: number): number {
  const h = ((hour % 24) + 24) % 24;
  const half = halfDay(tilt);
  const [up, down] = [12.4 - half, 12.4 + half];
  if (h < up) return (h / up) * RISE;
  if (h > down) return SET + ((h - down) / (24 - down)) * (24 - SET);
  return RISE + ((h - up) / (down - up)) * (SET - RISE);
}

/** The two rows of the table on either side of an hour, and how far it is from one to the other. */
function rows(hour: number, tilt: number): [Row, Row, number] {
  const h = tableHour(hour, tilt);
  let k = 0;
  while (k < HOURS.length - 2 && HOURS[k + 1][0] <= h) k++;
  const [[h0, a], [h1, b]] = [HOURS[k], HOURS[k + 1]];
  return [a, b, clamp((h - h0) / (h1 - h0))];
}
export const daylight = (hour: number, tilt: number): Daylight => mixed(...rows(hour, tilt));
/** How strongly lamps burn at an hour: 0 by day, and about 2 at night. */
export function lamplight(hour: number, tilt: number): number {
  const [a, b, t] = rows(hour, tilt);
  return mix(a.lamp, b.lamp, t);
}

/** Where the sun stands: east is +x, south is +z. The real sums for this latitude. */
export function sunAt(hour: number, tilt: number): V3 {
  const a = ((hour - 12.4) / 12) * Math.PI;
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const [cl, sl] = [Math.cos(LATITUDE), Math.sin(LATITUDE)];
  return unit([-c * Math.sin(a), sl * s + cl * c * Math.cos(a), sl * c * Math.cos(a) - cl * s]);
}
/** The moon, always nearly full here: it rises as the sun sets, and goes over in the north where you can see it. */
export function moonAt(hour: number): V3 {
  const a = (((((hour - 19) % 24) + 24) % 24) / 11) * Math.PI;
  return unit([Math.cos(a) * 0.9, 0.24 + Math.sin(a) * 0.5, -0.62]);
}
