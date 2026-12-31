import type { Pose, Senses, Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint, Shape } from '../core/shape.ts';
import { stand } from '../lib/matrix.ts';
import type { Mat4 } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
import { tint } from './joinery.ts';
// The first train, drawn anew: a small green tank engine, and wooden carriages with a
// balcony at each end. Where each is comes from the timetable. z is forward, y is up
// from the top of the rail.
export const ENGINE = 2.9;
export const COACH = 4.1;
const COACHES = 3;
const BOGIES = [1.3, 0.94, -0.94, -1.3] as const; // the axles of a carriage, from its middle
/** How far the middle of each carriage is behind the front of the engine, and each of its axles. */
export const MIDDLES: readonly number[] = Array.from({ length: COACHES }, (_, k) => ENGINE + 0.12 + COACH * (k + 0.5));
export const AXLES: readonly (readonly number[])[] = MIDDLES.map((back) => BOGIES.map((z) => back - z));
const GREEN: Paint = { color: '#356b4e', kind: 'metal' };
const BLACK: Paint = { color: '#33363b', kind: 'metal' };
const RED: Paint = { color: '#b0382f', kind: 'metal' };
const BRASS: Paint = { color: '#d2a544', kind: 'metal' };
const STEEL: Paint = { color: '#a9adb0', kind: 'metal' };

interface Rolling { back: number }
const onRails = (s: Rolling, senses: Senses): Mat4 => {
  const p = senses.rail(s.back);
  return stand(p.x, p.y, p.z, p.turn, 1, -p.climb);
};
const spin = (gone: number, r: number, spots: readonly number[]): Mat4[] =>
  spots.map((z) => stand(0, r, z, 0, 1, gone / r));

function wheels(seed: number, level: 1 | 2 | 3 | 4, r: number, paint: Paint, spokes: number): Shape {
  const s = new Shaper(seed, level);
  for (const m of [-1, 1]) {
    const x = m * 0.165;
    s.tube([x - 0.018, 0, 0], [x + 0.018, 0, 0], r, r, STEEL, 20);
    s.tube([x - m * 0.012, 0, 0], [x - m * 0.028, 0, 0], r + 0.016, r + 0.016, STEEL, 20);
    s.level(2, () => {
      s.tube([x, 0, 0], [x + m * 0.024, 0, 0], r * 0.84, r * 0.84, BLACK, 20);
      s.tube([x, 0, 0], [x + m * 0.045, 0, 0], r * 0.24, r * 0.2, paint, 10);
      for (let k = 0; k < spokes; k++) {
        s.frame(stand(x + m * 0.026, 0, 0, 0, 1, (k / spokes) * TAU), () => s.box([0, r * 0.45, 0], [0.012, r * 0.78, 0.02], paint));
      }
    });
  }
  s.tube([-0.16, 0, 0], [0.16, 0, 0], 0.022, 0.022, BLACK, 8);
  return s.done();
}

const DRIVERS = [0.62, 0.17, -0.28] as const;
const R = 0.15;
const CRANK = 0.07;
/** How far she goes for one puff: two cylinders, each pushed from both ends, make four in a turn of the wheels. */
export const PUFF = (TAU * R) / 4;

export const engine: Thing<Rolling> = {
  id: 'engine', name: 'Green tank engine', group: 'Trains', place: 'Firnmere railway', size: { long: 8.7, wide: 2.5, high: 3.5 },
  acts: [['', 'Run'], ['station', 'Stand at the station']],
  recipe(_look, seed, level) {
    const rods = new Shaper(seed, level);
    rods.level(2, () => {
      for (const m of [-1, 1]) {
        const x = m * 0.225;
        rods.box([x, 0, (DRIVERS[0] + DRIVERS[2]) / 2], [0.016, 0.034, DRIVERS[0] - DRIVERS[2] + 0.05], STEEL);
        for (const z of DRIVERS) rods.tube([x - m * 0.043, 0, z], [x + m * 0.02, 0, z], 0.028, 0.028, BRASS, 10); // from inside the wheel
      }
    });
    return {
      body: engineBody(seed, level), wheel: wheels(seed, level, R, RED, 10), small: wheels(seed, level, 0.1, RED, 8), rods: rods.done(),
    };
  },
  start: () => ({ back: ENGINE / 2 }),
  where: onRails,
  pose(s, senses): Pose {
    const { gone } = senses.rail(s.back);
    const a = gone / R;
    return {
      body: [stand(0, Math.sin(a * 2) * 0.0015, 0)], wheel: spin(gone, R, DRIVERS), small: spin(gone, 0.1, [-0.92]),
      rods: [stand(0, R + Math.cos(a) * CRANK, Math.sin(a) * CRANK)],
    };
  },
  joins: { railway: (site) => void site.put({ x: 0, z: 0, seed: 1 }) },
};

function engineBody(seed: number, level: 1 | 2 | 3 | 4): Shape {
  const s = new Shaper(seed, level);
  const lining: Paint = { color: '#e3c36a', kind: 'metal' };
  s.box([0, 0.28, -0.05], [0.7, 0.05, 2.5], RED); // the running plate
  s.box([0, 0.2, 0], [0.24, 0.12, 2.3], BLACK);
  s.tube([0, 0.58, -0.35], [0, 0.58, 1.02], 0.21, 0.21, GREEN, 20); // boiler
  s.tube([0, 0.58, 0.86], [0, 0.58, 1.12], 0.222, 0.222, BLACK, 20); // smokebox
  for (const m of [-1, 1]) s.box([m * 0.28, 0.5, 0.12], [0.16, 0.4, 1.2], GREEN); // side tanks
  s.tube([0, 0.75, 0.97], [0, 1.08, 0.97], 0.055, 0.068, BLACK, 14); // chimney
  cab(s, lining);
  for (const z of [1.22, -1.32]) {
    s.box([0, 0.28, z], [0.78, 0.13, 0.05], RED);
    s.level(2, () => {
      for (const m of [-1, 1]) {
        s.tube([m * 0.26, 0.28, z], [m * 0.26, 0.28, z + Math.sign(z) * 0.09], 0.02, 0.02, BLACK, 8);
        s.tube([m * 0.26, 0.28, z + Math.sign(z) * 0.09], [m * 0.26, 0.28, z + Math.sign(z) * 0.105], 0.05, 0.05, BLACK, 14);
        lantern(s, m * 0.27, 0.41, z);
      }
      lantern(s, 0, z > 0 ? 0.86 : 0.81, z > 0 ? 1.08 : -1.26);
    });
  }
  s.level(2, () => {
    s.tube([0, 1.07, 0.97], [0, 1.1, 0.97], 0.08, 0.076, BRASS, 14);
    s.tube([0, 0.76, 0.55], [0, 0.84, 0.55], 0.085, 0.085, GREEN, 14); // sand dome
    s.ball([0, 0.84, 0.55], [0.085, 0.05, 0.085], GREEN, 14, 8);
    s.tube([0, 0.76, 0.1], [0, 0.84, 0.1], 0.08, 0.08, BRASS, 14); // steam dome
    s.ball([0, 0.84, 0.1], [0.08, 0.07, 0.08], BRASS, 14, 8);
    s.tube([0, 0.58, 1.12], [0, 0.58, 1.14], 0.2, 0.18, BLACK, 20);
    s.ball([0, 0.89, -0.2], [0.045, 0.055, 0.045], BRASS, 12, 8); // the bell, hung between two posts
    s.tube([-0.065, 0.94, -0.2], [0.065, 0.94, -0.2], 0.009, 0.009, BLACK, 6);
    for (const x of [-0.06, 0.06]) s.tube([x, 0.76, -0.2], [x, 0.945, -0.2], 0.01, 0.008, BLACK, 6);
    for (const z of [0.36, 0.72, -0.1]) s.tube([0, 0.58, z], [0, 0.58, z + 0.02], 0.215, 0.215, BRASS, 20);
    for (const m of [-1, 1]) {
      for (const y of [0.33, 0.67]) s.box([m * 0.362, y, 0.12], [0.006, 0.01, 1.1], lining);
      for (const z of [-0.43, 0.67]) s.box([m * 0.362, 0.5, z], [0.006, 0.34, 0.01], lining);
      s.box([m * 0.28, 0.2, 0.98], [0.15, 0.17, 0.3], BLACK); // cylinders
      s.tube([m * 0.21, 0.71, -0.3], [m * 0.21, 0.71, 1.0], 0.008, 0.008, BRASS, 6); // handrail
      for (const z of [0.95, 0.55, 0.15, -0.25]) s.tube([m * 0.195, 0.69, z], [m * 0.215, 0.71, z], 0.006, 0.006, BRASS, 5);
      s.box([m * 0.33, 0.15, -0.9], [0.1, 0.012, 0.16], BLACK); // a step, on two straps
      for (const z of [-0.835, -0.965]) s.box([m * 0.33, 0.203, z], [0.014, 0.118, 0.012], BLACK);
    }
  });
  s.level(3, () => {
    for (let k = 0; k < 10; k++) { // round the smokebox door
      const a = (k / 10) * TAU;
      s.ball([Math.sin(a) * 0.185, 0.58 + Math.cos(a) * 0.185, 1.14], [0.009, 0.009, 0.006], STEEL, 6, 4);
    }
    s.tube([0, 0.58, 1.14], [0, 0.58, 1.178], 0.022, 0.022, STEEL, 10);
    s.box([0, 0.58, 1.18], [0.1, 0.012, 0.01], STEEL);
    s.box([-0.09, 0.58, 1.15], [0.2, 0.02, 0.012], BLACK);
    for (const m of [-1, 1]) {
      s.box([m * 0.365, 0.5, 0.12], [0.008, 0.075, 0.3], BRASS);
      s.tube([m * 0.17, 0.77, 0.45], [m * 0.17, 0.7, 0.45], 0.05, 0.05, BRASS, 10); // tank fillers
    }
    for (const z of [1.235, -1.335]) s.box([0, 0.24, z + Math.sign(z) * 0.03], [0.05, 0.08, 0.06], STEEL);
  });
  s.level(4, () => {
    for (const m of [-1, 1]) {
      for (let k = 0; k < 26; k++) s.ball([m * 0.362, 0.69, -0.45 + k * 0.0455], [0.003, 0.0055, 0.0055], tinted(GREEN, 0.12), 5, 3);
      for (let k = 0; k < 26; k++) s.ball([m * 0.362, 0.312, -0.45 + k * 0.0455], [0.003, 0.0055, 0.0055], tinted(GREEN, 0.12), 5, 3);
    }
  });
  return s.done();
}
const tinted = (p: Paint, by: number): Paint => ({ ...p, color: tint(p.color, by) });

function cab(s: Shaper, lining: Paint): void {
  const wood: Paint = { color: '#a8794d', kind: 'boards' };
  s.box([0, 0.52, -1.14], [0.74, 0.44, 0.3], GREEN); // coal bunker
  s.level(2, () => {
    const roll = s.dice('coal');
    for (let k = 0; k < 40; k++) {
      s.ball([roll.between(-0.3, 0.3), 0.75 + roll.between(0, 0.03), -1.14 + roll.between(-0.11, 0.11)], [0.035, 0.03, 0.035],
        { color: '#34343a', kind: 'rock' }, 5, 4, 0.5);
    }
  });
  for (const z of [-0.42, -1.0]) { // the ends have two round windows each
    s.box([0, 0.5, z], [0.74, 0.4, 0.025], GREEN);
    s.box([0, 1.06, z], [0.74, 0.1, 0.025], GREEN);
    for (const x of [-0.355, 0, 0.355]) s.box([x, 0.85, z], [x ? 0.05 : 0.2, 0.34, 0.025], GREEN);
  }
  for (const m of [-1, 1]) {
    s.box([m * 0.36, 0.49, -0.71], [0.025, 0.4, 0.58], GREEN);
    s.box([m * 0.36, 1.05, -0.71], [0.025, 0.12, 0.58], GREEN);
    s.level(2, () => s.box([m * 0.365, 0.7, -0.71], [0.04, 0.02, 0.44], lining));
    s.level(3, () => {
      for (const z of [-0.47, -0.95]) {
        s.tube([m * 0.385, 0.34, z], [m * 0.385, 1.02, z], 0.007, 0.007, BRASS, 6);
        for (const y of [0.36, 1.0]) s.tube([m * 0.36, y, z], [m * 0.385, y, z], 0.007, 0.007, BRASS, 6); // what holds the rail
      }
    });
  }
  s.box([0, 0.31, -0.71], [0.7, 0.03, 0.56], wood);
  const arc = Array.from({ length: 9 }, (_, k): [number, number] => [0.43 - (k / 8) * 0.86, 1.1 + Math.sin((k / 8) * Math.PI) * 0.09]);
  s.slab([...arc, [-0.43, 1.08], [0.43, 1.08]], -1.12, -0.32, BLACK);
  s.level(3, () => { // the footplate: fire door, levers and gauges
    s.box([0, 0.55, -0.445], [0.3, 0.36, 0.03], BLACK);
    s.box([0, 0.5, -0.465], [0.12, 0.1, 0.015], { color: '#e08a3c', kind: 'lamp' });
    for (const x of [-0.1, 0, 0.1]) s.tube([x, 0.8, -0.43], [x, 0.8, -0.455], 0.035, 0.035, { color: '#f3ecdc' }, 12);
    s.tube([-0.08, 0.68, -0.465], [0.14, 0.72, -0.465], 0.008, 0.008, RED, 6);
    s.box([0.24, 0.45, -0.85], [0.16, 0.03, 0.16], wood);
    s.box([0.24, 0.38, -0.85], [0.03, 0.13, 0.03], wood);
  });
}

function lantern(s: Shaper, x: number, y: number, z: number): void {
  const out = Math.sign(z);
  s.tube([x, y, z - out * 0.02], [x, y, z + out * 0.045], 0.045, 0.045, BLACK, 12);
  s.tube([x, y, z + out * 0.045], [x, y, z + out * 0.052], 0.036, 0.036, { color: '#f6e6b8', kind: 'lamp' }, 12);
  s.tube([x, y - 0.075, z], [x, y - 0.035, z], 0.022, 0.014, BLACK, 8); // the foot it stands on
  s.level(3, () => s.tube([x, y + 0.045, z], [x, y + 0.07, z], 0.018, 0.012, BLACK, 8));
}

const PAINTS = [
  { name: 'Green and cream', low: '#3f7558', high: '#efe3c4' },
  { name: 'Red and cream', low: '#a43c34', high: '#efe3c4' },
] as const;

export const coach: Thing<Rolling> = {
  id: 'coach', name: 'Balcony carriage', group: 'Trains', place: 'Firnmere railway', looks: PAINTS.map((p) => p.name),
  room: [[-0.4, 0.31, -1.57], [0.4, 1.05, 1.57]], size: { long: 12, wide: 2.6, high: 3.5 },
  acts: [['', 'Run'], ['station', 'Stand at the station']],
  recipe(look, seed, level) {
    return { body: coachBody(PAINTS[look], seed, level), wheel: wheels(seed, level, 0.115, { color: '#4a4643', kind: 'metal' }, 8) };
  },
  start: (_seed, _at, index) => ({ back: MIDDLES[index] }),
  where: onRails,
  pose: (s, senses): Pose => ({ body: [stand(0, 0, 0)], wheel: spin(senses.rail(s.back).gone, 0.115, BOGIES) }),
  joins: {
    railway(site) {
      for (let k = 0; k < COACHES; k++) site.put({ x: 0, z: 0, seed: 1, index: k, look: k === 1 ? 1 : 0 });
    },
  },
};

export const SEAT = { x: 0.2, y: 0.8, z: 0.24 } as const; // where your eyes are when you sit by a window
const BAYS = 6;
function coachBody(paint: (typeof PAINTS)[number], seed: number, level: 1 | 2 | 3 | 4): Shape {
  const s = new Shaper(seed, level);
  const [low, high]: Paint[] = [{ color: paint.low, kind: 'boards' }, { color: paint.high, kind: 'metal' }];
  const wood: Paint = { color: '#b07f50', kind: 'boards' };
  const [half, side, floor, sill, head, top] = [1.58, 0.41, 0.32, 0.62, 0.97, 1.06];
  s.box([0, 0.27, 0], [0.7, 0.06, 3.9], BLACK);
  s.box([0, floor, 0], [0.8, 0.025, half * 2], { color: '#8d6a48', kind: 'boards' });
  const bay = (half * 2) / BAYS;
  for (const m of [-1, 1]) {
    s.box([m * side, (0.29 + sill) / 2, 0], [0.03, sill - 0.29, half * 2], low);
    s.box([m * side, (head + top) / 2, 0], [0.03, top - head, half * 2], high);
    for (let k = 0; k <= BAYS; k++) s.box([m * side, (sill + head) / 2, -half + k * bay], [0.03, head - sill, k % BAYS ? 0.07 : 0.1], high);
    s.level(2, () => {
      s.box([m * (side + 0.016), sill, 0], [0.018, 0.02, half * 2], { color: '#dcbf6a', kind: 'metal' });
      s.box([m * (side + 0.012), 0.3, 0], [0.02, 0.03, half * 2], BLACK);
      for (let k = 0; k < BAYS; k++) {
        const z = -half + (k + 0.5) * bay;
        s.box([m * side, sill + 0.012, z], [0.05, 0.02, bay - 0.07], wood);
        s.box([m * side, sill + 0.13, z], [0.012, 0.012, bay - 0.07], wood); // the top of a lowered window
      }
    });
    s.level(3, () => {
      for (let k = 0; k < BAYS; k++) {
        const z = -half + (k + 0.5) * bay;
        const cloth: Paint = { color: k % 2 ? '#c9b48a' : '#d1bd94' };
        for (const n of [-1, 1]) { // curtains, hung from the wall over the window and tied back
          for (let j = 0; j < 3; j++) s.box([m * (side - 0.02), 0.857, z + n * (bay / 2 - 0.05 - j * 0.018)], [0.012 + (j % 2) * 0.006, 0.234, 0.016], cloth);
        }
        s.box([m * (side + 0.017), 0.45, z], [0.006, 0.2, bay - 0.1], tinted(low, 0.07));
      }
      s.box([m * (side + 0.02), 1.015, 0], [0.008, 0.045, 0.9], { color: '#dcbf6a', kind: 'metal' });
    });
  }
  for (const n of [-1, 1]) coachEnd(s, n, half, side, top, low, high, wood);
  const arc = Array.from({ length: 11 }, (_, k): [number, number] => [0.47 - (k / 10) * 0.94, 1.05 + Math.sin((k / 10) * Math.PI) * 0.12]);
  s.slab([...arc, [-0.47, 1.03], [0.47, 1.03]], -2.0, 2.0, { color: '#8f9391', kind: 'metal' });
  s.box([0, 1.045, 0], [0.78, 0.012, half * 2], { color: '#efe6d2', kind: 'boards' });
  s.level(2, () => {
    for (const z of [-1.1, 0, 1.1]) s.box([0, 1.18, z], [0.14, 0.05, 0.2], { color: '#7f8381', kind: 'metal' });
    for (const n of [-1, 1]) {
      s.box([0, 0.16, n * 1.12], [0.32, 0.09, 0.62], BLACK); // a bogie, and the pin it turns on
      s.tube([0, 0.2, n * 1.12], [0, 0.25, n * 1.12], 0.07, 0.07, BLACK, 10);
    }
  });
  s.level(2, () => inside(s, half, bay, wood));
  return s.done();
}

function coachEnd(s: Shaper, n: number, half: number, side: number, top: number, low: Paint, high: Paint, wood: Paint): void {
  const z = n * half;
  for (const m of [-1, 1]) {
    s.box([m * 0.28, 0.46, z], [0.27, 0.34, 0.03], low);
    s.box([m * 0.28, 0.84, z], [0.27, 0.42, 0.03], high);
  }
  s.box([0, 1.02, z], [side * 2, 0.08, 0.03], high);
  s.box([0, 0.29, n * 1.78], [0.8, 0.04, 0.4], { color: '#8d6a48', kind: 'boards' });
  s.level(2, () => {
    for (const m of [-1, 1]) {
      for (const at of [1.95, 1.6]) s.tube([m * 0.38, 0.3, n * at], [m * 0.38, top, n * at], 0.011, 0.011, BLACK, 6);
      s.box([m * 0.26, 0.6, n * 1.95], [0.25, 0.018, 0.018], BLACK);
      s.box([m * 0.4, 0.15, n * 1.78], [0.1, 0.012, 0.2], BLACK); // a step, on two straps
      for (const at of [1.7, 1.86]) s.box([m * 0.385, 0.21, n * at], [0.014, 0.13, 0.012], BLACK);
    }
    for (const x of [-0.26, 0.26]) s.tube([x, 0.27, n * 1.97], [x, 0.27, n * 2.05], 0.035, 0.035, BLACK, 12);
  });
  s.level(3, () => {
    for (const m of [-1, 1]) {
      for (let k = 0; k < 5; k++) s.tube([m * (0.16 + k * 0.05), 0.31, n * 1.95], [m * (0.16 + k * 0.05), 0.6, n * 1.95], 0.005, 0.005, BLACK, 5);
    }
    s.box([0, 0.97, z], [0.28, 0.02, 0.05], wood);
  });
}

function inside(s: Shaper, half: number, bay: number, wood: Paint): void {
  for (let k = 0; k <= BAYS / 2; k++) { // slatted benches, back to back
    const z = -half + 0.05 + k * bay * 2 * 0.94;
    if (k === BAYS / 2) continue;
    for (const m of [-1, 1]) {
      for (const [n, at] of [[1, z + 0.12], [-1, z + bay * 2 * 0.94 - 0.12]] as const) {
        s.box([m * 0.25, 0.47, at], [0.28, 0.02, 0.17], wood);
        s.box([m * 0.25, 0.63, at - n * 0.095], [0.28, 0.32, 0.018], wood);
        s.box([m * 0.25, 0.395, at], [0.24, 0.14, 0.03], tinted(wood, -0.2));
        s.level(3, () => {
          for (let j = 0; j < 5; j++) s.box([m * 0.25, 0.51 + j * 0.055, at - n * 0.082], [0.27, 0.035, 0.01], tinted(wood, 0.12));
          for (let j = 0; j < 4; j++) s.box([m * 0.25, 0.483, at - 0.063 + j * 0.042], [0.27, 0.008, 0.032], tinted(wood, 0.12));
        });
      }
    }
  }
  for (const z of [-1, 0, 1]) { // small lamps along the ceiling
    s.ball([0, 1.0, z], [0.035, 0.03, 0.035], { color: '#f6e6b8', kind: 'lamp' }, 10, 6);
    s.level(3, () => s.tube([0, 1.02, z], [0, 1.045, z], 0.03, 0.045, BRASS, 10));
  }
  s.level(3, () => {
    for (const m of [-1, 1]) {
      s.tube([m * 0.27, 0.96, -half], [m * 0.27, 0.96, half], 0.006, 0.006, BRASS, 6); // luggage rack
      s.tube([m * 0.37, 0.95, -half], [m * 0.37, 0.95, half], 0.006, 0.006, BRASS, 6);
    }
    s.box([0.32, 0.99, -0.8], [0.13, 0.07, 0.2], { color: '#8c5636', kind: 'boards' }); // somebody's case
    s.box([-0.32, 0.985, 0.55], [0.12, 0.06, 0.16], { color: '#5b7a6a', kind: 'boards' });
  });
}
