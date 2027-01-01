import type { Color, Vector3 } from 'three';
import { GOLD, TURN, V, along, clamp, colour, ease, lerp, steps } from './frame.ts';
import type { Frame, Kit } from './frame.ts';
import type { Corner, Hold } from './mesh.ts';

export type Tip = 'round' | 'point' | 'notch' | 'blunt' | 'teeth';
export interface PetalShape {
  len: number;
  wid: number;
  /** The angle from the flower's axis at its base … */
  a0: number;
  /** … and at its tip (more than a0: it curls back; less: it curls in). */
  a1?: number;
  tip?: Tip;
  /** How far its sides are raised (or, below zero, folded back). */
  cup?: number;
  /** Start this far out from the axis, and this far forward. */
  r?: number;
  y?: number;
  shade?: [number, number];
  /** How much of the second color at the base and at the tip. */
  edge?: [number, number];
  /** A color of its own at the base, reaching this far along (0 to 1). */
  eye?: [string, number];
  /** All of it in a color of its own. */
  own?: string;
  /** The very tip in a color of its own. */
  tipC?: string;
  /** A stripe down the middle, in its own color. */
  stripe?: string;
  /** Narrowed to a claw at the base (0 to 1: how wide it still is there). */
  base?: number;
  /** Ruffled: how far its edges wander. */
  wavy?: number;
  /** For petals by the dozen: no fold down the middle. */
  plain?: boolean;
  /** How tightly it shuts in the bud: the angle it closes to. */
  bud?: number;
  /** A quarter turn or less of twist toward the tip. */
  twist?: number;
  /** Turns with the whole flower instead of about its own base. */
  still?: Vector3;
}

const WIDTH: Record<Tip, [number, number][]> = {
  round: [
    [0.42, 0.86],
    [0.72, 1],
    [1, 0.95],
  ],
  point: [
    [0.36, 0.95],
    [0.5, 1],
    [0.76, 0.66],
    [1, 0.02],
  ],
  notch: [
    [0.45, 0.82],
    [0.8, 1],
    [1, 1],
  ],
  blunt: [
    [0.45, 0.88],
    [0.8, 0.98],
    [1, 0.95],
  ],
  teeth: [
    [0.42, 0.78],
    [0.78, 1],
    [1, 1],
  ],
};
const cap = (w: number, sharp = 2) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(w), sharp)), 1 / sharp);
/** How far along the petal reaches at `w` across it: this is the outline of its tip. */
const REACH: Record<Tip, (w: number) => number> = {
  round: (w) => 0.66 + 0.34 * cap(w, 2.1),
  point: () => 1,
  notch: (w) => 0.72 + 0.28 * cap(w, 2.6) - 0.13 * Math.exp(-((w / 0.24) ** 2)),
  blunt: (w) => 0.84 + 0.16 * cap(w, 4),
  teeth: (w) => 0.72 + 0.215 * cap(w, 5) + 0.065 * Math.cos((w / 0.36) * Math.PI),
};
/** Across the petal the corners crowd toward its edges, where its outline turns. */
const across = (j: number, n: number) => Math.sin(((j / n) * 2 - 1) * Math.PI * 0.5);

/** The marks on a petal: an eye at its base, a stripe, a tip, each running softly and a little unevenly into the rest. */
function marks(k: Kit, o: PetalShape) {
  const [eye, all, tipC, stripe] = [
    o.eye && colour(o.eye[0]),
    o.own && colour(o.own),
    o.tipC && colour(o.tipC),
    o.stripe && colour(o.stripe),
  ];
  const ph = eye || stripe ? k.rng() * 6 : 0;
  return (t: number, w: number): [Color | undefined, number] => {
    if (all) return [all, 1];
    if (tipC && t > 0.72) return [tipC, ease(0.76, 0.92, t)];
    if (stripe && Math.abs(w) < 0.34) return [stripe, (1 - ease(0.06, 0.3, Math.abs(w) + t * 0.08)) * (1 - ease(0.7, 0.95, t))];
    if (!eye) return [undefined, 0];
    const reach = o.eye![1] * (1.08 + 0.16 * Math.sin(w * 9 + ph) - 0.2 * w * w);
    return [eye, 1 - ease(reach * 0.72, reach * 1.22, t)];
  };
}

/** One petal, in the plant's color: bent along its length, cupped across it, a soft crease down the middle, its rim never quite even. */
export function petal(k: Kit, F: Frame, az: number, o: PetalShape) {
  const { len, a0 } = o;
  const a1 = o.a1 ?? a0;
  const half = o.wid / 2;
  const tip = o.tip ?? 'round';
  const [out, side] = [F.out(az), F.out(az + Math.PI / 2)];
  const hinge = F.at(o.r ?? 0, az, o.y ?? 0);
  const [s0, s1] = o.shade ?? [0.74, 1];
  const [e0, e1] = o.edge ?? [0, 1];
  const cup = o.cup ?? 0.12;
  const mark = marks(k, o);
  const ph = k.rng() * 6;
  const da = a1 - a0;
  const width: [number, number][] = [[0, o.base ?? 0.3], ...WIDTH[tip]];
  const wave = (o.wavy ?? 0) + (o.plain ? 0.015 : 0.03);
  const nt = steps(k, len, 5, 16);
  const nw = Math.round(steps(k, o.wid, 4, tip === 'teeth' ? 18 : 12) / 2) * 2;
  const at = (i: number, j: number): Corner => {
    const w = across(j, nw);
    const t = (i / nt) * REACH[tip](w);
    const a = a0 + da * t;
    const [r, y] =
      Math.abs(da) < 0.02
        ? [Math.sin(a0) * t, Math.cos(a0) * t]
        : [(Math.cos(a0) - Math.cos(a)) / da, (Math.sin(a) - Math.sin(a0)) / da];
    const nrm = out.clone().multiplyScalar(-Math.cos(a)).addScaledVector(F.y, Math.sin(a));
    const way = out.clone().multiplyScalar(Math.sin(a)).addScaledVector(F.y, Math.cos(a));
    const s = o.twist ? side.clone().applyAxisAngle(way, o.twist * t) : side;
    const wide = w * along(width, t);
    const crease = o.plain ? 0 : 0.07 * Math.exp(-((w / 0.16) ** 2)) * Math.sin(Math.min(1, t * 1.1) * Math.PI);
    const rim = wave * Math.abs(w) ** 1.5 * t * (Math.sin(t * 9 + w * 4 + ph) + 0.5 * Math.sin(t * 17 - w * 7 + ph * 2));
    const lift = (cup * wide * wide * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) - crease + rim) * half;
    const [own, mix] = mark(t, w);
    return {
      p: hinge
        .clone()
        .addScaledVector(out, r * len)
        .addScaledVector(F.y, y * len)
        .addScaledVector(s, wide * half)
        .addScaledVector(nrm, lift),
      shade: lerp(s0, s1, Math.pow(t, 0.7)) * (1 - 0.05 * Math.abs(w)),
      edge: clamp(lerp(e0, e1, Math.pow(t, 1.5))),
      own,
      mix,
      t,
      w,
    };
  };
  const rows = Array.from({ length: nt + 1 }, (_, i) => Array.from({ length: nw + 1 }, (_, j) => at(i, j)));
  const shut = Math.max(0, a0 * 0.6 + a1 * 0.4 - (o.bud ?? 0.1));
  const h: Hold = o.still ? { hinge: o.still } : { hinge, axis: V().crossVectors(out, F.y).normalize(), close: shut };
  k.m.sheet(rows, h);
}

export interface RingShape extends PetalShape {
  n: number;
  /** Which way the first petal points. */
  from?: number;
  /** How uneven they are (0 to 1). */
  uneven?: number;
}
/** Petals in a ring, no two quite alike. */
export function ring(k: Kit, F: Frame, o: RingShape) {
  const from = o.from ?? k.rng() * TURN;
  const u = o.uneven ?? 1;
  const j = () => (k.rng() - 0.5) * u;
  for (let i = 0; i < o.n; i++) {
    const da = j() * 0.14;
    const size = {
      wid: o.wid * (1 + j() * 0.16),
      len: o.len * (1 + j() * 0.16),
      a0: o.a0 + da,
      a1: (o.a1 ?? o.a0) + da + j() * 0.16,
    };
    petal(k, F, from + (i / o.n) * TURN + (j() * 0.9) / Math.max(5, o.n), { ...o, ...size });
  }
}

type Whorls = Omit<PetalShape, 'a0' | 'a1'> & {
  n: number;
  a: [number, number];
  curl?: number;
  small?: number;
  r0?: number;
  rise?: number;
  /** Below 1: more of its petals stand up in the middle. */
  fill?: number;
};
/** Petals winding in to a full heart, outermost first: `a` runs from the outer petals' angle to the inner ones'. */
export function whorls(k: Kit, F: Frame, o: Whorls) {
  const from = k.rng() * 6;
  for (let i = 0; i < o.n; i++) {
    const f = i / Math.max(1, o.n - 1);
    const a = Math.acos(lerp(Math.cos(o.a[0]), Math.cos(o.a[1]), Math.pow(f, o.fill ?? 1))) + (k.rng() - 0.5) * 0.12;
    const size = lerp(1, o.small ?? 0.5, f) * (1 + (k.rng() - 0.5) * 0.14);
    const place = { r: (o.r0 ?? 0.08) * o.len * (1 - f), y: (o.y ?? 0) + f * (o.rise ?? 0.15) * o.len };
    petal(k, F, from + i * GOLD, { ...o, len: o.len * size, wid: o.wid * size, a0: a, a1: a + (o.curl ?? -0.3), ...place });
  }
}

export interface FloretShape {
  full?: boolean;
  n: number;
  r: number;
  /** How wide each petal is for its length. */
  w?: number;
  /** The angle from the axis its petals open to. */
  a?: number;
  eye?: string;
  /** How big the eye is for the flower. */
  eyeR?: number;
  tip?: 'round' | 'point' | 'notch';
  edge?: [number, number];
  from?: number;
  shade?: [number, number];
}
/** The petals of a tiny flower of a head. */
export function floretPetals(k: Kit, F: Frame, o: FloretShape) {
  const a = o.a ?? 1.4;
  const from = o.from ?? k.rng() * 6;
  for (let i = 0; i < o.n; i++) {
    const j = () => 1 + (k.rng() - 0.5) * 0.12;
    petal(k, F, from + (i / o.n) * TURN, {
      len: o.r * j(),
      wid: (o.w ?? 0.8) * o.r * j(),
      a0: a - 0.14,
      a1: a + 0.16,
      tip: o.tip ?? 'round',
      base: 0.34,
      cup: 0.18,
      plain: true,
      edge: o.edge ?? [0, 0],
      shade: o.shade ?? [0.8, 1],
      still: F.o,
    });
  }
}
