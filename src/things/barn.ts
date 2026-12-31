import type { Pose, Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
import { stand, times } from '../lib/matrix.ts';
import type { Mat4, V3 } from '../lib/matrix.ts';
import { TAU, mix } from '../lib/numbers.ts';
import { about } from '../abilities/year.ts';
import type { Site } from '../world/site.ts';
import { LOW, PASTURES, cow, cowPose } from './cow.ts';
import { roof, tint, window } from './joinery.ts';
// Where the cattle spend the winter: a low timber barn on a stone foot, with hay above to keep
// them warm, and its doors held open so that you can look in at them.
const LOOKS = [
  { name: 'Dark timber', wood: '#7a5238', door: '#94623c', roof: '#7d6a5c' },
  { name: 'Red doors', wood: '#8d6444', door: '#9c3f33', roof: '#77706c' },
] as const;
const [WIDE, LONG, EAVES, RIDGE, FLOOR] = [3.1, 3.8, 1.22, 2.06, 0.05];
const [DOOR, TALL, WALL] = [1.36, 1.02, 0.08];
const [HALF, FRONT] = [WIDE / 2, LONG / 2];
const STALLS = [1.16, 0.06, -1.04] as const; // along each side
const HAY = ['#d6ab62', '#c89a55', '#e0bd7c', '#b98a4a'] as const;
const IRON: Paint = { color: '#3b3836', kind: 'metal' };
const STONE: Paint = { color: '#b0a797', kind: 'stone' };

export const barn: Thing = {
  id: 'barn', name: 'Cow barn', group: 'Homes and buildings', place: 'Firnmere', looks: LOOKS.map((l) => l.name), variants: 2, solid: 2.1,
  size: { wide: 12.4, long: 14.4, high: 7 },
  room: [[-HALF + 0.03, 0, -FRONT + 0.03], [HALF - 0.03, EAVES, FRONT - 0.05]],
  recipe(look, seed, level) {
    const c = LOOKS[look % LOOKS.length];
    const s = new Shaper(seed, level);
    const wood: Paint = { color: c.wood, kind: 'boards' };
    const dark: Paint = { color: tint(c.wood, -0.25), kind: 'boards' };
    shell(s, wood, dark);
    roof(s, { wide: WIDE, long: LONG, eaves: EAVES, ridge: RIDGE, side: 0.5, gable: 0.48, tiles: { color: c.roof, kind: 'shingle' }, wood: dark });
    for (const m of [-1, 1]) leaf(s, m, { color: c.door, kind: 'boards' }, dark);
    loft(s, dark);
    for (const turn of [Math.PI / 2, -Math.PI / 2]) {
      s.frame(stand(0, 0, 0, turn), () => {
        for (const x of STALLS) window(s, [x, 0.8, HALF + 0.01], 0.3, 0.22, { frame: { color: '#e9dfc9' } });
      });
    }
    stalls(s, dark);
    for (const z of [1.2, -0.5]) lantern(s, [0, EAVES - 0.02, z], 0.23);
    s.level(2, () => s.box([-HALF + 0.42, 0.98, FRONT + 0.14], [0.03, 0.03, 0.24], dark));
    lantern(s, [-HALF + 0.42, 0.97, FRONT + 0.24], 0.06);
    yard(s);
    weights(s);
    return { barn: s.done() };
  },
  joins: { town: (site) => PASTURES.forEach((herd, k) => build(site, herd, k)) },
};

/** As near its herd as there is room, beside a lane and facing it. */
function build(site: Site, [hx, hz]: readonly [number, number], k: number): void {
  const { land } = site;
  const step = 1.25;
  let best: { x: number; z: number; turn: number; cost: number } | null = null;
  for (const lane of land.lanes) {
    for (let i = 2; i < lane.line.length - 2; i += 2) {
      const [[ax, az], [bx, bz], [x0, z0]] = [lane.line[i - 1], lane.line[i + 1], lane.line[i]];
      const d = Math.hypot(bx - ax, bz - az);
      for (const side of [-1, 1]) for (const off of [4.2, 4.2 + step]) {
        const [nx, nz] = [(-(bz - az) / d) * side, ((bx - ax) / d) * side];
        const [x, z] = [x0 + nx * off, z0 + nz * off];
        const cost = Math.hypot(x - hx, z - hz) + off;
        if ((best && cost >= best.cost) || land.gap(land.toWater, x, z) < 4.4 || land.gap(land.toRail, x, z) < 5.5) continue;
        if (land.gap(land.toLane, x, z) < 3 || land.slope(x, z) > 0.3 || !site.free(x, z, 3)) continue;
        best = { x, z, turn: Math.atan2(-nx, -nz), cost };
      }
    }
  }
  if (!best) return;
  const { x, z, turn } = best;
  site.take(x, z, 2.5);
  site.put({ x, z, turn: turn + site.dice('turns').part(k).between(-0.12, 0.12), y: land.level(x, z, 2.5), look: k % LOOKS.length, seed: (k % 2) + 1 });
}

function shell(s: Shaper, wood: Paint, dark: Paint): void {
  const foot = 0.42;
  s.box([0, FLOOR - 0.3, 0], [WIDE, 0.6, LONG], { color: '#8b7d69', kind: 'rock' });
  const wall = (at: V3, [w, d]: readonly [number, number]): void => {
    s.box([at[0], foot / 2 - 0.1, at[2]], [w + 0.05, foot + 0.2, d + 0.05], STONE);
    s.box([at[0], (foot + EAVES) / 2, at[2]], [w, EAVES - foot, d], wood);
  };
  const beside = (WIDE - DOOR) / 2;
  for (const m of [-1, 1]) {
    wall([m * (HALF - WALL / 2), 0, 0], [WALL, LONG]);
    wall([m * (HALF - beside / 2), 0, FRONT - WALL / 2], [beside, WALL]);
  }
  wall([0, 0, -FRONT + WALL / 2], [WIDE, WALL]);
  s.box([0, (TALL + EAVES) / 2, FRONT - WALL / 2], [DOOR, EAVES - TALL, WALL], wood);
  s.box([0, EAVES, 0], [WIDE - 0.05, 0.05, LONG - 0.05], dark); // the floor of the hayloft
  for (const z of [FRONT - WALL, -FRONT]) s.slab([[-HALF, EAVES], [HALF, EAVES], [0, RIDGE - 0.01]], z, z + WALL, wood);
  s.level(2, () => {
    for (const z of [FRONT, -FRONT]) {
      s.box([0, EAVES + 0.01, z], [WIDE + 0.1, 0.09, 0.12], dark);
      for (const m of [-1, 1]) s.box([m * (HALF - 0.02), (foot + EAVES) / 2, z], [0.12, EAVES - foot, 0.12], dark);
    }
    for (const m of [-1, 1]) s.box([m * (DOOR / 2 + 0.005), TALL / 2, FRONT - 0.04], [0.1, TALL, 0.2], dark);
    s.box([0, TALL + 0.03, FRONT], [DOOR + 0.2, 0.09, 0.14], dark);
    for (const z of STALLS) s.box([0, EAVES - 0.07, z - 0.55], [WIDE - 0.2, 0.1, 0.09], dark); // beams that carry the hay
    s.box([0, 0, FRONT + 0.2], [DOOR + 0.1, 0.09, 0.42], { color: '#9d9587', kind: 'rock' });
  });
}

/** One leaf of the door, swung right back against the wall, with a heart sawn out of it. */
function leaf(s: Shaper, m: number, paint: Paint, dark: Paint): void {
  const [wide, z] = [DOOR / 2 - 0.02, FRONT + 0.07];
  const x = m * (DOOR / 2 + 0.06 + wide / 2);
  const pale: Paint = { ...paint, color: tint(paint.color, 0.22) };
  s.level(2, () => {
    s.box([x, TALL / 2 + 0.03, z], [wide, TALL - 0.06, 0.04], paint);
    for (const y of [0.16, 0.9]) s.box([x, y, z + 0.028], [wide, 0.07, 0.02], pale);
    const lean = Math.atan2(0.67, wide);
    s.frame(stand(x, 0.53, z + 0.026, 0, 1, 0, m * lean), () => s.box([0, 0, 0], [Math.hypot(0.67, wide) - 0.07, 0.06, 0.016], pale));
  });
  s.level(3, () => {
    for (const y of [0.16, 0.9]) s.box([x - m * wide * 0.32, y, z + 0.042], [wide * 0.36, 0.022, 0.008], IRON);
    const heart = Array.from({ length: 24 }, (_, k): [number, number] => {
      const a = (k / 24) * TAU;
      const [px, py] = [16 * Math.sin(a) ** 3, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)];
      return [x - m * 0.12 - px * 0.0066, 0.7 + py * 0.0066];
    });
    s.slab(heart, z + 0.018, z + 0.024, { ...dark, color: '#2c211b' });
  });
}

/** An open hatch in the gable, with the hay showing. */
function loft(s: Shaper, dark: Paint): void {
  const y = 1.53;
  s.level(2, () => {
    s.box([0, y, FRONT + 0.005], [0.56, 0.4, 0.02], { color: '#33261d', kind: 'boards' });
    for (const m of [-1, 1]) s.box([m * 0.3, y, FRONT + 0.02], [0.05, 0.46, 0.05], dark);
    for (const m of [-1, 1]) s.box([0, y + m * 0.22, FRONT + 0.02], [0.66, 0.05, 0.06], dark);
    s.box([0, 1.82, FRONT + 0.2], [0.06, 0.06, 0.44], dark); // the beam that hay is hauled up on
  });
  heap(s, [0, y - 0.13, FRONT - 0.02], [0.25, 0.15, 0.1], 'loft');
  s.level(3, () => {
    s.tube([0, 1.8, FRONT + 0.36], [0, 1.42, FRONT + 0.36], 0.006, 0.006, { color: '#c9b58c' }, 5);
    s.ball([0, 1.785, FRONT + 0.36], [0.025, 0.032, 0.012], IRON, 9, 6);
  });
}

/** Hay: a rough golden lump, and near to, the stalks that stick out of it. */
function heap(s: Shaper, at: V3, [rx, ry, rz]: V3, name: string, stalks = 70): void {
  const roll = s.dice(`hay ${name}`);
  s.level(2, () => s.ball(at, [rx, ry, rz], { color: HAY[1] }, 12, 7, 0.3));
  s.level(3, () => {
    for (let k = 0; k < stalks; k++) {
      const [a, up] = [roll.between(0, TAU), roll.between(0.05, 1)];
      const out = Math.sqrt(1 - up * up);
      const on: V3 = [at[0] + Math.sin(a) * out * rx * 0.95, at[1] + up * ry * 0.95, at[2] + Math.cos(a) * out * rz * 0.95];
      const root: V3 = [mix(at[0], on[0], 0.7), mix(at[1], on[1], 0.7), mix(at[2], on[2], 0.7)]; // well inside the lump
      const to: V3 = [on[0] + roll.between(-0.09, 0.09), on[1] + roll.between(-0.03, 0.05), on[2] + roll.between(-0.09, 0.09)];
      s.tube(root, to, 0.0035, 0.002, { color: roll.pick(HAY) }, 3, false);
    }
  });
}

function stalls(s: Shaper, dark: Paint): void {
  const pale: Paint = { ...dark, color: tint(dark.color, 0.2) };
  s.level(2, () => {
    for (const m of [-1, 1]) {
      s.box([m * 0.98, FLOOR + 0.015, 0.06], [1.02, 0.03, LONG - 0.24], { color: '#c79c58' }); // a bed of straw
      s.box([m * 0.33, 0.13, 0.06], [0.04, 0.17, 3.3], pale); // the manger, along the passage
      s.box([m * 0.5, 0.1, 0.06], [0.04, 0.1, 3.3], pale);
      for (const z of [0.61, -0.49]) {
        s.box([m * 1.04, 0.36, z], [0.86, 0.05, 0.035], pale);
        s.box([m * 1.04, 0.22, z], [0.86, 0.05, 0.035], pale);
        s.box([m * 0.58, (EAVES + FLOOR) / 2, z], [0.075, EAVES - FLOOR, 0.075], dark);
      }
    }
  });
  for (const m of [-1, 1]) for (const z of STALLS) heap(s, [m * 0.41, 0.15, z], [0.085, 0.07, 0.4], `${m},${z}`, 46);
  const roll = s.dice('straw');
  s.level(3, () => { // loose straw, on the beds and trodden out into the passage
    for (let k = 0; k < 700; k++) {
      const out = k % 6 === 0;
      const x = out ? roll.between(-0.3, 0.3) : (roll.chance(0.5) ? 1 : -1) * roll.between(0.53, 1.45);
      const z = out ? roll.between(-1.6, FRONT - 0.12) : roll.between(-1.66, 1.75);
      const [a, l, y] = [roll.between(0, Math.PI), roll.between(0.03, 0.08), FLOOR + (out ? 0.001 : roll.between(0.026, 0.032))];
      s.tube([x - Math.cos(a) * l, y, z - Math.sin(a) * l], [x + Math.cos(a) * l, y + roll.between(0, 0.02), z + Math.sin(a) * l],
        0.004, 0.003, { color: roll.pick(HAY) }, 3, false);
    }
  });
}

function lantern(s: Shaper, [x, y, z]: V3, drop: number): void {
  const at = y - drop;
  s.level(2, () => {
    s.tube([x, y, z], [x, at, z], 0.005, 0.005, IRON, 5);
    s.box([x, at - 0.07, z], [0.065, 0.09, 0.065], { color: '#ffd68a', kind: 'lamp' });
    s.tube([x, at - 0.025, z], [x, at + 0.01, z], 0.055, 0.012, IRON, 8);
    s.box([x, at - 0.12, z], [0.085, 0.014, 0.085], IRON);
  });
  s.level(3, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box([x + a * 0.035, at - 0.07, z + b * 0.035], [0.007, 0.095, 0.007], IRON);
  });
}

/** What stands about outside: milk churns, bales, and a fork against the wall. */
function yard(s: Shaper): void {
  const roll = s.dice('yard');
  const tin: Paint = { color: '#aeb3b3', kind: 'metal' };
  for (const [x, z, size] of [[-1.42, FRONT + 0.2, 1], [-1.25, FRONT + 0.3, 0.92]] as const) {
    s.frame(stand(x, 0, z, roll.next() * 6, size), () => s.level(2, () => {
      s.tube([0, -0.05, 0], [0, 0.15, 0], 0.062, 0.062, tin, 14);
      s.tube([0, 0.15, 0], [0, 0.19, 0], 0.062, 0.036, tin, 14);
      s.tube([0, 0.19, 0], [0, 0.225, 0], 0.036, 0.042, tin, 14);
      s.level(3, () => {
        s.tube([0, 0.222, 0], [0, 0.238, 0], 0.046, 0.042, tin, 14);
        for (const m of [-1, 1]) s.tube([m * 0.06, 0.13, 0], [m * 0.046, 0.19, 0], 0.006, 0.006, tin, 6);
        for (const y of [0.03, 0.12]) s.tube([0, y, 0], [0, y + 0.008, 0], 0.065, 0.065, tin, 14);
      });
    }));
  }
  const bales = [[1.38, 0.08, 0.02], [1.36, 0.25, -0.04], [1.36, 0.08, 0.27]] as const;
  bales.forEach(([x, y, z], k) => s.frame(stand(x, y, FRONT + 0.24 + z, roll.between(-0.12, 0.12)), () => {
    s.level(2, () => s.box([0, 0, 0], [0.34, 0.17, 0.21], { color: HAY[k] }));
    s.level(3, () => {
      for (const m of [-0.09, 0.09]) s.box([m, 0, 0], [0.008, 0.174, 0.214], { color: '#8d6f3a' });
      const own = s.dice(`bale ${k}`);
      for (let j = 0; j < 60; j++) {
        const on: V3 = [own.between(-0.17, 0.17), 0.085, own.between(-0.1, 0.1)];
        const side = own.chance(0.5);
        const from: V3 = side ? on : [on[0], own.between(-0.08, 0.08), 0.105];
        const by: V3 = side ? [own.between(-0.05, 0.05), 0.015, own.between(-0.04, 0.04)] : [own.between(-0.05, 0.05), own.between(-0.03, 0.03), 0.012];
        s.tube(from, [from[0] + by[0], from[1] + by[1], from[2] + by[2]], 0.0032, 0.002, { color: own.pick(HAY) }, 3, false);
      }
    });
  }));
  s.level(3, () => { // the hay fork
    const [x, z] = [0.79, FRONT + 0.13];
    s.tube([x, 0.0, z + 0.12], [x + 0.03, 0.56, z], 0.009, 0.009, { color: '#b98f5c' }, 6);
    for (const m of [-1, 0, 1]) s.tube([x + 0.03 + m * 0.012, 0.56, z], [x + 0.034 + m * 0.036, 0.72, z - 0.01], 0.005, 0.002, IRON, 5);
  });
}

/** Stones along the roof, that hold its boards down in a storm. */
function weights(s: Shaper): void {
  const roll = s.dice('weights');
  const slope = (RIDGE - EAVES) / HALF;
  s.level(2, () => {
    for (const m of [-1, 1]) for (const t of [0.42, 0.86]) for (let k = 0; k < 6; k++) {
      const [x, z] = [m * (HALF + 0.5) * (t + roll.between(-0.03, 0.03)), mix(-FRONT, FRONT, (k + 0.5) / 6) + roll.between(-0.16, 0.16)];
      const r = roll.between(0.055, 0.085);
      s.ball([x, RIDGE - Math.abs(x) * slope + 0.1, z], [r, r * 0.62, r * roll.between(0.9, 1.3)],
        { color: roll.pick(['#9a958c', '#8a857d', '#a8a196']), kind: 'rock' }, 8, 5, 0.22);
    }
  });
}

// ---- the cattle inside
interface Stalled { at: Mat4; seed: number; lying: boolean
  /** seconds she will go on enjoying being petted, and how much she does, 0 to 1 */
  left: number; joy: number }

/** A cow in her stall, for as long as the snow lies. She is the same cow that grazes in summer. */
export const stalled: Thing<Stalled> = {
  id: 'stalled', name: 'Cow in the barn', group: 'Animals', place: 'Firnmere', looks: cow.looks, variants: 2, size: cow.size,
  room: [[-1, -1, -1], [1, 1, 1]], // the lanterns light her too
  about: (_look, year) => about(year, 3, 3),
  acts: [['', 'As she likes'], ['graze', 'Eat hay'], ['sit', 'Lie in the straw'], ['pet', 'Being petted']],
  recipe: (look, seed, level) => cow.recipe(look, seed, level),
  start: (seed, at, index) => ({ at, seed, lying: index % 3 === 1, left: 0, joy: 0 }),
  step(s, { act }, dt) {
    const left = act === 'pet' ? 5 : Math.max(0, s.left - dt);
    if (!left && s.joy < 0.001) return s;
    return { ...s, left, joy: s.joy + ((left > 0 ? 1 : 0) - s.joy) * (1 - Math.exp(-2.6 * dt)) };
  },
  use: { text: () => 'Pet the cow', act: (s) => ({ ...s, left: 5 }), near: 1.75, middle: [0, 0.4, 0.2], round: 0.36, front: true },
  where: (s) => s.at,
  pose(s, { time, act }): Pose {
    const t = time + s.seed;
    if (act ? act === 'sit' : s.lying) return cowPose(t * 0.6, { gone: 0, going: 0, down: 0, alert: 0, joy: s.joy }, LOW);
    const eating = act === 'graze' ? 1 : 0.5 + 0.5 * Math.sin(t * 0.21); // down for a mouthful, and up to chew it
    return cowPose(t, { gone: 0, going: 0, down: Math.min(1, Math.max(0, eating * 1.6 - 0.3)) * 0.78 * (1 - s.joy), alert: 0, joy: s.joy });
  },
  joins: {
    animals(site) {
      site.placed.filter((p) => p.thing === 'barn').forEach((home, k) => {
        [-1, 1].forEach((side, a) => STALLS.forEach((z, b) => {
          const index = a * 4 + b;
          const at = times(home.at, stand(side * 0.93, FLOOR + 0.03, z, (-side * Math.PI) / 2 + (b - 1) * 0.08));
          site.put({ x: at[12], z: at[14], at, index, look: (index + k) % 2, seed: 300 + k * 10 + index });
        }));
      });
    },
  },
};
