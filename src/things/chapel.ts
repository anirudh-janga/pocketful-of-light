import type { Pose, Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Level, Paint, Shape } from '../core/shape.ts';
import { STILL, stand, times } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
import { bellParts, bellPose, REST, STRIKES } from './bell.ts';
import type { Hung } from './bell.ts';
import { handsAt } from './clock.ts';
import { door, roof, window } from './joinery.ts';
// The town's landmark: a white chapel with a clock that is right and a tall shingled spire,
// seen from every part of the line. In its open belfry hangs a bell, and beside the door the rope to ring it.
const [TOWER, TOP, FRONT] = [1.36, 4.4, 1.35]; // how wide the tower is, how high its walls are, and where its middle is
const SILL = 3.27; // the foot of the belfry's openings
const WALL = 0.15;
const GOLD: Paint = { color: '#c99b3f', kind: 'metal' };
const DIAL = 2.45;
const HUNG: Hung = { beam: [0, 4.24, FRONT], long: TOWER - WALL, high: 0.36, rope: [0.5, 3.36, FRONT + TOWER / 2 + 0.095], down: 2.84 };

export interface Belfry { /** seconds since the rope was pulled */ pulled: number }
const AGAIN = 2.2; // seconds before another pull does anything: the bell is still coming back

export const chapel: Thing<Belfry> = {
  id: 'chapel', name: 'Lake chapel', group: 'Homes and buildings', place: 'Firnmere', solid: 2.5, size: { wide: 8.4, long: 19.5, high: 26 },
  acts: [['', 'At rest'], ['ring', 'Ring the bell']],
  recipe(_look, seed, level) {
    const s = new Shaper(seed, level);
    const white: Paint = { color: '#f3ecdc', kind: 'plaster' };
    const stone: Paint = { color: '#aaa294', kind: 'stone' };
    const wood: Paint = { color: '#6c4a35', kind: 'boards' };
    const shingle: Paint = { color: '#6e6f75', kind: 'shingle' };
    const frame: Paint = { color: '#cbbfa9', kind: 'rock' };
    const [wide, long, eaves, ridge] = [2.3, 3.7, 1.6, 2.75];

    s.frame(stand(0, 0, -0.9), () => {
      s.box([0, 0, 0], [wide + 0.14, 0.6, long + 0.14], stone);
      s.box([0, (0.3 + eaves) / 2, 0], [wide, eaves - 0.3, long], white);
      s.slab([[-wide / 2, eaves], [wide / 2, eaves], [0, ridge - 0.01]], -long / 2, long / 2, white);
      roof(s, { wide, long, eaves, ridge, side: 0.2, gable: 0.1, tiles: shingle, wood });
      for (const m of [1, -1]) {
        s.frame(stand(0, 0, 0, (m * Math.PI) / 2), () => {
          for (const x of [-1.2, -0.4, 0.4, 1.2]) arched(s, [x, 0.95, wide / 2 + 0.01], 0.24, 0.62, frame);
        });
      }
    });

    const [tower, top, z] = [TOWER, TOP, FRONT];
    s.box([0, 0, z], [tower + 0.16, 0.7, tower + 0.16], stone);
    s.box([0, (0.35 + SILL) / 2, z], [tower, SILL - 0.35, tower], white);
    s.level(2, () => {
      for (const y of [1.7, 3.05, top]) s.box([0, y, z], [tower + 0.1, 0.07, tower + 0.1], frame);
    });
    s.frame(stand(0, 0, z), () => {
      for (let k = 0; k < 4; k++) {
        s.frame(stand(0, 0, 0, (k * Math.PI) / 2), () => {
          clock(s, [0, DIAL, tower / 2]);
          opening(s, white, frame);
        });
      }
      door(s, [0, 0.35, tower / 2 + 0.01], 0.46, 0.85, { color: '#7a4a32', kind: 'boards' }, frame);
      window(s, [0, 1.95 - 0.55, tower / 2 + 0.01], 0.18, 0.2, { frame });
    });
    pulley(s);
    spire(s, top, z, tower, shingle);
    return { chapel: s.done(), ...bellParts(HUNG, seed, level), hours: hand(seed, level, 0.17, 0.034), minutes: hand(seed, level, 0.27, 0.024) };
  },
  start: () => ({ pulled: REST }),
  step: ({ pulled }, { act }, dt) => ({ pulled: act === 'ring' && pulled > 9 ? 0 : Math.min(REST, pulled + dt) }),
  pose({ pulled }, { hour }): Pose {
    const { hours, minutes } = handsAt(hour);
    const four = (angle: number, out: number) => [0, 1, 2, 3].map((k) =>
      times(stand(0, DIAL, FRONT, (k * Math.PI) / 2), stand(0, 0, TOWER / 2 + out, 0, 1, 0, -angle)));
    return { chapel: [STILL], ...bellPose(HUNG, pulled), hours: four(hours, 0.036), minutes: four(minutes, 0.044) };
  },
  use: {
    text: () => 'Ring the bell', act: (s) => (s.pulled < AGAIN ? s : { pulled: 0 }),
    near: 1.5, middle: [HUNG.rope[0], 0.62, HUNG.rope[2]], round: 0.2, over: 0.1,
  },
  voice: () => ({ calls: 'bell', loud: 1.3, high: HUNG.beam[1], answers: [], rung: STRIKES }),
  joins: {
    town(site) {
      const [x, z] = site.land.map.landmark;
      const y = site.land.level(x, z, 3.1) - 0.02;
      site.take(x, z, 3.4);
      site.mow(x, z, 7);
      site.put({ x, z, y, turn: Math.atan2(6 - x, -z), seed: 1 });
    },
  },
};

function arched(s: Shaper, [x, y, z]: readonly [number, number, number], w: number, h: number, frame: Paint): void {
  const outline = (g: number): [number, number][] => {
    const r = w / 2 + g;
    const pts: [number, number][] = [[x - r, y - h / 2 - g], [x + r, y - h / 2 - g]];
    for (let k = 0; k <= 8; k++) pts.push([x + Math.cos((k / 8) * Math.PI) * r, y + h / 2 - w / 2 + Math.sin((k / 8) * Math.PI) * r]);
    return pts;
  };
  s.level(2, () => {
    s.slab(outline(0.04), z - 0.02, z + 0.015, frame);
    s.slab(outline(0), z - 0.02, z + 0.025, { color: '#7fa6b8', kind: 'glass' });
  });
  s.level(3, () => {
    s.box([x, y, z + 0.03], [0.014, h * 0.96, 0.012], frame);
    for (const t of [-0.25, 0, 0.25]) s.box([x, y + h * t, z + 0.03], [w, 0.01, 0.01], frame);
  });
}

/** One side of the belfry: a wall with an arch in it that you can see right through, and its frame of stone. */
function opening(s: Shaper, white: Paint, frame: Paint): void {
  const [half, out, r, spring] = [TOWER / 2, TOWER / 2, 0.29, 3.78]; // the arch is this wide to each side, and begins to turn here
  const inn = out - WALL;
  for (const m of [-1, 1]) s.box([m * (half + r) / 2, (SILL + TOP) / 2, (out + inn) / 2], [half - r, TOP - SILL, WALL], white);
  const many = 8;
  const at = (k: number, by = 0): [number, number] => [Math.cos((k / many) * Math.PI) * (r + by), spring + Math.sin((k / many) * Math.PI) * (r + by)];
  for (let k = 0; k < many; k++) {
    const [a, b] = [at(k), at(k + 1)];
    s.slab([a, [a[0], TOP], [b[0], TOP], b], inn, out, white);
    s.level(2, () => s.slab([a, at(k, 0.05), at(k + 1, 0.05), b], out - 0.02, out + 0.02, frame));
  }
  s.level(2, () => {
    for (const m of [-1, 1]) s.box([m * (r + 0.025), (SILL + spring) / 2, out], [0.05, spring - SILL, 0.04], frame);
    s.box([0, SILL - 0.01, out], [r * 2 + 0.16, 0.05, 0.1], frame);
  });
}

/** Where the rope comes out of the wall: a small oak housing with a wheel in it. */
function pulley(s: Shaper): void {
  const [x, y, z] = HUNG.rope;
  s.level(2, () => {
    s.box([x, y + 0.07, z - 0.035], [0.1, 0.2, 0.13], { color: '#6c4a35', kind: 'boards' });
    s.box([x, y + 0.18, z - 0.03], [0.15, 0.03, 0.17], { color: '#6e6f75', kind: 'shingle' });
  });
}

function hand(seed: number, level: Level, long: number, wide: number): Shape {
  const s = new Shaper(seed, level);
  s.level(2, () => s.box([0, long / 2 - 0.02, 0], [wide, long + 0.04, 0.016], GOLD));
  return s.done();
}

function clock(s: Shaper, [x, y, z]: readonly [number, number, number]): void {
  s.level(2, () => {
    s.tube([x, y, z - 0.02], [x, y, z + 0.03], 0.36, 0.36, { color: '#33507a' }, 24);
    s.ball([x, y, z + 0.04], [0.03, 0.03, 0.022], GOLD, 10, 6);
  });
  s.level(3, () => {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU;
      s.frame(stand(x + Math.sin(a) * 0.29, y + Math.cos(a) * 0.29, z + 0.035, 0, 1, 0, -a), () => s.box([0, 0, 0], [0.018, k % 3 ? 0.04 : 0.075, 0.01], GOLD));
    }
  });
}

/** Four sides at the foot, eight above, as real ones change. */
function spire(s: Shaper, top: number, z: number, wide: number, tiles: Paint): void {
  const ring = (y: number, r: number): [number, number, number][] => Array.from({ length: 8 }, (_, k) => {
    const a = ((k + 0.5) / 8) * TAU;
    return [Math.sin(a) * r, y, z + Math.cos(a) * r];
  });
  const rings = [ring(top - 0.01, wide * 0.72), ring(top + 0.5, wide * 0.46), ring(top + 3.6, 0.03)];
  for (let j = 0; j < 2; j++) {
    for (let k = 0; k < 8; k++) {
      const n = (k + 1) % 8;
      s.face([rings[j][k], rings[j][n], rings[j + 1][n], rings[j + 1][k]], tiles, [0, top + 1, z]);
    }
  }
  s.face([...rings[0]].reverse(), tiles);
  s.level(2, () => {
    s.ball([0, top + 3.66, z], [0.07, 0.07, 0.07], { color: '#d2a544', kind: 'metal' }, 10, 6);
    s.tube([0, top + 3.6, z], [0, top + 4.1, z], 0.014, 0.01, { color: '#d2a544', kind: 'metal' }, 6);
    s.box([0.1, top + 4, z], [0.24, 0.1, 0.012], { color: '#d2a544', kind: 'metal' }); // a weather vane
  });
}
