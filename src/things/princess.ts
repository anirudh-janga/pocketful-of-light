import type { Pose, Senses, Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import { back, stand, times } from '../lib/matrix.ts';
import type { Mat4 } from '../lib/matrix.ts';
import { onRails } from './train.ts';
import type { Rolling } from './train.ts';
// A TEST: Princess Elizabeth, modelled in Blender from a photograph, in the place of the green
// tank engine. Her shape is a file, models/princess.glb. Here is only how she moves. The parts
// are in metres, x forward and y up, and the sums are those of the Rust project she came from.
type P = readonly [x: number, y: number];
const DRIVING = 0.9906; // the radius of the big wheels
const CRANK = 0.3556;
const ROD = 2.743;
const LEAN = 0.0745; // of the outside cylinders
const LINK: P = [1.72, 1.6];
const ARM = 0.44;
const LEVER = 0.88;
const UNION = 0.3;
const AXLE: P = [0, DRIVING];
const WHEELS = [
  ['driving_wheel', DRIVING, 0.75, [2.44, 0, -2.21]], ['bogie_wheel', 0.457, 0.75, [6.48, 4.19]],
  ['trailing_wheel', 0.5715, 0.75, [-5.03]], ['tender_wheel', 0.6475, 0.75, [-8.41, -10.69, -12.98]],
] as const;
const LONG = 7.6; // engine and tender, in units
const FRONT = 2.7; // from the front buffers to the middle wheels

const turned = ([x, y]: P, a: number): P => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const plus = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const way = (a: P, b: P): number => Math.atan2(b[1] - a[1], b[0] - a[0]);
const slide = (t: number, off: number): P => plus(AXLE, turned([t, off], LEAN));
/** The point that is `ra` from `a` and `rb` from `b`: how two hinged rods find each other. */
function meet(a: P, ra: number, b: P, rb: number): P {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.hypot(dx, dy);
  const k = (ra * ra - rb * rb + l * l) / (2 * l);
  const h = Math.sqrt(Math.max(0, ra * ra - k * k));
  return [a[0] + (dx * k - dy * h) / l, a[1] + (dy * k + dx * h) / l];
}
/** Every rod on one side: where its own turning point is, how far it is turned, and how far out it hangs. */
export function rods(turn: number): Record<string, readonly [P, number, number]> {
  const pin = plus(AXLE, turned([0, -CRANK], -turn));
  const eccentric = plus(AXLE, turned([-0.17, 0], -turn));
  const local = turned([pin[0] - AXLE[0], pin[1] - AXLE[1]], -LEAN);
  const t = local[0] + Math.sqrt(ROD ** 2 - local[1] ** 2);
  const cross = slide(t, 0);
  const foot = meet(LINK, ARM, eccentric, 1.73);
  const hang = way(LINK, foot) + Math.PI / 2;
  const block = plus(LINK, turned([0, -0.1], hang));
  const top = slide(3.12, 0.56);
  const arm = slide(t, -0.3);
  const low = meet(top, LEVER, arm, UNION);
  return {
    rod_coupling: [pin, 0, 0.91], rod_connecting: [pin, way(pin, cross), 1.05], crosshead: [cross, LEAN, 1.05],
    return_crank: [AXLE, -turn, 1.13], rod_eccentric: [eccentric, way(eccentric, foot), 1.19], expansion_link: [LINK, hang, 1.19],
    rod_radius: [block, way(block, top), 1.19], combination_lever: [top, way(top, low) + Math.PI / 2, 1.19], union_link: [arm, way(arm, low), 1.19],
  };
}
const set = ([x, y]: P, z: number, a: number): Mat4 =>
  [Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, x, y, z, 1];

const under = (senses: Senses, x: number): Mat4 => onRails({ back: FRONT - x / 3 }, senses);
/** Where a stiff body lies that rests on the rails at two spots, told in metres along it. */
function rest(senses: Senses, front: number, rear: number): Mat4 {
  const [a, b] = [under(senses, front), under(senses, rear)];
  const [dx, dy, dz] = [a[12] - b[12], a[13] - b[13], a[14] - b[14]];
  const k = -rear / (front - rear);
  return stand(b[12] + dx * k, b[13] + dy * k, b[14] + dz * k, Math.atan2(dx, dz), 1, -Math.atan2(dy, Math.hypot(dx, dz)));
}
/** Where the rails are under one axle, as the body above it sees them: in metres, x forward. */
function axle(senses: Senses, off: Mat4, x: number): Mat4 {
  const m = times(off, under(senses, x));
  return stand(m[14] * 3, m[13] * 3, -m[12] * 3, Math.atan2(m[8], m[10]));
}

export const princess: Thing<Rolling> = {
  id: 'princess', name: 'Princess Elizabeth (Blender test)', group: 'Trains', place: 'Firnmere railway', size: { long: 22.8, wide: 2.72, high: 4.04 },
  acts: [['', 'Run'], ['station', 'Stand at the station']],
  model: { file: 'princess', apart: { tender: ['tender_', 'trim_tender', 'coal'] } },
  /** Only her size, for the checks. What you see is the model. */
  recipe(_look, seed, level) {
    const s = new Shaper(seed, level);
    s.box([0, 0.67, 0], [0.9, 1.34, LONG], { color: '#7d1f24', kind: 'metal' });
    return { block: s.done() };
  },
  start: () => ({ back: LONG / 2 }),
  where: onRails,
  pose(s, senses: Senses): Pose {
    const home = back(onRails(s, senses));
    // each body is stiff, and rests on its first and last big wheels; the others find the rails for themselves
    const engine = rest(senses, 2.44, -2.21);
    const tender = rest(senses, -8.41, -12.98);
    const pose: Record<string, readonly Mat4[]> = { block: [stand(0, 0, 0)], body: [times(home, engine)], tender: [times(home, tender)] };
    const [offEngine, offTender] = [back(engine), back(tender)];
    pose.bogie_frame = [times(axle(senses, offEngine, 5.33), stand(-5.33, 0, 0))];
    const { gone } = senses.rail(s.back);
    const roll = (gone * 3) / DRIVING;
    for (const [side, m] of [['r', 1], ['l', -1]] as const) {
      const quarter = m < 0 ? -Math.PI / 2 : 0; // the cranks are a quarter turn apart, so that she can always start
      for (const [name, r, z, spots] of WHEELS) {
        const a = -((gone * 3) / r + (r === DRIVING ? quarter : 0));
        spots.forEach((x, k) => {
          const under = r === DRIVING ? stand(x, 0, 0) : axle(senses, x < -7 ? offTender : offEngine, x);
          pose[`${name}_${side}${k + 1}`] = [times(under, set([0, r], z * m, a))];
        });
      }
      for (const [name, [at, a, z]] of Object.entries(rods(roll + quarter))) pose[`${name}_${side}`] = [set(at, z * m, a)];
    }
    return pose;
  },
  joins: { railway: (site) => void site.put({ x: 0, z: 0, seed: 1 }) },
};
