import { readFileSync } from 'node:fs';
import { Color } from 'three';
import { GOLD, TURN, V, clamp, lerp, steps, through } from './frame.ts';
import type { Frame, Kit } from './frame.ts';
import { WIDE } from './mesh.ts';
import type { Corner } from './mesh.ts';
import { bead } from './stems.ts';

/**
 * Petals measured from photographs: each has the outline of a real petal (`petals.json`), and the studio reads its
 * markings (a yellow stripe, a white blotch) from the same picture. Here it is bent into shape and set in the flower.
 */
interface Cut {
  from: string;
  tile: number[];
  rows?: number[][];
}
const cuts = JSON.parse(readFileSync(new URL('./petals.json', import.meta.url), 'utf8')) as Record<string, Cut>;
export type RaySection = readonly [along: number, left: number, middle: number, right: number, tileRow: number];

export interface PhotoPetal {
  len: number;
  /** Wider or narrower than in the picture. */
  wide?: number;
  shade?: number;
  /** The angle from the flower's axis at its base, and at its tip. */
  a0: number;
  a1?: number;
  /** How far its sides are raised. */
  cup?: number;
  /** Ruffled: how far its edges wander. */
  wavy?: number;
  twist?: number;
  /** How far out from the axis and how far forward it starts. */
  r?: number;
  y?: number;
  edge?: [number, number];
  rows?: number[];
  contour?: readonly RaySection[];
  /** The other way round. */
  flip?: boolean;
}

export function photoPetal(k: Kit, F: Frame, name: string, az: number, o: PhotoPetal) {
  const {
    tile: [tx, ty, tw, th],
    rows: all,
  } = cuts[name];
  const cols = Array.from({ length: 6 }, (_, c) => all!.map((r) => r[c]));
  const { len, a0 } = o;
  const da = (o.a1 ?? a0) - a0;
  const wide = o.wide ?? 1;
  const half = Math.max(...all!.map((r) => Math.abs(r[1] - r[5]))) * 0.5 * wide;
  const cupped = o.cup ?? 0.12;
  const [out, side] = [F.out(az), F.out(az + Math.PI / 2)];
  const hinge = F.at(o.r ?? 0, az, o.y ?? 0);
  const ph = k.rng() * 6;
  const [e0, e1] = o.edge ?? [0, 0.3];
  const nt = steps(k, len, 10, 24);
  const nw = Math.round(steps(k, half * len * 2, 4, 20) / 2) * 2;
  const at = (i: number, j: number): Corner => {
    const [v, u] = [i / nt, j / nw];
    const [la, lc, ma, mc, ra, rc] = cols.map((c) => through(c, v * 8));
    const f = Math.abs(u * 2 - 1);
    const t = lerp(ma, u < 0.5 ? la : ra, f * f);
    const c = lerp(mc, u < 0.5 ? lc : rc, f) * wide * (o.flip ? -1 : 1);
    const a = a0 + da * t;
    const [r, y] =
      Math.abs(da) < 0.02
        ? [Math.sin(a0) * t, Math.cos(a0) * t]
        : [(Math.cos(a0) - Math.cos(a)) / da, (Math.sin(a) - Math.sin(a0)) / da];
    const nrm = out.clone().multiplyScalar(-Math.cos(a)).addScaledVector(F.y, Math.sin(a));
    const way = out.clone().multiplyScalar(Math.sin(a)).addScaledVector(F.y, Math.cos(a));
    const s = o.twist ? side.clone().applyAxisAngle(way, o.twist * t) : side;
    const w = clamp(c / half, -1.2, 1.2);
    const rim = (o.wavy ?? 0.03) * Math.abs(w) * t * (Math.sin(t * 9 + w * 4 + ph) + 0.4 * Math.sin(t * 19 - w * 8 + ph));
    const lift =
      (cupped * w * w * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) +
        rim -
        0.05 * Math.exp(-((w / 0.14) ** 2)) * Math.sin(clamp(t) * Math.PI)) *
      half *
      len;
    return {
      p: hinge
        .clone()
        .addScaledVector(out, r * len)
        .addScaledVector(F.y, y * len)
        .addScaledVector(s, c * len)
        .addScaledVector(nrm, lift),
      shade: (o.shade ?? 1) * lerp(0.8, 1, Math.pow(clamp(t), 0.6)),
      edge: lerp(e0, e1, clamp(t) ** 1.5),
      t,
      w,
      photo: [tx + tw * lerp(0.05, 0.95, u), ty + th * lerp(0.02, 0.98, v)],
    };
  };
  const rows = Array.from({ length: nt + 1 }, (_, i) => Array.from({ length: nw + 1 }, (_, j) => at(i, j)));
  k.m.sheet(rows, { hinge, axis: V().crossVectors(out, F.y).normalize(), close: Math.max(0, a0 * 0.6 + (a0 + da) * 0.4 - 0.1) });
}

/** Such petals in a ring, taking turns between the pictures and flipped now and then, so that no two match. */
export function photoRing(k: Kit, F: Frame, names: string[], o: PhotoPetal & { n: number; from?: number; uneven?: number }) {
  const from = o.from ?? k.rng() * TURN;
  const j = () => (k.rng() - 0.5) * (o.uneven ?? 1);
  for (let i = 0; i < o.n; i++) {
    const lean = j() * 0.14;
    photoPetal(
      k,
      F,
      names[(i + Math.floor(i / names.length)) % names.length],
      from + (i / o.n) * TURN + (j() * 0.9) / Math.max(5, o.n),
      {
        ...o,
        len: o.len * (1 + j() * 0.14),
        wide: (o.wide ?? 1) * (1 + j() * 0.14),
        a0: o.a0 + lean,
        a1: (o.a1 ?? o.a0) + lean + j() * 0.16,
        flip: k.rng() < 0.5,
      },
    );
  }
}

/** The middle of a daisy: hundreds of florets wound in spirals, each in the color the photograph has there. */
export function photoDisc(k: Kit, F: Frame, name: string, r: number, high: number) {
  const {
    tile: [tx, ty, tw, th],
  } = cuts[name];
  const n = Math.round((r > 0.05 ? 620 : 190) * k.fine);
  const from = k.rng() * 6;
  const white = new Color('#ffffff');
  for (let i = 0; i < n; i++) {
    const f = Math.sqrt((i + 0.5) / n);
    const az = i * GOLD;
    const a = f * 1.5;
    // the heart of a sunflower is a shallow dish, with a raised ring of open florets round it
    const dish = r > 0.05 ? 0.35 * Math.exp(-((f / 0.45) ** 2)) : 0;
    const p = F.at(Math.sin(a) * r, az, (Math.cos(a) - dish) * high);
    const way = F.y.clone().addScaledVector(F.out(az), f * f * 0.9);
    const photo: [number, number] = [
      tx + tw * (0.5 + 0.45 * f * Math.cos(az + from)),
      ty + th * (0.5 + 0.45 * f * Math.sin(az + from)),
    ];
    const before = k.m.info.length;
    bead(
      k,
      p,
      way,
      (r / Math.sqrt(n)) * lerp(0.75, 1.08, f),
      lerp(1, 2.1, f),
      { petal: false, color: white, kind: 'grain' },
      lerp(1.05, 0.9, f),
    );
    for (let q = before; q < k.m.info.length; q += WIDE) [k.m.info[q + 9], k.m.info[q + 10]] = photo;
  }
}
