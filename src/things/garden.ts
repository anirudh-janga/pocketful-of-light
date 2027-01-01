import type { Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
import type { V3 } from '../lib/matrix.ts';
import { stand } from '../lib/matrix.ts';
import { TAU, mix } from '../lib/numbers.ts';
import { gardenBeside, homesOf } from './garden-plot.ts';
import { GOLDEN, round } from './petals.ts';
// A farmhouse garden, as they are laid out all over the foothills of the Alps: a fence of pickets, two paths
// that cross, four square beds edged with stones from the fields, and something pretty in the middle. What
// grows in the beds is in garden-beds.ts, as it changes with the year; all here stays the winter.
// After https://www.babs.admin.ch/dam/de/sd-web/GTqMrX7aTsNY/gaerten3_merkblatt-de.pdf
export const HALF = 1.05; // from the middle to the fence: 3.15 m
const STRIPS = 5; // of floor
export const BED = { at: 0.55, half: 0.32, soil: 0.045 } as const; // how far out each bed is, and how high its earth
export const GATE = 0.24; // half of the way in, which is in the middle of the side that faces +z
const POST = 0.33; // a metre
const PICKET = 0.27;

interface Look { name: string; wood: string; tones: readonly string[]; tip: 'point' | 'round' | 'flat'; arch: boolean; roses: readonly string[] }
const LOOKS: readonly Look[] = [
  {
    name: 'Grey larch', wood: '#a2978a', tones: ['#ada294', '#9d9285', '#b6ab9c', '#a59883'], tip: 'point', arch: false,
    roses: ['#e9849b', '#f3b3bf'],
  },
  {
    name: 'White, with an arch of roses', wood: '#e9e3d4', tones: ['#f3eee1', '#ebe5d6', '#f7f3e8'], tip: 'round', arch: true,
    roses: ['#d9536b', '#ea8596'],
  },
  {
    name: 'Brown, with an arch of roses', wood: '#85603f', tones: ['#94704c', '#8a6544', '#9d7953', '#7f5c3d'], tip: 'flat', arch: true,
    roses: ['#f6e3c0', '#f8d08c'],
  },
];
const LEAVES = ['#5d8a45', '#4f7c3c', '#6b9a4c'] as const;

/** One picket, its foot at 0 on the rail's far side, facing +z. */
function picket(s: Shaper, x: number, wide: number, high: number, tip: Look['tip'], paint: Paint): void {
  const [h, top] = [wide / 2, high - wide * 0.6];
  const tops: readonly (readonly [number, number])[] = {
    point: [[h, top], [0, high], [-h, top]] as const,
    round: [[h, top], [h * 0.62, high - h * 0.28], [0, high], [-h * 0.62, high - h * 0.28], [-h, top]] as const,
    flat: [[h, high - h * 0.5], [-h, high]] as const,
  }[tip];
  s.slab([[x - h, 0.022], [x + h, 0.022], ...tops.map(([a, y]) => [x + a, y] as const)], 0, 0.009, paint);
}

/** A length of fence along x from a to b, its pickets on the +z side. */
function run(s: Shaper, name: string, a: number, b: number, { wood, tones, tip }: Look): void {
  const d = s.dice(name);
  const timber: Paint = { color: wood, kind: 'boards' };
  for (const y of [0.085, 0.215]) s.box([(a + b) / 2, y, -0.009], [b - a, 0.024, 0.018], timber);
  const many = Math.round((b - a) / 0.053);
  s.level(2, () => {
    for (let k = 0; k < many; k++) { // cut and nailed by hand: no two quite as high, or quite upright
      const x = mix(a, b, (k + 0.5) / many) + d.between(-0.003, 0.003);
      const [high, tone, lean] = [PICKET + d.between(-0.009, 0.009), d.pick(tones), d.between(-0.025, 0.025)];
      s.frame(stand(x, 0, 0, 0, 1, 0, lean), () => {
        picket(s, 0, d.between(0.028, 0.033), high, tip, { color: tone, kind: 'boards' });
        s.level(4, () => {
          for (const y of [0.085, 0.215]) s.ball([0, y, 0.009], [0.0028, 0.0028, 0.0016], { color: '#4b4743', kind: 'metal' }, 5, 3);
        });
      });
    }
  });
}

function post(s: Shaper, x: number, z: number, high: number, wood: string): void {
  s.box([x, high / 2 - 0.05, z], [0.034, high + 0.1, 0.034], { color: wood, kind: 'boards' });
  s.level(2, () => s.box([x, high + 0.004, z], [0.044, 0.01, 0.044], { color: wood, kind: 'boards' }));
}

function fence(s: Shaper, look: Look): void {
  for (let side = 0; side < 4; side++) {
    s.frame(stand(0, 0, 0, (side * TAU) / 4), () => {
      s.frame(stand(0, 0, HALF), () => {
        post(s, -HALF, 0, POST, look.wood);
        if (side) {
          post(s, 0, -0.022, POST * 0.86, look.wood);
          run(s, `side ${side}`, -HALF, HALF, look);
          return;
        }
        for (const m of [-1, 1]) {
          post(s, m * GATE, 0, POST + 0.04, look.wood);
          run(s, `front ${m}`, m < 0 ? -HALF : GATE, m < 0 ? -GATE : HALF, look);
        }
        gate(s, look);
      });
    });
  }
}

/** It stands open, swung in against the bed, on two iron straps. */
function gate(s: Shaper, look: Look): void {
  const wide = GATE * 2 - 0.05;
  const timber: Paint = { color: look.wood, kind: 'boards' };
  s.frame(stand(GATE - 0.016, 0.006, -0.03, -1.7), () => {
    s.frame(stand(-wide - 0.004, 0, 0), () => {
      run(s, 'gate', 0, wide, look);
      s.level(2, () => { // the brace runs up from the hinge, and holds the free end
        s.slab([[0.012, 0.19], [wide - 0.03, 0.09], [wide - 0.005, 0.105], [0.03, 0.21]], -0.017, -0.001, timber);
        for (const y of [0.085, 0.215]) s.box([wide - 0.03, y, -0.02], [0.09, 0.012, 0.005], { color: '#46423e', kind: 'metal' });
      });
    });
  });
}

/** Roses over the way in, on hoops of lath. */
function arch(s: Shaper, { wood, roses }: Look): void {
  const [foot, top, deep] = [0.6, 0.82, 0.085];
  const lath: Paint = { color: wood, kind: 'boards' };
  const spot = (t: number): V3 => { // up one side, over, and down the other: t from 0 to 1
    const legs = foot / (foot * 2 + GATE * Math.PI);
    if (t < legs) return [-GATE - 0.012, (t / legs) * foot, 0];
    if (t > 1 - legs) return [GATE + 0.012, ((1 - t) / legs) * foot, 0];
    const a = ((t - legs) / (1 - legs * 2)) * Math.PI;
    return [-Math.cos(a) * (GATE + 0.012), foot + Math.sin(a) * (top - foot), 0];
  };
  const STEPS = 18;
  s.frame(stand(0, 0, HALF - 0.02), () => {
    for (const z of [-deep, deep]) {
      s.box([-GATE - 0.012, -0.04, z], [0.016, 0.1, 0.016], lath);
      s.box([GATE + 0.012, -0.04, z], [0.016, 0.1, 0.016], lath);
      for (let k = 0; k < STEPS; k++) {
        const [a, b] = [spot(k / STEPS), spot((k + 1) / STEPS)];
        s.tube([a[0], a[1], z], [b[0], b[1], z], 0.0095, 0.0095, lath, 5);
      }
    }
    s.level(2, () => {
      for (let k = 1; k < STEPS; k++) {
        const [x, y] = spot(k / STEPS);
        s.tube([x, y, -deep - 0.012], [x, y, deep + 0.012], 0.0055, 0.0055, lath, 4);
      }
    });
    const d = s.dice('roses');
    for (let k = 0; k < 330; k++) { // thin at the foot, thick overhead
      const held = d.chance(0.5); // by one of the two hoops, or by a lath between them
      const t = held ? d.next() : Math.ceil(d.next() * (STEPS - 1)) / STEPS;
      const [x, y] = spot(t);
      if (d.next() > mix(0.35, 1, Math.min(1, y / foot))) continue;
      const out = d.between(-0.012, 0.03);
      const a = Math.atan2(Math.max(0, y - foot), x);
      const at: V3 = [x + Math.cos(a) * out, y + Math.sin(a) * out, held ? d.pick([-deep, deep]) + d.between(-0.012, 0.012) : d.between(-deep, deep)];
      const rose = k % 4 === 0 && out > 0;
      s.leaf(at, rose ? d.between(0.02, 0.029) : d.between(0.026, 0.038), [Math.cos(a) * 0.6, 0.8, at[2] * 3], rose ? 'blossom' : 'round', {
        color: d.pick(rose ? roses : LEAVES), shade: rose ? 1.05 : mix(0.7, 1.08, (out + 0.012) / 0.042), level: k % 3 ? 3 : 2,
        far: 1.6, sway: 0.4, year: 'summer',
      }, d.next() * TAU);
    }
  });
}

/** Stones from the fields round one bed, each pushed into the earth beside the last. */
function edging(s: Shaper, name: string): void {
  const d = s.dice(name);
  const { half, soil } = BED;
  for (let side = 0; side < 4; side++) {
    s.frame(stand(0, 0, 0, (side * TAU) / 4), () => {
      s.box([0, soil / 2 - 0.03, half + 0.016], [half * 2 + 0.03, soil + 0.05, 0.03], { color: '#a59c8e', kind: 'rock' });
      s.level(3, () => {
        let x = -half - 0.02;
        while (x < half) {
          const long = d.between(0.035, 0.06);
          const color = d.pick(['#b7ae9f', '#a69d90', '#c3b9a8', '#99938b', '#aaa38f']);
          const at: V3 = [x + long, soil * 0.45, half + 0.018 + d.between(-0.006, 0.006)];
          s.ball(at, [long, d.between(0.034, 0.045), d.between(0.028, 0.036)], { color, kind: 'rock' }, 7, 3, 0.14);
          x += long * 1.86;
        }
      });
    });
  }
}

function bed(s: Shaper, name: string): void {
  const { half, soil } = BED;
  const earth: Paint = { color: '#6b5140' };
  s.box([0, soil / 2 - 0.05, 0], [half * 2, soil + 0.1, half * 2], earth);
  s.level(2, () => { // raked up into low rows, with the furrows between them in shade
    for (let k = 0; k < 5; k++) {
      const x = mix(-half, half, (k + 0.5) / 5);
      s.slab([[x - 0.05, soil - 0.003], [x + 0.05, soil - 0.003], [x + 0.022, soil + 0.012], [x - 0.022, soil + 0.012]], -half + 0.015, half - 0.015,
        { color: '#755a46' });
    }
  });
  const d = s.dice(`clods ${name}`);
  s.level(4, () => {
    for (let k = 0; k < 90; k++) {
      const r = d.between(0.004, 0.01);
      const at: V3 = [d.between(-half, half) * 0.95, soil + 0.004, d.between(-half, half) * 0.95];
      s.ball(at, [r, r * 0.8, r], { color: d.pick(['#5e4637', '#7d614b', '#6b5140']) }, 5, 3, 0.2);
    }
  });
  edging(s, name);
}

/** A ring of stones in the middle, and in it a rose grown as a little tree, tied to a stake. */
function middle(s: Shaper, { roses }: Look): void {
  s.box([0, 0.012, 0], [0.13, 0.05, 0.13], { color: '#6b5140' });
  const d = s.dice('rose tree');
  s.level(2, () => {
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU + d.between(-0.06, 0.06);
      s.ball(round(a, 0.096, 0.02), [0.036, d.between(0.03, 0.038), 0.036], { color: d.pick(['#b7ae9f', '#a69d90', '#c3b9a8']), kind: 'rock' }, 7, 4, 0.14);
    }
  });
  s.tube([0, 0, 0], [0.005, 0.32, 0], 0.0085, 0.0065, { color: '#7b6146' }, 6);
  s.tube([0.018, 0, -0.012], [0.02, 0.29, -0.012], 0.0055, 0.0055, { color: '#b49a75', kind: 'boards' }, 5);
  s.level(3, () => { for (const y of [0.12, 0.25]) s.tube([0.012, y, -0.006], [0.012, y + 0.007, -0.006], 0.017, 0.017, { color: '#d8c79a' }, 7); });
  const crown: V3 = [0.005, 0.375, 0];
  for (let k = 0; k < 6; k++) {
    const tip: V3 = [crown[0] + Math.sin(k * GOLDEN) * 0.06, crown[1] + 0.02, Math.cos(k * GOLDEN) * 0.06];
    s.tube([0.005, 0.31, 0], tip, 0.004, 0.002, { color: '#7b6146' }, 4);
  }
  for (let k = 0; k < 120; k++) {
    const y = 1 - ((k + 0.5) / 120) * 1.75;
    const flat = Math.sqrt(Math.max(0, 1 - y * y));
    const [a, r] = [k * GOLDEN, k % 3 ? d.between(0.05, 0.09) : d.between(0.085, 0.102)];
    const way: V3 = [Math.sin(a) * flat, y, Math.cos(a) * flat];
    const rose = k % 3 === 0;
    const at: V3 = [crown[0] + way[0] * r, crown[1] + way[1] * r * 0.85, way[2] * r];
    s.leaf(at, rose ? d.between(0.019, 0.026) : d.between(0.024, 0.034), [way[0], way[1] + 0.6, way[2]],
      rose ? 'blossom' : 'round', {
        color: d.pick(rose ? roses : LEAVES), shade: rose ? 1.04 : mix(0.66, 1.05, r / 0.09), level: k % 4 > 1 ? 3 : 2, far: 1.5, sway: 0.5, year: 'summer',
      }, d.next() * TAU);
  }
}

function paths(s: Shaper): void {
  s.box([0, -0.05, 0], [HALF * 2 - 0.03, 0.12, HALF * 2 - 0.03], { color: '#cbbd9f' });
  s.box([0, -0.07, HALF + 0.09], [GATE * 1.8, 0.155, 0.24], { color: '#cbbd9f' });
  const d = s.dice('gravel');
  s.level(4, () => {
    for (let k = 0; k < 700; k++) {
      const [x, z] = [d.between(-1, 1) * (HALF - 0.05), d.between(-1, 1) * (HALF - 0.05)];
      if (Math.abs(Math.abs(x) - BED.at) < BED.half && Math.abs(Math.abs(z) - BED.at) < BED.half) continue;
      const r = d.between(0.004, 0.0085);
      s.ball([x, 0.0105, z], [r, r * 0.6, r * 0.85], { color: d.pick(['#b8ab91', '#ddd1b8', '#a89d88', '#c9b796']) }, 5, 3, 0.2);
    }
  });
}

export const garden: Thing = {
  id: 'garden', name: 'Kitchen garden', group: 'Round the houses', size: { long: 6.4, wide: 6.4 }, looks: LOOKS.map((l) => l.name),
  solid: 0.05, // the rose tree
  walls: [[-HALF, -HALF, HALF, -HALF], [-HALF, -HALF, -HALF, HALF], [HALF, -HALF, HALF, HALF], [-HALF, HALF, -GATE, HALF], [GATE, HALF, HALF, HALF]],
  recipe(k, seed, level) {
    const s = new Shaper(seed, level);
    const look = LOOKS[k % LOOKS.length];
    paths(s);
    for (const x of [-1, 1]) for (const z of [-1, 1]) s.frame(stand(x * BED.at, 0, z * BED.at), () => bed(s, `bed ${x} ${z}`));
    middle(s, look);
    fence(s, look);
    if (look.arch) arch(s, look);
    return { garden: s.done() };
  },
  joins: {
    town(site) {
      const { land } = site;
      homesOf(site).forEach((home, k) => {
        const plot = gardenBeside(site, home, HALF);
        if (!plot) return;
        const { x, z, turn, y } = plot;
        land.level(x, z, HALF * 1.45, y, 1.1, HALF / 2);
        for (let k = 0; k < STRIPS; k++) { // a floor has round ends: one as wide as the garden would keep the grass away outside the fence
          const half = HALF / STRIPS;
          const [aside, long] = [(k * 2 + 1) * half - HALF, HALF - half];
          const [c, s] = [Math.cos(turn), Math.sin(turn)];
          const end = (m: number): V3 => [x + c * aside + s * long * m, y + 0.01, z - s * aside + c * long * m];
          site.deck({ a: end(-1), b: end(1), half }, true);
        }
        site.take(x, z, HALF * 1.45);
        site.put({ x, z, turn, y, look: k % LOOKS.length, seed: 1, index: k });
      });
    },
  },
};
