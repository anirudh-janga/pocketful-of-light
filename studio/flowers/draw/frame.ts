import { Color, Vector2, Vector3 } from 'three';
import { createRng, lerp } from './random.ts';
import type { PlantMesh } from './mesh.ts';

export { Vector2 };
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const UP = V(0, 1, 0);
export const GOLD = 2.39996;
export const TURN = Math.PI * 2;
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const ease = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const known = new Map<string, Color>();
export const colour = (c: string) => known.get(c) ?? known.set(c, new Color(c)).get(c)!;
export { createRng, lerp };

/** What a plant is drawn with: its mesh, its own chance, its height and its greens. */
export interface Kit {
  m: PlantMesh;
  rng: () => number;
  /** (From the recipes' first life as shapes for a phone: here every plant is near and drawn in full.) */
  far: boolean;
  q: number;
  /** How fine its surfaces are: 1 for a portrait, less for the lighter copies. */
  fine: number;
  h: number;
  stem: Color;
  leaf: Color;
}

/** Where a flower sits and which way it faces: `y` out of its face, `u` up the face, `x` to its right. */
export class Frame {
  readonly o: Vector3;
  readonly y: Vector3;
  readonly u: Vector3;
  readonly x: Vector3;
  constructor(o: Vector3, face: Vector3, roll = 0) {
    this.o = o;
    this.y = face.clone().normalize();
    const up = Math.abs(this.y.y) > 0.985 ? V(0, 0, 1) : UP;
    this.u = up.clone().addScaledVector(this.y, -up.dot(this.y)).normalize();
    if (roll) this.u.applyAxisAngle(this.y, roll);
    this.x = V().crossVectors(this.u, this.y);
  }
  /** Outward across the face, `az` round from the right (a quarter turn is up). */
  out(az: number) {
    return this.x.clone().multiplyScalar(Math.cos(az)).addScaledVector(this.u, Math.sin(az));
  }
  /** The point `r` out at `az`, `y` forward of the face. */
  at(r: number, az: number, y = 0) {
    return this.o
      .clone()
      .addScaledVector(this.x, r * Math.cos(az))
      .addScaledVector(this.u, r * Math.sin(az))
      .addScaledVector(this.y, y);
  }
  move(y: number) {
    const f = new Frame(this.o.clone().addScaledVector(this.y, y), this.y);
    f.u.copy(this.u);
    f.x.copy(this.x);
    return f;
  }
}

/** A smooth curve through numbers, `x` counted in steps. */
export function through(v: readonly number[], x: number): number {
  const n = v.length - 1;
  const i = Math.min(n - 1, Math.max(0, Math.floor(x)));
  const f = x - i;
  const [b, c] = [v[i], v[i + 1]];
  const [a, d] = [v[i - 1] ?? 2 * b - c, v[i + 2] ?? 2 * c - b];
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}
/** The same through points given as [where, how much], without ever passing beyond its neighbors. */
export function along(v: readonly (readonly [number, number])[], x: number): number {
  const i =
    clamp(
      v.findIndex(([at]) => at >= x),
      1,
      v.length - 1,
    ) || v.length - 1;
  const [x0, y0] = v[i - 1];
  const [x1, y1] = v[i];
  const slope = (j: number) => {
    if (j <= 0 || j >= v.length - 1) {
      const k = j <= 0 ? 1 : v.length - 1;
      return ((v[k][1] - v[k - 1][1]) / (v[k][0] - v[k - 1][0])) * 1.2;
    }
    const a = (v[j][1] - v[j - 1][1]) / (v[j][0] - v[j - 1][0]);
    const b = (v[j + 1][1] - v[j][1]) / (v[j + 1][0] - v[j][0]);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const w = x1 - x0;
  const f = clamp((x - x0) / w);
  const [f2, f3] = [f * f, f * f * f];
  return (2 * f3 - 3 * f2 + 1) * y0 + (f3 - 2 * f2 + f) * w * slope(i - 1) + (3 * f2 - 2 * f3) * y1 + (f3 - f2) * w * slope(i);
}
/** How many steps a length is drawn in: more for a long one, within limits. */
export const steps = (k: Kit, size: number, lo: number, hi: number) =>
  Math.max(2, Math.round(clamp(size / 0.0042, lo, hi) * k.fine));
/** A direction on a ball: the i-th of n spread evenly from the pole down to `polar` radians. */
export function ballDir(i: number, n: number, polar: number, phase = 0): Vector3 {
  const y = 1 - ((i + 0.5) / n) * (1 - Math.cos(polar));
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  return V(Math.cos(i * GOLD + phase) * r, y, Math.sin(i * GOLD + phase) * r);
}
