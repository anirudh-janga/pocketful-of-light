import { curve } from '../lib/numbers.ts';
import type { Point } from '../lib/numbers.ts';
import type { Stream } from './streams.ts';
import type { HaltPlan } from './types.ts';
// The railway: a closed line whose height is worked out from the land it crosses, never
// steeper than a real one, and high enough over every stream for a bridge.
const STEP = 0.5;
const STEEPEST = 0.025; // see test/standards.ts
const FINE = 800; // pieces between two points of the course: with few, the line is a row of straight bits, and the train twitches
const EASED = 4; // steps to each side over which a bend begins and ends, as on a real line
const CLEAR = 1.9; // rail above water at a bridge
const LEVEL = [-15, 5] as const; // units behind and before the front of a train at a halt: the line is flat there

export interface Crossing { at: number; from: number; to: number; stream: string; water: number }
/** Where trains stop: `at` is how far along the line the front of the engine comes to rest. */
export interface Stop { name: string; at: number }
export interface Railway {
  length: number;
  /** one spot every half unit or so */
  x: number[];
  y: number[];
  z: number[];
  crossings: Crossing[];
  /** the station first, and then the others as the train comes to them */
  stops: Stop[];
}

const around = (i: number, n: number): number => ((i % n) + n) % n;

function evened(list: number[], reach: number): number[] {
  const n = list.length;
  let sum = 0;
  for (let k = -reach; k <= reach; k++) sum += list[around(k, n)];
  return list.map((_, i) => {
    const mean = sum / (reach * 2 + 1);
    sum += list[around(i + reach + 1, n)] - list[around(i - reach, n)];
    return mean;
  });
}

/** Raises what is too steep until nothing is: each spot is at least its neighbour less the most it may drop. */
function gentle(list: number[], most: number): number[] {
  const n = list.length;
  const out = [...list];
  for (let i = 0; i < n * 2; i++) out[i % n] = Math.max(out[i % n], out[around(i - 1, n)] - most);
  for (let i = n * 2; i > 0; i--) out[i % n] = Math.max(out[i % n], out[around(i + 1, n)] - most);
  return out;
}

export function layRailway(
  course: readonly Point[], [station, ...halts]: readonly HaltPlan[], streams: readonly Stream[], ground: (x: number, z: number) => number,
): Railway {
  const laid = curve(course, STEP, true, FINE);
  const [xs, zs] = [0, 1].map((k) => evened(evened(laid.map((p) => p[k]), EASED), EASED));
  const line = xs.map((x, i): Point => [x, zs[i]]);
  const n = line.length;
  const crossings = findCrossings(line, streams);
  const land = evened(evened(line.map(([x, z]) => ground(x, z) + 0.4), 45), 30);
  for (const c of crossings) {
    for (let i = c.from; i <= c.to; i++) land[around(i, n)] = Math.max(land[around(i, n)], c.water + CLEAR);
  }
  const nearest = ([a, b]: Point): number => line.reduce((best, [x, z], i) =>
    (Math.hypot(x - a, z - b) < Math.hypot(line[best][0] - a, line[best][1] - b) ? i : best), 0);
  const most = STEEPEST * STEP * 0.92; // easing the corners off lowers a crest a little, so start slightly gentler
  let high = gentle(land, most);
  for (const { at } of halts) {
    const spots = Array.from({ length: (LEVEL[1] - LEVEL[0]) / STEP }, (_, k) => around(nearest(at) + LEVEL[0] / STEP + k, n));
    const even = Math.max(...spots.map((i) => high[i]));
    for (const i of spots) high[i] = even;
    high = gentle(high, most);
  }
  const y = evened(high, 14);
  const stops = [station, ...halts].map(({ name, at }) => ({ name, at: nearest(at) * STEP }));
  return { length: n * STEP, x: line.map((p) => p[0]), y, z: line.map((p) => p[1]), crossings, stops };
}

function findCrossings(line: readonly Point[], streams: readonly Stream[]): Crossing[] {
  const found: Crossing[] = [];
  for (const s of streams) {
    let best = { gap: Infinity, i: 0, water: 0 };
    line.forEach(([x, z], i) => {
      for (const p of s.spots) {
        const gap = Math.hypot(p.x - x, p.z - z);
        if (gap < best.gap) best = { gap, i, water: p.y };
      }
    });
    if (best.gap > 1) continue;
    const half = Math.ceil((s.half + 3.2) / STEP);
    found.push({ at: best.i, from: best.i - half, to: best.i + half, stream: s.name, water: best.water });
  }
  return found;
}

/**
 * A spot on the line, any number of units along. A smooth curve is drawn through the spots we
 * keep (a cubic B-spline), so that place, heading and slope all change without a corner. With
 * straight pieces the train turned in jerks, and the camera with it.
 */
export function along(r: Railway, distance: number): { x: number; y: number; z: number; turn: number; climb: number } {
  const n = r.x.length;
  const s = (((distance / r.length) % 1) + 1) % 1 * n;
  const i = Math.floor(s);
  const t = s - i;
  const spots = [around(i - 1, n), around(i, n), around(i + 1, n), around(i + 2, n)];
  const place = [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6];
  const way = [-((1 - t) ** 2) / 2, (3 * t ** 2 - 4 * t) / 2, (-3 * t ** 2 + 2 * t + 1) / 2, t ** 2 / 2];
  const sum = (list: number[], by: number[]): number => spots.reduce((all, spot, k) => all + list[spot] * by[k], 0);
  const [dx, dy, dz] = [sum(r.x, way), sum(r.y, way), sum(r.z, way)];
  return {
    x: sum(r.x, place), y: sum(r.y, place), z: sum(r.z, place),
    turn: Math.atan2(dx, dz), climb: Math.atan2(dy, Math.hypot(dx, dz)),
  };
}
