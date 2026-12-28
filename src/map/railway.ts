import { curve } from '../lib/numbers.ts';
import type { Point } from '../lib/numbers.ts';
import type { Stream } from './streams.ts';
// The railway: a closed line whose height is worked out from the land it crosses, never
// steeper than a real one, and high enough over every stream for a bridge.
export const STEP = 0.5;
export const STEEPEST = 0.025; // see test/standards.ts
const CLEAR = 1.9; // rail above water at a bridge

export interface Crossing { at: number; from: number; to: number; stream: string; water: number }
export interface Railway {
  length: number;
  /** one spot every half unit or so */
  x: number[];
  y: number[];
  z: number[];
  crossings: Crossing[];
  station: number;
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
  course: readonly Point[], station: Point, streams: readonly Stream[], ground: (x: number, z: number) => number,
): Railway {
  const line = curve(course, STEP, true);
  const n = line.length;
  const crossings = findCrossings(line, streams);
  const land = evened(evened(line.map(([x, z]) => ground(x, z) + 0.4), 45), 30);
  for (const c of crossings) {
    for (let i = c.from; i <= c.to; i++) land[around(i, n)] = Math.max(land[around(i, n)], c.water + CLEAR);
  }
  // easing the corners off lowers a crest a little, so start slightly gentler and lift the whole
  const y = evened(gentle(land, STEEPEST * STEP * 0.92), 14);
  const near = line.reduce((best, [x, z], i) =>
    (Math.hypot(x - station[0], z - station[1]) < Math.hypot(line[best][0] - station[0], line[best][1] - station[1]) ? i : best), 0);
  return { length: n * STEP, x: line.map((p) => p[0]), y, z: line.map((p) => p[1]), crossings, station: near };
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
