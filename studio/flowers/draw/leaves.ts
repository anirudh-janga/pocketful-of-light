import type { Color, Vector3 } from 'three';
import { Frame, TURN, UP, V, along, clamp, colour, lerp, steps } from './frame.ts';
import type { Kit } from './frame.ts';
import type { Corner, Hold, KindName, PlantMesh } from './mesh.ts';

export type Skin = 'broad' | 'plain' | 'strap';
const BROAD = new Set(['ovate', 'heart', 'spoon']);
const STRAP = new Set(['strap', 'blade', 'ribbon', 'thin']);
/** Whatever a lily's or an iris's leaf is shaped like, its veins run side by side from end to end. */
export const skinOf = (shape: string, parallel = false): Skin =>
  parallel || STRAP.has(shape) ? 'strap' : BROAD.has(shape) ? 'broad' : 'plain';
const kindOf = (s?: Skin): KindName => (s === 'strap' ? 'strap' : 'broad');
const across = (n: number) => Array.from({ length: n + 1 }, (_, j) => (j / n) * 2 - 1);

interface BladeShape {
  droop: number;
  keel?: number;
  twist?: number;
  dark?: number;
  flat?: boolean;
  rib?: boolean;
  skin?: Skin;
}
/**
 * A leaf made the way a real one is: a midrib from stalk to tip with half a blade on either side, folded up a little
 * from it, arching over toward its tip, and swelling softly between its veins.
 */
export function leafBlade(
  m: PlantMesh,
  base: Vector3,
  dir: Vector3,
  sideIn: Vector3,
  len: number,
  half: number,
  stations: readonly (readonly [number, number])[],
  color: Color,
  o: BladeShape & { fine?: number },
) {
  const side = sideIn.clone().normalize();
  const up = V().crossVectors(side, dir);
  if (up.y < 0) up.negate();
  up.normalize();
  const fine = o.fine ?? 1;
  const nt = Math.max(3, Math.round(clamp(len / 0.008, 7, 22) * fine));
  const nw = Math.max(2, Math.round((half > 0.012 ? 8 : 4) * fine));
  const broad = o.skin !== 'strap' && half > 0.01;
  const ph = (base.x * 91 + dir.x * 37 + dir.z * 53) % 6;
  const rows = Array.from({ length: nt + 1 }, (_, i) =>
    across(Math.round(nw / 2) * 2).map((w): Corner => {
      const t = i / nt;
      const a = (o.twist ?? 0) * t;
      const sd = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
      const u = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, -Math.sin(a));
      const wide = Math.max(0, along(stations, t)) * half * (1 + 0.04 * Math.sin(t * 15 + ph + w));
      const swell = broad
        ? 0.05 * half * Math.abs(w) * (1 - Math.abs(w)) * 4 * Math.cos((t * 7 - Math.abs(w) * 1.6) * TURN) * Math.sin(t * Math.PI)
        : 0;
      const wave = 0.07 * half * Math.abs(w) ** 2 * Math.sin(t * 11 + ph + Math.sign(w));
      const lift = Math.abs(w) ** 1.3 * wide * (o.keel ?? 0.2) * (o.flat ? 1.2 : 1.6) + swell + wave;
      const p = base
        .clone()
        .addScaledVector(dir, len * t)
        .addScaledVector(UP, -o.droop * len * t * t)
        .addScaledVector(sd, w * wide)
        .addScaledVector(u, lift);
      return { p, shade: lerp(o.dark ?? 0.74, 1.08, t), t, w };
    }),
  );
  m.sheet(rows, { petal: false, color, kind: kindOf(o.skin) });
}

interface Kite {
  up?: Vector3;
  c?: string | Color;
  own?: string;
  shade?: [number, number];
  edge?: [number, number];
  hinge?: Vector3;
  at?: number;
  fold?: number;
  bend?: number;
  skin?: Skin;
}
/** A small flap folded along its middle, from a point outward: small petals, lips, buds, leaflets and tufts. `wid` is its whole width. */
export function kite(k: Kit, p: Vector3, d: Vector3, len: number, wid: number, o: Kite = {}) {
  const s = V().crossVectors(d, o.up ?? UP);
  if (s.lengthSq() < 1e-6) s.set(1, 0, 0);
  s.normalize();
  const n = V().crossVectors(s, d).normalize();
  const peak = clamp(o.at ?? 0.6, 0.15, 0.85);
  const [s0, s1] = o.shade ?? [0.78, 1.05];
  const [e0, e1] = o.edge ?? [0, 0];
  const own = o.own ? colour(o.own) : undefined;
  const nt = steps(k, len, 4, 11);
  const nw = Math.round(steps(k, wid, wid < len * 0.12 ? 2 : 4, 8) / 2) * 2;
  const grow = (t: number) =>
    t < peak ? Math.sin((t / peak) * Math.PI * 0.5) ** 0.85 : Math.cos(((t - peak) / (1 - peak)) * Math.PI * 0.5) ** 0.8;
  const rows = Array.from({ length: nt + 1 }, (_, i) =>
    across(nw).map((w): Corner => {
      const t = i / nt;
      const wide = Math.max(0.04 * (1 - t), grow(t)) * wid * 0.5;
      const lift = (o.fold ?? 0.25) * Math.abs(w) ** 1.4 * wide + (o.bend ?? 0) * len * t * t;
      return {
        p: p
          .clone()
          .addScaledVector(d, len * t)
          .addScaledVector(s, w * wide)
          .addScaledVector(n, lift),
        shade: lerp(s0, s1, t),
        edge: lerp(e0, e1, t),
        own,
        t,
        w,
      };
    }),
  );
  const color = typeof o.c === 'string' ? colour(o.c) : o.c;
  const h: Hold = color ? { petal: false, color, kind: o.skin ? kindOf(o.skin) : 'plain' } : { hinge: o.hinge ?? p };
  k.m.sheet(rows, h);
}

interface Oval {
  side?: Vector3;
  c?: string | Color;
  droop?: number;
  dark?: number;
  wide?: [number, number];
  skin?: Skin;
}
/** A broad leaf, rounded along its sides and curving over. */
export function oval(k: Kit, p: Vector3, d: Vector3, len: number, half: number, o: Oval = {}) {
  const side = (o.side ?? V().crossVectors(d, UP)).clone();
  if (side.lengthSq() < 1e-9) side.set(1, 0, 0);
  const [w0, w1] = o.wide ?? [0.9, 0.95];
  const c = typeof o.c === 'string' ? colour(o.c) : (o.c ?? k.leaf);
  const skin = o.skin ?? skinOf('ovate', k.m.parallel);
  leafBlade(
    k.m,
    p,
    d,
    side,
    len,
    half,
    [
      [0, 0.08],
      [0.3, w0],
      [0.66, w1 * 0.95],
      [0.9, w1 * 0.45],
      [1, 0],
    ],
    c,
    {
      droop: o.droop ?? 0.25,
      dark: 0.74 * (o.dark ?? 1),
      twist: (k.rng() - 0.5) * 0.3,
      skin,
      fine: k.fine * (len < 0.05 ? 0.75 : 1),
    },
  );
}

/** The green cup of pointed sepals behind a flower. */
export function calyx(
  k: Kit,
  F: Frame,
  o: { n?: number; len: number; wid: number; a?: number; a1?: number; r?: number; c?: string },
) {
  const color = o.c ? colour(o.c) : k.leaf;
  const n = o.n ?? 5;
  const from = k.rng() * 6;
  const a0 = o.a ?? 1.5;
  const a1 = o.a1 ?? a0;
  const nt = steps(k, o.len, 4, 9);
  for (let i = 0; i < n; i++) {
    const az = from + (i / n) * TURN;
    const [out, s] = [F.out(az), F.out(az + Math.PI / 2)];
    const p = F.at(o.r ?? 0, az, -o.len * 0.06);
    const rows = Array.from({ length: nt + 1 }, (_, q) => {
      const t = q / nt;
      const a = lerp(a0, a1, t);
      if (q) p.addScaledVector(out, (Math.sin(a) * o.len) / nt).addScaledVector(F.y, (Math.cos(a) * o.len) / nt);
      const back = out.clone().multiplyScalar(-Math.cos(a)).addScaledVector(F.y, Math.sin(a));
      const wide =
        along(
          [
            [0, 0.5],
            [0.35, 1],
            [0.7, 0.62],
            [1, 0.03],
          ],
          t,
        ) *
        o.wid *
        0.5;
      return across(4).map((w): Corner => ({
        p: p
          .clone()
          .addScaledVector(s, w * wide)
          .addScaledVector(back, w * w * wide * 0.3),
        shade: lerp(0.8, 1.06, t),
        t,
        w,
      }));
    });
    k.m.sheet(rows, { petal: false, color, kind: 'strap' });
  }
}
