// Small sums used everywhere. The same input always gives the same answer.
export const TAU = Math.PI * 2;

export const clamp = (x: number, low = 0, high = 1): number => Math.min(high, Math.max(low, x));

export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** 0 before `from`, 1 after `to`, and a soft step in between. Also works backwards. */
export function smooth(from: number, to: number, x: number): number {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
}

export function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Neighbouring spots ask for the same corners over and over, so the last answers are kept.
const KEPT = 1 << 14;
const keptX = new Float64Array(KEPT).fill(NaN); // no corner is NaN, so nothing is found until it is put there
const keptY = new Float64Array(KEPT);
const kept = new Float64Array(KEPT);
function corner(i: number, j: number): number {
  const at = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & (KEPT - 1);
  if (keptX[at] !== i || keptY[at] !== j) {
    keptX[at] = i;
    keptY[at] = j;
    kept[at] = hash(i, j);
  }
  return kept[at];
}

/** Smooth random hills, 0 to 1, about one to a unit. */
export function noise(x: number, y: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const s = x - i;
  const t = y - j;
  const u = s * s * (3 - 2 * s);
  const v = t * t * (3 - 2 * t);
  const near = mix(corner(i, j), corner(i + 1, j), u);
  const far = mix(corner(i, j + 1), corner(i + 1, j + 1), u);
  return mix(near, far, v);
}

/** Hills with smaller hills on them. */
export function hills(x: number, y: number, octaves = 4): number {
  let sum = 0;
  let size = 0.5;
  for (let k = 0; k < octaves; k++) {
    sum += size * noise(x, y);
    x = x * 2.03 + 17;
    y = y * 2.03 + 5;
    size *= 0.5;
  }
  return sum;
}

/** Sharp mountain ridges, 0 to 1. */
export function ridges(x: number, z: number): number {
  let size = 1;
  let often = 1 / 74;
  let sum = 0;
  let most = 0;
  let last = 1;
  for (let k = 0; k < 6; k++) {
    let q = 1 - Math.abs(noise(x * often + 13 + k * 7, z * often + 5) * 2 - 1);
    q = Math.pow(q, 1.35) * last;
    sum += q * size;
    most += size;
    last = clamp(q * 1.6, 0.25, 1);
    size *= 0.5;
    often *= 2.1;
  }
  return sum / most;
}

export type Point = readonly [x: number, z: number];

/** How far a spot is from a line of points, and how far along that line, 0 to 1. */
export function toLine(line: readonly Point[], x: number, z: number): { gap: number; along: number } {
  let gap = Infinity;
  let along = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1];
    const dx = line[i][0] - ax;
    const dz = line[i][1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < gap) {
      gap = d;
      along = (i - 1 + t) / (line.length - 1);
    }
  }
  return { gap, along };
}

/** A smooth line through every point, cut into even steps. `closed` joins the ends. */
export function curve(points: readonly Point[], step: number, closed = false, pieces = 40): Point[] {
  const n = points.length;
  const at = (i: number): Point => (closed ? points[(i + n) % n] : points[clamp(i, 0, n - 1)]);
  const fine: Point[] = [];
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < pieces; k++) {
      const t = k / pieces;
      const one = (p: number, q: number, r: number, s: number): number =>
        0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t);
      fine.push([one(a[0], b[0], c[0], d[0]), one(a[1], b[1], c[1], d[1])]);
    }
  }
  fine.push(at(spans));
  return even(fine, step, closed);
}

function even(line: readonly Point[], step: number, closed: boolean): Point[] {
  let length = 0;
  for (let i = 1; i < line.length; i++) length += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  const count = Math.max(1, Math.round(length / step));
  const each = length / count;
  const out: Point[] = [line[0]];
  let gone = 0;
  for (let i = 1; i < line.length && out.length < count; i++) {
    const [ax, az] = line[i - 1];
    const [bx, bz] = line[i];
    const d = Math.hypot(bx - ax, bz - az);
    while (d > 0 && out.length < count && gone + d >= out.length * each) {
      const t = (out.length * each - gone) / d;
      out.push([mix(ax, bx, t), mix(az, bz, t)]);
    }
    gone += d;
  }
  if (!closed) out.push(line[line.length - 1]);
  return out;
}
