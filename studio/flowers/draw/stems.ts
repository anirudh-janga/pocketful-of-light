import type { Color, Vector3 } from 'three';
import { Frame, GOLD, TURN, UP, V, clamp, colour, lerp, steps, through } from './frame.ts';
import type { Kit } from './frame.ts';
import type { Corner, Hold } from './mesh.ts';

/** A small rounded grain on a surface, `tall` times as high as it is wide. */
export function bead(k: Kit, p: Vector3, up: Vector3, r: number, tall: number, h: Hold, shade: number, edge?: number) {
  const F = new Frame(p, up, 0);
  const [n, m] = k.fine > 0.7 && r > 0.0012 ? [8, 4] : [5, 2];
  const rows = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n }, (_, j): Corner => {
      const a = (i / m) * Math.PI * 0.5;
      return {
        p: F.at(Math.cos(a) * r, (j / n) * TURN, Math.sin(a) * r * tall - r * 0.2),
        shade: shade * lerp(0.7, 1.12, i / m),
        edge,
        t: i / m,
        w: 0,
      };
    }),
  );
  k.m.sheet(rows, h, true);
}

/** A round stem along a curve, `thick` at each step. */
function tube(
  k: Kit,
  pts: Vector3[],
  thick: (t: number) => number,
  h: Hold,
  shade: [number, number],
  edge: [number, number] = [0, 0],
  sides = 8,
) {
  const L = pts.length - 1;
  const lines = [pts.map((p) => p.x), pts.map((p) => p.y), pts.map((p) => p.z)];
  const at = (x: number) => V(through(lines[0], x), through(lines[1], x), through(lines[2], x));
  const long = pts.slice(1).reduce((s, p, i) => s + p.distanceTo(pts[i]), 0);
  const n = L === 1 ? 2 : Math.max(L + 1, steps(k, long * 0.4, 3, 16));
  const round = Math.max(3, Math.round(sides * Math.min(1, k.fine + 0.2)));
  // the frame is carried along, so that the stem never pinches where it turns
  let u = V();
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const x = (i / n) * L;
    const d = at(Math.min(L, x + 0.02)).sub(at(Math.max(0, x - 0.02)));
    if (!d.lengthSq()) d.copy(UP);
    d.normalize();
    if (!i) u = V().crossVectors(d, Math.abs(d.y) > 0.9 ? V(1, 0, 0) : UP);
    u.addScaledVector(d, -u.dot(d)).normalize();
    const v = V().crossVectors(d, u);
    const [p, r, t] = [at(x), thick(i / n), i / n];
    return Array.from({ length: round }, (_, j): Corner => {
      const a = (j / round) * TURN;
      return {
        p: p
          .clone()
          .addScaledVector(u, Math.cos(a) * r)
          .addScaledVector(v, Math.sin(a) * r),
        shade: lerp(...shade, t),
        edge: lerp(...edge, t),
        t,
        w: Math.cos(a),
      };
    });
  });
  k.m.sheet(rows, h, true);
}

/** A stem through points, tapering. */
export function cane(k: Kit, pts: Vector3[], r0: number, r1: number, c: Color = k.stem) {
  tube(k, pts, (t) => lerp(r0, r1, t) * 0.8, { petal: false, color: c, kind: 'stem' }, [0.86, 1.04], [0, 0], 10);
}
/** A thin stalk. */
export function stalk(k: Kit, a: Vector3, b: Vector3, w: number, c: Color = k.stem) {
  const long = a.distanceTo(b);
  if (long < 1e-6) return;
  const sway = V(k.rng() - 0.5, 0, k.rng() - 0.5).multiplyScalar(long * 0.05);
  tube(
    k,
    [a, a.clone().lerp(b, 0.5).add(sway), b],
    (t) => w * lerp(1, 0.8, t),
    { petal: false, color: c, kind: 'stem' },
    [0.9, 1],
    [0, 0],
    7,
  );
}
interface Thread {
  edge?: [number, number];
  hinge?: Vector3;
  shade?: [number, number];
  face?: Vector3;
}
/** A thread from `a` to `b`, drawn out fine at its end. */
export function thread(k: Kit, a: Vector3, b: Vector3, w: number, c: string | Color | null, o: Thread = {}) {
  const color = typeof c === 'string' ? colour(c) : c;
  if (a.distanceTo(b) < 1e-6) return;
  const h: Hold = color ? { petal: false, color, kind: 'stem' } : { hinge: o.hinge ?? a };
  tube(k, [a, b], (t) => w * lerp(0.8, 0.3, t), h, o.shade ?? [0.85, 1.05], o.edge, 5);
}

interface Stamens {
  n: number;
  len: number;
  spread: number;
  c: string | null;
  tip?: string;
  r?: number;
  y?: number;
  size?: number;
  w?: number;
  inner?: number;
  curve?: number;
}
/** Stamens: curved threads standing from the heart, each with a loose anther at its tip. `spread` is how far they lean out at the edge. */
export function stamens(k: Kit, F: Frame, o: Stamens) {
  const w = (o.w ?? 0.05) * o.len;
  for (let i = 0; i < o.n; i++) {
    const f = o.inner === undefined ? 1 : lerp(o.inner, 1, Math.sqrt((i + 0.5) / o.n));
    const az = o.inner === undefined ? (i / o.n) * TURN + (k.rng() - 0.5) * 0.3 : i * GOLD;
    const a = o.spread * f;
    const len = o.len * lerp(0.86, 1.1, k.rng());
    const from = F.at((o.r ?? 0) * f, az, o.y ?? 0);
    const go = (p: Vector3, ang: number, l: number) =>
      p
        .clone()
        .addScaledVector(F.y, Math.cos(ang) * l)
        .addScaledVector(F.out(az), Math.sin(ang) * l);
    const mid = go(from, a, len * 0.55);
    const end = go(mid, a + (o.curve ?? 0.15), len * 0.45);
    const color = o.c ? colour(o.c) : undefined;
    tube(
      k,
      [from, mid, end],
      (t) => w * lerp(0.7, 0.45, t),
      color ? { petal: false, color, kind: 'stem' } : { hinge: F.o },
      [0.85, 1.05],
      [0, 0],
      5,
    );
    if (!o.tip) continue;
    const s = clamp((o.size ?? 0.14) * o.len, 0, 1);
    const lie = F.out(az + Math.PI / 2 + (k.rng() - 0.5))
      .addScaledVector(F.y, (k.rng() - 0.3) * 0.6)
      .normalize();
    const B = new Frame(end.clone().addScaledVector(lie, -s * 0.9), lie);
    const rows = [0.06, 0.5, 0.92, 1, 0.9, 0.5, 0.06].map((r, j): Corner[] =>
      Array.from({ length: 6 }, (_, q) => ({
        p: B.at(r * s * 0.42, (q / 6) * TURN, (j / 6) * s * 1.8),
        shade: 0.9 + 0.2 * Math.sin((q / 6) * TURN),
        t: j / 6,
        w: 0,
      })),
    );
    k.m.sheet(rows, { petal: false, color: colour(o.tip), kind: 'grain' }, true);
  }
}
