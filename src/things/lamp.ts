import type { Pose, Thing } from '../core/thing.ts';
import { lampsAt } from '../core/evening.ts';
import { Shaper } from '../core/shape.ts';
import type { Level, Paint } from '../core/shape.ts';
import { stand, STILL, times } from '../lib/matrix.ts';
import type { Mat4 } from '../lib/matrix.ts';
import { clamp, smooth, TAU } from '../lib/numbers.ts';
// A lantern on a post, beside the lanes. It is lit when evening comes and put out in the morning,
// and you can do either yourself with the small chain that hangs from its bar, as lamplighters did.
// What you chose holds until the day catches up with it. On mild nights a moth comes to the light.
const IRON: Paint = { color: '#3b4440', kind: 'metal' };
const PANE = { y: 0.96, high: 0.13 };
const BAR = 0.8; // how high the bar is that tips when you pull
const HOOK = 0.082; // how far along it the chain hangs

function post(s: Shaper): void {
  s.tube([0, -0.1, 0], [0, 0.9, 0], 0.022, 0.016, IRON, 8);
  s.level(2, () => {
    s.tube([0, 0, 0], [0, 0.14, 0], 0.045, 0.024, IRON, 8);
    s.tube([0, 1.03, 0], [0, 1.1, 0], 0.085, 0.012, IRON, 4);
    s.box([0, 0.885, 0], [0.11, 0.014, 0.11], IRON);
    for (const x of [-1, 1]) for (const z of [-1, 1]) s.box([x * 0.048, 0.96, z * 0.048], [0.01, 0.14, 0.01], IRON);
  });
  s.level(3, () => {
    s.ball([0, 1.11, 0], [0.015, 0.018, 0.015], IRON, 8, 6);
    for (const y of [0.2, 0.62]) s.tube([0, y, 0], [0, y + 0.018, 0], 0.028, 0.028, IRON, 10);
  });
}

/** It turns about its middle, at 0. */
const bar = (s: Shaper): void => s.level(3, () => s.tube([-0.09, 0, 0], [0.09, 0, 0], 0.007, 0.007, IRON, 6));

/** It hangs from 0: a few links' worth of chain, and a ring for your finger. */
function chain(s: Shaper): void {
  const brass: Paint = { color: '#c9a049', kind: 'metal' };
  s.level(3, () => {
    s.tube([0, 0, 0], [0, -0.13, 0], 0.0028, 0.0028, brass, 5);
    for (let k = 0; k < 10; k++) {
      const at = (t: number): [number, number, number] => [Math.sin(t) * 0.014, -0.144 + Math.cos(t) * 0.014, 0];
      s.tube(at((k / 10) * TAU), at(((k + 1) / 10) * TAU), 0.0032, 0.0032, brass, 5);
    }
    for (const y of [-0.03, -0.065, -0.1]) s.ball([0, y, 0], [0.0055, 0.0065, 0.0055], brass, 6, 4);
  });
}

/** One wing of a moth, its shoulder at 0. */
function wing(s: Shaper): void {
  s.level(3, () => {
    s.ball([0.013, 0, -0.003], [0.014, 0.0012, 0.0095], { color: '#f3e3bd', kind: 'flame' }, 8, 4);
    s.ball([0.009, 0, 0.009], [0.009, 0.0012, 0.0075], { color: '#dcbf8c', kind: 'flame' }, 7, 4);
  });
}

export interface Lamp {
  /** what somebody chose, or null while it goes by the hour */
  chosen: boolean | null;
  /** is it burning, whoever lit it? */
  lit: boolean;
  /** how far the flame is turned up, 0 to 1 */
  flame: number;
  /** seconds since the chain was pulled */
  pulled: number;
  /** each has its own moth, at another point of its round */
  own: number;
}
const LONG = 9; // seconds: the chain has long come to rest

/** The hour lights it and puts it out, unless you did. `burn` is how strongly lamps burn just now. */
export function tend(l: Lamp, burn: number, dt: number): Lamp {
  // your choice is let go once the hour agrees with it so fully that nobody can see the change
  const chosen = (l.chosen && burn >= 1) || (l.chosen === false && burn <= 0) ? null : l.chosen;
  const lit = chosen ?? burn > 0.3;
  // while it goes by the hour it only keeps in step, so that a pull of the chain starts from what you see
  const flame = chosen === null && l.chosen === null ? Number(lit) : clamp(l.flame + (lit ? dt : -dt) / 0.28, 0, 1);
  return { ...l, chosen: chosen === null && flame !== Number(lit) ? l.chosen : chosen, lit, flame, pulled: Math.min(LONG, l.pulled + dt) };
}
export const pull = (l: Lamp): Lamp => ({ ...l, chosen: !l.lit, lit: !l.lit, pulled: 0 });

/** After a pull: how far the bar is tipped, and how far the chain swings, in radians. */
export function swing(t: number): { tip: number; sway: number } {
  return {
    tip: 0.3 * smooth(0, 0.09, t) * smooth(0.34, 0.16, t),
    sway: t < LONG ? 0.3 * smooth(0.12, 0.4, t) * Math.exp(-t * 0.75) * Math.sin(t * 6.5) : 0,
  };
}

/** The moth goes round the light, never twice the same way, and never through the glass. */
export function flight(t: number): { x: number; y: number; z: number; turn: number } {
  const round = t * 1.9 + Math.sin(t * 0.7) * 1.3;
  const far = 0.165 + 0.035 * Math.sin(t * 2.3) + 0.02 * Math.sin(t * 3.7 + 1);
  return { x: Math.sin(round) * far, y: PANE.y + 0.05 * Math.sin(t * 1.7) + 0.022 * Math.sin(t * 5.1), z: Math.cos(round) * far, turn: round + Math.PI / 2 };
}

const GONE = stand(0, 0, 0, 0, 0);
/** The flame behind the glass, turned up from below. */
const risen = (up: number): Mat4 => [1, 0, 0, 0, 0, up, 0, 0, 0, 0, 1, 0, 0, (PANE.y - PANE.high / 2) * (1 - up), 0, 1];

/** `m`, for a part that was drawn where it hangs and not at 0. */
const back = (m: Mat4, [x, y, z]: readonly [number, number, number]): Mat4 => times(m, stand(-x, -y, -z));
const panes = (chosen: boolean | null, flame: number): Pose =>
  (chosen === null ? { glass: [STILL], flame: [GONE], cold: [GONE] } : { glass: [GONE], flame: [flame > 0 ? risen(flame) : GONE], cold: [STILL] });
function wings(t: number): Mat4[] {
  const { x, y, z, turn } = flight(t);
  const beat = Math.sin(t * 38) * 0.75 + 0.25;
  const body = stand(x, y, z, turn);
  // the left wing is the right one turned over
  return [beat, Math.PI - beat].map((roll) => back(times(body, stand(0, 0, 0, 0, 1, 0, roll)), [0, PANE.y, 0]));
}

export const lamp: Thing<Lamp> = {
  id: 'lamp', name: 'Lane lantern', group: 'Round the houses', size: { high: 3.3, wide: 0.6 },
  acts: [['', 'By the hour'], ['lit', 'Lit'], ['out', 'Put out'], ['pull', 'Pull the chain']],
  recipe(_look, seed, level: Level) {
    const part = (draw: (s: Shaper) => void) => {
      const s = new Shaper(seed, level);
      draw(s);
      return s.done();
    };
    // each pane fits inside the one before, so from too far off for a life of its own only the first is seen
    const pane = (wide: number, paint: Paint) => part((s) => s.box([0, PANE.y, 0], [wide, PANE.high, wide], paint));
    return {
      lamp: part(post), glass: pane(0.09, { color: '#f2dfae', kind: 'lamp' }),
      flame: pane(0.088, { color: '#f2dfae', kind: 'flame' }), cold: pane(0.086, { color: '#a4a691' }),
      bar: part((s) => s.frame(stand(0, BAR, 0), () => bar(s))), chain: part((s) => s.frame(stand(HOOK, BAR, 0), () => chain(s))),
      wing: part((s) => s.frame(stand(0, PANE.y, 0), () => wing(s))),
    };
  },
  start: (_seed, at) => ({ chosen: null, lit: false, flame: 0, pulled: LONG, own: Math.abs(at[12] * 7.3 + at[14] * 3.1) }),
  step(state, { hour, season, act, time }, dt) {
    const wanted = act === 'pull' ? time % 6 < 3 : act ? act === 'lit' : null;
    const l = wanted === null || wanted === state.lit ? state : pull(state);
    return tend(l, wanted === null ? lampsAt(hour, season) : 0.5, dt);
  },
  pose({ chosen, lit, flame, pulled, own }, { time, hour, season }): Pose {
    const { tip, sway } = swing(pulled);
    const hung = stand(Math.cos(tip) * HOOK, BAR - Math.sin(tip) * HOOK, 0, 0, 1, 0, sway);
    const moth = lit && season !== 3 && lampsAt(hour, season) > 1.2;
    return {
      lamp: [STILL], bar: [back(stand(0, BAR, 0, 0, 1, 0, -tip), [0, BAR, 0])], chain: [back(hung, [HOOK, BAR, 0])],
      ...panes(chosen, flame), wing: moth ? wings(time + own) : [GONE],
    };
  },
  use: {
    text: ({ lit }) => (lit ? 'Put out the lamp' : 'Light the lamp'), act: pull,
    near: 1, middle: [0, 0.75, 0], round: 0.16, over: -0.25, // the label keeps to the post, clear of the light and the chain
  },
  joins: {
    town(site) {
      const { land } = site;
      for (const lane of land.lanes) {
        for (let i = 6, side = 1; i < lane.line.length - 1; i += 19, side = -side) {
          const [a, b] = [lane.line[i], lane.line[i + 1]];
          const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const [x, z] = [a[0] - ((b[1] - a[1]) / d) * side * 0.95, a[1] + ((b[0] - a[0]) / d) * side * 0.95];
          if (land.gap(land.toWater, x, z) < 1 || land.gap(land.toRail, x, z) < 2 || !site.free(x, z, 0.2)) continue;
          site.take(x, z, 0.3);
          site.put({ x, z, seed: 1 });
        }
      }
    },
  },
};
