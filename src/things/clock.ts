import type { Pose, Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint, Shape } from '../core/shape.ts';
import { stand } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
import { along } from '../map/railway.ts';
// The platform clock: an iron post with a drum on it and a dial on both sides, lit at night.
// Its hands show the hour of the day, and turning them on is how you change it.
const MIDDLE = 0.86; // how high the middle of the dial is, in units: about 2.6 m, just over your head
const DIAL = 0.112;
const FACE = 0.062; // from the middle of the drum to each dial
const IRON: Paint = { color: '#2f4a41', kind: 'metal' };
const INK: Paint = { color: '#2f2b2c' };

/** How far each hand has turned from the top, clockwise and in radians. */
export const handsAt = (hour: number): { hours: number; minutes: number } =>
  ({ hours: ((hour % 12) / 12) * TAU, minutes: (hour % 1) * TAU });

function post(seed: number, level: 1 | 2 | 3 | 4): Shape {
  const s = new Shaper(seed, level);
  s.tube([0, -0.05, 0], [0, MIDDLE - 0.12, 0], 0.024, 0.017, IRON, 10);
  s.tube([0, MIDDLE, -FACE], [0, MIDDLE, FACE], 0.128, 0.128, IRON, 28);
  for (const m of [1, -1]) {
    s.frame(stand(0, MIDDLE, 0, m > 0 ? 0 : Math.PI), () => dial(s));
  }
  s.level(2, () => {
    s.tube([0, -0.02, 0], [0, 0.05, 0], 0.07, 0.06, IRON, 8);
    s.tube([0, 0.05, 0], [0, 0.2, 0], 0.045, 0.028, IRON, 8);
    s.tube([0, MIDDLE - 0.17, 0], [0, MIDDLE - 0.12, 0], 0.018, 0.04, IRON, 10);
    s.tube([0, MIDDLE + 0.12, 0], [0, MIDDLE + 0.17, 0], 0.05, 0.012, IRON, 10);
    s.ball([0, MIDDLE + 0.185, 0], [0.018, 0.022, 0.018], { color: '#d2a544', kind: 'metal' }, 10, 7);
  });
  s.level(3, () => {
    for (const y of [0.2, 0.34, 0.56]) s.tube([0, y, 0], [0, y + 0.014, 0], 0.031, 0.031, IRON, 12);
    for (const x of [-1, 1]) s.tube([x * 0.016, 0.62, 0], [x * 0.1, MIDDLE - 0.085, 0], 0.006, 0.006, IRON, 6); // two stays
  });
  return s.done();
}

function dial(s: Shaper): void {
  s.tube([0, 0, FACE], [0, 0, FACE + 0.002], DIAL, DIAL, { color: '#f7efd6', kind: 'lamp' }, 28);
  s.level(2, () => {
    for (let k = 0; k < 12; k++) {
      const [x, y] = [Math.sin((k / 12) * TAU), Math.cos((k / 12) * TAU)];
      const [from, thick] = k % 3 ? [0.086, 0.0028] : [0.076, 0.005];
      s.tube([x * from, y * from, FACE + 0.003], [x * 0.102, y * 0.102, FACE + 0.003], thick, thick, INK, 4);
    }
  });
  s.level(3, () => {
    for (let k = 0; k < 28; k++) { // the brass rim, in short lengths
      const [a, b] = [(k / 28) * TAU, ((k + 1) / 28) * TAU];
      const at = (t: number): [number, number, number] => [Math.sin(t) * 0.118, Math.cos(t) * 0.118, FACE + 0.002];
      s.tube(at(a), at(b), 0.005, 0.005, { color: '#d2a544', kind: 'metal' }, 5);
    }
  });
}

function hand(seed: number, level: 1 | 2 | 3 | 4, long: number, wide: number): Shape {
  const s = new Shaper(seed, level);
  s.box([0, long / 2 - 0.01, 0], [wide, long + 0.02, 0.003], INK);
  s.tube([0, 0, -0.012], [0, 0, 0.003], 0.009, 0.009, INK, 8); // the spindle, that holds it off the dial
  return s.done();
}

export const clock: Thing<object> = {
  id: 'clock', name: 'Platform clock', group: 'Railway', solid: 0.07, size: { high: 3.2 },
  acts: [['', 'Tell the hour'], ['turn', 'Turn the hands on']],
  recipe: (_look, seed, level) => ({ post: post(seed, level), hours: hand(seed, level, 0.062, 0.012), minutes: hand(seed, level, 0.092, 0.007) }),
  start: () => ({}),
  pose(_state, { hour, time, act }): Pose {
    const { hours, minutes } = handsAt(act === 'turn' ? hour + time : hour);
    // seen from behind, a turn goes the other way, so each side has hands of its own
    const both = (angle: number, out: number) => [stand(0, MIDDLE, FACE + out, 0, 1, 0, -angle), stand(0, MIDDLE, -FACE - out, Math.PI, 1, 0, -angle)];
    return { post: [stand(0, 0, 0)], hours: both(hours, 0.007), minutes: both(minutes, 0.011) };
  },
  use: { text: () => 'Turn the clock on', act: (state) => state, wish: 'hour', near: 1.7, middle: [0, 0.57, 0], round: 0.42 },
  joins: {
    railway(site) { // by the end of the station house, two steps from where you get off the train
      const r = site.land.railway;
      const p = along(r, (r.station / r.x.length) * r.length - 8.4);
      const [x, z] = [p.x + Math.cos(p.turn) * 2.08, p.z - Math.sin(p.turn) * 2.08];
      site.take(x, z, 0.25);
      site.put({ x, z, y: p.y - 0.06, turn: p.turn - Math.PI * 0.75, seed: 1 });
    },
  },
};
