import type * as THREE from 'three';
import { lerp } from '../draw/random.ts';
import { Frame, GOLD, UP, V, ballDir, kite, oval, smooth, stalk, thread, turned, type Kit, type Paint } from '../draw/parts.ts';
import type { Corner } from '../draw/mesh.ts';
import { blade, dir, type Plant, type Study } from './habits.ts';

/**
 * Plants grown for their leaves. Drawn in the plant's own tint: a leaf left without a colour takes
 * the shade the player planted; only a midrib, a plume or a bell has a colour of its own.
 */

/** A broad leaf, ribbed from stalk to tip: every rib a fold that catches the light. */
const ribbed = (
  k: Kit,
  p: THREE.Vector3,
  d: THREE.Vector3,
  len: number,
  half: number,
  o: { cols?: number; droop?: number; rim?: string; dark?: number } = {},
) => {
  const cols = k.far ? 2 : Math.max(2, Math.round((o.cols ?? 8) * Math.max(0.3, k.q) * 0.5) * 2);
  const outline: [number, number][] =
    k.far || k.q < 0.4
      ? [
          [0, 0.06],
          [0.32, 1],
          [0.7, 0.72],
          [1, 0],
        ]
      : [
          [0, 0.06],
          [0.14, 0.76],
          [0.36, 1],
          [0.6, 0.86],
          [0.82, 0.5],
          [1, 0],
        ];
  const s = V().crossVectors(d, UP).normalize();
  const n = V().crossVectors(s, d).normalize();
  const g = o.droop ?? 0.4;
  const dk = o.dark ?? 1;
  const P = (i: number, j: number) => {
    const [t, w0] = outline[i];
    const w = (j / cols) * 2 - 1;
    const rib = j % 2 ? 1 : -1;
    return {
      p: p
        .clone()
        .addScaledVector(d, len * t)
        .addScaledVector(UP, -g * len * t * t)
        .addScaledVector(s, w * w0 * half)
        .addScaledVector(n, (Math.abs(w) * 0.32 * w0 + rib * 0.035 * w0) * half),
      n: n
        .clone()
        .addScaledVector(d, g * t * 1.5)
        .addScaledVector(s, -w * 0.35 + rib * 0.42)
        .normalize(),
      c: [lerp(0.68, 1.06, Math.sqrt(t)) * (rib > 0 ? 1.08 : 0.82) * dk, 0] as Paint,
    };
  };
  smooth(
    k,
    outline.map((_, i) => Array.from({ length: cols + 1 }, (_, j) => P(i, j))),
    { petal: false, color: k.leaf, kind: 'strap' },
  );
};
interface Frond {
  n: number;
  len: number;
  rise: [number, number];
  wide: number;
  pairs: number;
  rib?: string;
  droop: number;
}
/** A shuttlecock of fronds, each cut into narrow leaflets that shorten to a point. */
const fronds =
  (o: Frond): Study =>
  (k) => {
    const n = k.far ? Math.ceil(o.n * 0.6) : k.q < 0.4 ? Math.ceil(o.n * 0.8) : o.n;
    const pairs = k.far ? 4 : Math.max(6, Math.round(o.pairs * Math.max(0.4, k.q)));
    let top = 0;
    for (let i = 0; i < n; i++) {
      const az = (i / n) * Math.PI * 2 + (k.rng() - 0.5) * 0.4;
      const L = o.len * lerp(0.78, 1.12, k.rng()) * (i % 3 ? 1 : 0.86);
      const up = lerp(...o.rise, k.rng());
      const out = dir(az);
      const side = V(-Math.sin(az), 0, Math.cos(az));
      const spine = (t: number) =>
        out
          .clone()
          .multiplyScalar(0.01 + L * (Math.cos(up) * t + 0.22 * t * t))
          .setY(L * (Math.sin(up) * t - o.droop * t * t));
      for (let j = 0; j < (k.far ? 1 : 3); j++) {
        const m = k.far ? 1 : 3;
        thread(k, spine(j / m), spine((j + 1) / m), 0.0028 * (1 - j * 0.25), o.rib ?? k.leaf, { shade: [0.62, 0.8] });
      }
      for (let j = 0; j < pairs; j++) {
        const t = 0.12 + (j / pairs) * 0.86;
        const p = spine(t);
        const d = spine(Math.min(1, t + 0.05))
          .sub(p)
          .normalize();
        // Longest a third of the way up; the two sides a little out of step.
        const w = o.wide * L * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)), 0.8);
        for (const s of [-1, 1]) {
          const q = spine(Math.min(1, t + (s > 0 ? 0.03 : 0)));
          const e = side
            .clone()
            .multiplyScalar(s)
            .addScaledVector(d, 0.5)
            .add(V(0, -0.12, 0))
            .normalize();
          kite(k, q, e, w + 0.006, ((L * 0.86) / pairs) * (k.far ? 1.25 : 1.02), {
            up: UP,
            c: k.leaf,
            at: 0.36,
            fold: 0.35,
            shade: [lerp(0.66, 0.84, t), lerp(0.98, 1.12, t)],
          });
        }
      }
      kite(k, spine(0.96), spine(1).sub(spine(0.9)).normalize(), L * 0.07, 0.01, {
        up: UP,
        c: k.leaf,
        at: 0.4,
        shade: [0.95, 1.1],
      });
      top = Math.max(top, spine(0.7).y);
    }
    return top;
  };
interface Tussock {
  n: number;
  len: [number, number];
  half: number;
  rise: [number, number];
  droop: [number, number];
  plumes?: number;
  way?: number;
  stripe?: string;
  shape?: 'thin' | 'ribbon';
}
/** A clump of long arching blades, some with silky plumes over them. */
const tussock =
  (o: Tussock): Study =>
  (k) => {
    const n = Math.round(k.far ? o.n * 0.4 : o.n * Math.max(0.4, k.q));
    const wide = k.far ? 1.9 : Math.min(1.5, Math.sqrt(o.n / n));
    const face = 1.9;
    for (let i = 0; i < n; i++) {
      const az = o.way === undefined ? i * GOLD + k.rng() * 0.5 : face + (k.rng() - 0.5) * 2 * o.way;
      const L = lerp(...o.len, k.rng());
      const root = dir(i * GOLD).multiplyScalar(0.036 * Math.sqrt(k.rng()));
      const rise = lerp(...o.rise, k.rng());
      const g = lerp(...o.droop, k.rng());
      const d = dir(az, rise);
      blade(k, root, d, L, o.half * wide, { shape: o.shape ?? 'thin', droop: g, twist: (k.rng() - 0.5) * 0.5, dark: 0.6 });
      // (A stripe of the other green along the middle of the leaf.)
      if (o.stripe && !k.far && k.q > 0.5)
        blade(k, root.clone().add(V(0, 0.0016, 0)), d, L * 0.96, o.half * 0.3, {
          shape: o.shape ?? 'thin',
          droop: g,
          twist: 0,
          c: o.stripe,
        });
    }
    const m = k.far ? Math.ceil((o.plumes ?? 0) / 2) : (o.plumes ?? 0);
    for (let i = 0; i < m; i++) {
      const az = i * GOLD + 0.5;
      const tip = dir(az)
        .multiplyScalar(k.h * (0.08 + 0.2 * k.rng()))
        .setY(k.h * lerp(0.94, 1.14, k.rng()));
      const at = (t: number) => V(tip.x * t * t, tip.y * t, tip.z * t * t);
      stalk(k, at(0), at(0.5), 0.0022, k.leaf);
      stalk(k, at(0.5), at(1), 0.0016, k.leaf);
      const s = k.far ? 3 : Math.round(6 + 9 * k.q);
      for (let j = 0; j < s; j++) {
        const t = 0.72 + (j / s) * 0.28;
        kite(
          k,
          at(t),
          dir(j * GOLD, 0.95)
            .add(V(tip.x, 0, tip.z).multiplyScalar(1.4))
            .normalize(),
          0.05 * (1.1 - (t - 0.72)) * (k.far ? 1.4 : 1),
          0.0086 * (k.far ? 2 : 1),
          { up: UP, c: j % 3 ? '#d8c8a4' : '#c8b48e', at: 0.45, fold: 0.2, shade: [0.82, 1.1] },
        );
      }
    }
    return k.h;
  };

/** A low mound of round leaves on stalks. */
const mound = (
  k: Plant,
  n: number,
  one: (p: THREE.Vector3, d: THREE.Vector3, z: number, i: number) => void,
  o: { r: number; tall: [number, number]; stalkC?: THREE.Color },
) => {
  const m = k.far ? Math.ceil(n * 0.6) : k.q < 0.4 ? Math.ceil(n * 0.75) : n;
  for (let i = 0; i < m; i++) {
    const f = (i + 0.5) / m;
    const az = i * GOLD;
    const p = dir(az)
      .multiplyScalar(o.r * Math.sqrt(f))
      .setY(lerp(o.tall[1], o.tall[0], f) * (0.9 + 0.2 * k.rng()));
    if (!k.far) stalk(k, V(p.x * 0.2, 0, p.z * 0.2), p, 0.003, o.stalkC ?? k.leaf);
    one(p, dir(az, lerp(0.75, 0.12, f)), 0.86 + 0.28 * k.rng(), i);
  }
};

const box: Study = (k) => {
  // Clipped to a ball, but made of leaves: small ovals all over a dark, twiggy heart.
  const R = k.h * 0.5;
  const c = V(0, k.h * 0.5, 0);
  turned(k, new Frame(V(0, k.h * 0.1, 0), UP), {
    profile: [
      [0.2 * R, 0],
      [0.72 * R, 0.25 * R],
      [0.8 * R, 0.8 * R],
      [0.55 * R, 1.35 * R],
      [0, 1.55 * R],
    ],
    outside: true,
    shade: [0.1, 0.3],
  });
  const n = Math.round(1100 * Math.max(0.4, k.fine));
  const z = R * (6.4 / Math.sqrt(n));
  for (let i = 0; i < n; i++) {
    const v = ballDir(i, n, 2.75, 0.3)
      .addScaledVector(V(k.rng() - 0.5, k.rng() - 0.5, k.rng() - 0.5), 0.12)
      .normalize();
    // (Here and there a shoot the shears missed.)
    const out = R * (k.rng() < 0.06 ? 1.0 : 0.84 + 0.1 * k.rng());
    const p = c.clone().addScaledVector(v, out);
    const a = k.rng() * 6;
    const t = V()
      .crossVectors(v, Math.abs(v.y) > 0.9 ? V(1, 0, 0) : UP)
      .normalize();
    const d = t
      .clone()
      .multiplyScalar(Math.cos(a))
      .addScaledVector(V().crossVectors(v, t), Math.sin(a))
      .addScaledVector(v, 0.42)
      .normalize();
    const sh = lerp(0.72, 1.12, v.y * 0.5 + 0.5) * (0.9 + 0.2 * k.rng());
    oval(k, p.addScaledVector(d, -z * 0.4), d, z, z * 0.29, { side: V().crossVectors(d, v), dark: sh, droop: 0.05 });
  }
  return k.h;
};
const lambs: Study = (k) => {
  // Thick woolly tongues in pairs, each pair crossing the last, in two or three rosettes.
  const rose = k.far ? 1 : 3;
  for (let j = 0; j < rose; j++) {
    const at = j ? dir(j * 2.6 + 0.6).multiplyScalar(0.085) : V();
    const pairs = k.far ? 3 : j ? 3 : 5;
    for (let i = 0; i < pairs; i++)
      for (const s of [0, Math.PI]) {
        const f = i / pairs;
        const az = i * (Math.PI / 2 + 0.2) + s + j + (k.rng() - 0.5) * 0.3;
        const L = lerp(0.135, 0.07, f) * (j ? 0.85 : 1) * (0.9 + 0.2 * k.rng());
        const d = dir(az, lerp(0.16, 0.95, f));
        blade(
          k,
          at
            .clone()
            .addScaledVector(dir(az), 0.006)
            .setY(0.008 + f * 0.018),
          d,
          L,
          L * 0.205,
          { shape: 'spoon', droop: 0.22, keel: 0.45, dark: 0.8, rib: true },
        );
      }
  }
  return 0.1;
};
const hosta: Study = (k) => {
  mound(k, 14, (p, d, z) => ribbed(k, p, d, 0.175 * z, 0.066 * z, { droop: 0.5 }), { r: 0.085, tall: [0.07, k.h * 0.72] });
  return k.h;
};
const fern = fronds({ n: 9, len: 0.47, rise: [0.85, 1.2], wide: 0.2, pairs: 17, droop: 0.42 });
const grass = tussock({ n: 58, len: [0.42, 0.72], half: 0.0052, rise: [0.85, 1.45], droop: [0.25, 0.7], plumes: 6 });

export const FOLIAGE: Record<string, Study> = {
  grass,
  fern,
  hosta,
  'box-ball': box,
  'lambs-ear': lambs,
  'hakone-grass': tussock({
    n: 70,
    len: [0.26, 0.44],
    half: 0.0056,
    rise: [0.7, 1.2],
    droop: [0.5, 0.95],
    shape: 'ribbon',
    way: 1.15,
    stripe: '#5f8a34',
  }),
  'painted-fern': fronds({ n: 8, len: 0.4, rise: [0.42, 0.78], wide: 0.25, pairs: 13, droop: 0.32, rib: '#8a2f48' }),
  heuchera: (k) => {
    mound(
      k,
      17,
      (p, d, z) => {
        // Rounded, scalloped, and a little ruffled at the rim.
        const F = new Frame(p, V(d.x * 0.55, 1, d.z * 0.55));
        const r = 0.05 * z;
        const [az0, n, rings] = [Math.atan2(d.z, d.x), Math.round(63 * k.fine), Math.max(3, Math.round(7 * k.fine))];
        const rows = Array.from({ length: rings + 1 }, (_, i) =>
          Array.from({ length: n + 1 }, (_, j): Corner => {
            const q = i / rings;
            const a = 0.22 + (j / n) * (Math.PI * 2 - 0.44);
            const lobe = Math.abs(Math.sin((j / n) * 7 * Math.PI));
            const rr =
              r *
              q *
              (1 - q * q * 0.17 * (1 - lobe ** 0.55)) *
              (1 - 0.2 * Math.exp(-((Math.min(a, Math.PI * 2 - a) / 0.35) ** 2)));
            const v = V(Math.cos(az0 + Math.PI + a), 0, Math.sin(az0 + Math.PI + a));
            const at = p
              .clone()
              .addScaledVector(v, rr)
              .addScaledVector(F.y, 0.1 * r * q * (Math.sin(a * 5 + d.x * 9) * q + 0.5 * lobe))
              .addScaledVector(d, r * 0.35);
            at.y -= Math.max(0, v.dot(dir(az0))) * r * 0.35 * q;
            return { p: at, shade: lerp(0.72, 1.08, q) * lerp(0.82, 1.05, lobe), t: q, w: Math.cos((j / n) * 7 * Math.PI) };
          }),
        );
        k.m.sheet(rows, { petal: false, color: k.leaf, kind: 'plain' });
      },
      { r: 0.12, tall: [0.045, 0.125] },
    );
    const m = k.far ? 2 : 4;
    for (let i = 0; i < m; i++) {
      const az = i * GOLD + 1;
      const tip = dir(az)
        .multiplyScalar(0.05 + 0.05 * k.rng())
        .setY(k.h * lerp(1.2, 1.55, k.rng()));
      const at = (t: number) => V(tip.x * t * t, tip.y * t, tip.z * t * t);
      stalk(k, at(0), at(0.55), 0.0016 * (k.far ? 1.6 : 1), k.leaf);
      stalk(k, at(0.55), at(1), 0.0014 * (k.far ? 1.6 : 1), k.leaf);
      const b = k.far ? 4 : 13;
      for (let j = 0; j < b; j++) {
        const p = at(0.62 + (j / b) * 0.38);
        const e = p.clone().add(dir(j * GOLD).multiplyScalar(0.012 * (1.2 - j / b)));
        if (!k.far && k.q > 0.5) thread(k, p, e, 0.0007, '#9a4a5a');
        kite(
          k,
          e,
          V(0, -1, 0)
            .addScaledVector(dir(j * GOLD), 0.5)
            .normalize(),
          0.0095 * (k.far ? 1.7 : 1),
          0.0074 * (k.far ? 1.7 : 1),
          { up: dir(j * GOLD), c: '#d8506a', at: 0.65, fold: 0.7 },
        );
      }
    }
    return k.h;
  },
};
