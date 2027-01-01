import type { Color, Vector3 } from 'three';
import { GOLD, TURN, V, Vector2, clamp, colour, ease, lerp, steps, through } from './frame.ts';
import type { Frame, Kit } from './frame.ts';
import type { Corner, Hold } from './mesh.ts';
import { bead } from './stems.ts';

export interface TurnedShape {
  /** From base to rim, each [radius, forward, lobe]: `lobe` is how far the rim runs out at each lobe. */
  profile: [number, number, number?][];
  lobes?: number;
  sides?: number;
  /** Brightness along it: base to rim. */
  shade?: [number, number];
  edge?: [number, number];
  /** A color of its own, or, with `eye`, only up to that step of the profile. */
  own?: string;
  eye?: number;
  /** The rim in a color of its own. */
  rim?: string;
  outside?: boolean;
  /** Which way the first lobe points. */
  from?: number;
  /** A fixed color that is no petal: it does not swell with the bloom. */
  solid?: string | Color;
  hinge?: Vector3;
  /** Pointed lobes; otherwise they are broad. */
  sharp?: boolean;
}
/** Something turned about the flower's axis: a bell, a funnel, a dome, a bud, a pod, with its lobes flowing out of its rim. */
export function turned(k: Kit, F: Frame, o: TurnedShape) {
  const prof = o.profile;
  const L = prof.length - 1;
  const wide = Math.max(...prof.map(([r]) => r));
  const lobes = o.lobes ?? 0;
  const sides = Math.max(lobes * 6, Math.round(steps(k, wide * TURN, 8, 28) / 2) * 2);
  const per = Math.max(2, Math.min(5, steps(k, wide * 2, 2, 6)));
  const [s0, s1] = o.shade ?? [0.78, 1];
  const [e0, e1] = o.edge ?? [0, 0];
  const own = o.own ? colour(o.own) : undefined;
  const rim = o.rim ? colour(o.rim) : undefined;
  const line = [0, 1].map((c) => prof.map((p) => p[c] as number));
  const reach = prof.map((p) => p[2] ?? 0);
  const ph = k.rng() * 6;
  const row = (i: number): Corner[] => {
    const at = (x: number) => new Vector2(Math.max(0, through(line[0], x)), through(line[1], x));
    const here = at(i);
    const way = at(Math.min(L, i + 0.05)).sub(at(Math.max(0, i - 0.05)));
    if (way.lengthSq()) way.normalize();
    const lobe = Math.max(0, through(reach, i));
    return Array.from({ length: sides }, (_, j): Corner => {
      const az = (j / sides) * TURN;
      const c = Math.cos(az * lobes);
      const out = !lobes
        ? 0
        : o.sharp
          ? 1 - 2 * Math.pow(Math.abs(Math.sin((az * lobes) / 2)), 0.8)
          : c > 0
            ? Math.pow(c, 0.7)
            : c * 0.6;
      const uneven = 1 + 0.025 * Math.sin(az * 2 + ph) * (i / L);
      const [r, y] = [Math.max(0, here.x * uneven + way.x * lobe * out), here.y + way.y * lobe * out];
      const inRim = rim ? ease(L - 0.7, L - 0.1, i) : 0;
      const inEye = own ? (o.eye === undefined ? 1 : 1 - ease(o.eye + 0.15, o.eye + 0.95, i)) : 0;
      const rib = lobes ? 1 + 0.05 * c * (i / L) : 1;
      const mark = inRim > inEye ? { own: rim, mix: inRim } : { own, mix: inEye };
      return {
        p: F.at(r, (o.from ?? 0) + az, y),
        shade: lerp(s0, s1, i / L) * rib,
        edge: lerp(e0, e1, i / L),
        ...mark,
        t: i / L,
        w: lobes ? Math.sin((az * lobes) / 2) : Math.cos(az * 2),
      };
    });
  };
  const rows = Array.from({ length: L * per + 1 }, (_, i) => row(i / per));
  const solid = typeof o.solid === 'string' ? colour(o.solid) : o.solid;
  k.m.sheet(rows, solid ? { petal: false, color: solid } : { hinge: o.hinge ?? F.o }, true);
}

interface Studs {
  top?: string;
  to?: number;
  y?: number;
  rows?: number;
  sides?: number;
  deep?: number;
  shade?: [number, number];
  dark?: number;
  hinge?: Vector3;
  edge?: number;
}
/** A dome set all over with tiny buds or florets, wound as a real head winds them. `to` is how far round it runs (π: to the back). */
export function studded(k: Kit, F: Frame, r: number, high: number, c: string | null, o: Studs = {}) {
  const to = o.to ?? 1.75;
  const [s0, s1] = o.shade ?? [0.72, 1.1];
  const [rim, top] = [c ? colour(c) : undefined, o.top ? colour(o.top) : c ? colour(c) : undefined];
  const tone = (f: number) => (rim && top ? top.clone().lerp(rim, clamp(f * 1.6 - 0.3)) : undefined);
  const hold = (f: number): Hold =>
    c ? { petal: false, color: tone(f), kind: 'grain' } : { hinge: o.hinge ?? F.o, kind: 'grain' };
  const at = (f: number, az: number, g: number) => F.at(Math.sin(f * to) * r * g, az, (o.y ?? 0) + Math.cos(f * to) * high * g);
  const n = Math.round(
    clamp((o.sides ?? 12) * (o.rows ?? 4) * (r > 0.012 ? 2.4 : r > 0.005 ? 1 : 0.5), 8, 300) * Math.min(1, k.fine * 1.3),
  );
  const turn = steps(k, r * TURN, 7, 20);
  const up = steps(k, r * to, 3, 10);
  // the ground they stand on, darker, as it is between them
  const rows = Array.from({ length: up + 1 }, (_, i) =>
    Array.from({ length: turn }, (_, j): Corner => ({
      p: at(i / up, (j / turn) * TURN, 0.95),
      shade: lerp(s1, s0, i / up) * 0.74,
      edge: o.edge,
      t: 0.5,
      w: 0,
    })),
  );
  k.m.sheet(rows, hold(0.45), true);
  const size = Math.sqrt((TURN * (1 - Math.cos(to)) * r * (r + high) * 0.5) / n) * 0.62;
  const from = k.rng() * 6;
  for (let i = 0; i < n; i++) {
    const a = Math.acos(1 - ((i + 0.5) / n) * (1 - Math.cos(to)));
    const [f, az] = [a / to, from + i * GOLD];
    const way = F.y
      .clone()
      .multiplyScalar(Math.cos(a) / high)
      .addScaledVector(F.out(az), Math.sin(a) / r)
      .normalize();
    const jut = 1 + (k.rng() - 0.5) * (o.deep ?? 0.12) * 0.6;
    bead(
      k,
      at(f, az, 0.97 * jut),
      way,
      size * (0.9 + 0.25 * k.rng()),
      1.15,
      hold(f),
      lerp(s1, s0, f) * (0.92 + 0.2 * k.rng()),
      o.edge,
    );
  }
}
/** The disc of a daisy, the button of an anemone. */
export function disc(
  k: Kit,
  F: Frame,
  r: number,
  high: number,
  c: string,
  o: { top?: string; dots?: number; dot?: string; y?: number; sides?: number } = {},
) {
  studded(k, F, r, high, c, { top: o.top, y: o.y, sides: o.sides ?? 14, rows: 5, to: 1.7, deep: 0.1 });
  const n = Math.round((o.dots ?? 0) * 0.8);
  for (let i = 0; i < n; i++) {
    const f = Math.sqrt((i + 0.6) / n);
    const [a, az] = [f * 1.25, i * GOLD];
    const p = F.at(Math.sin(a) * r, az, (o.y ?? 0) + Math.cos(a) * high);
    bead(
      k,
      p,
      F.y.clone().addScaledVector(F.out(az), f),
      r * 0.085,
      1.6,
      { petal: false, color: colour(o.dot ?? c), kind: 'grain' },
      1.05,
    );
  }
}
/** A plump bud, its seams showing. */
export function bud(
  k: Kit,
  F: Frame,
  r: number,
  len: number,
  c?: string | Color,
  o: { edge?: number; shade?: [number, number] } = {},
) {
  const profile: TurnedShape['profile'] = [
    [r * 0.35, 0],
    [r * 0.92, len * 0.25],
    [r, len * 0.46],
    [r * 0.55, len * 0.8],
    [0, len],
  ];
  turned(k, F, { profile, outside: true, solid: c, shade: o.shade ?? [0.75, 1], edge: [o.edge ?? 0, o.edge ?? 0] });
}
/** (Kept beside the domes: a grain standing off a surface, in its own color.) */
export function speck(k: Kit, p: Vector3, up: Vector3, r: number, c: string) {
  k.rng();
  bead(k, p, up.lengthSq() ? up : V(0, 1, 0), r, 0.85, { petal: false, color: colour(c), kind: 'grain' }, 1);
}
