import type { Thing } from '../core/thing.ts';
import type { Site } from '../world/site.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
import { stand } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
// A bench to sit on, as they stand by paths in the Alps: red boards on two frames of timber, or half
// a log on two stumps. It faces along z. Each one is put where the map says that the view is good.
export const SEAT = { high: 0.152, deep: 0.02 } as const; // 46 cm up, and where you sit from front to back
export const EYE = 0.4; // and your eyes: 1.2 m, sitting
const WIDE = 0.6; // 1.8 m
const LEAN = 0.24; // how far the back leans, in radians
const TIMBER: Paint = { color: '#80674f', kind: 'boards' };
const BARK: Paint = { color: '#6d5442', kind: 'rock' };

/** A board along x with its long edges worn round, its middle at 0. */
function board(s: Shaper, long: number, high: number, deep: number, paint: Paint): void {
  const [y, z] = [high / 2, deep / 2];
  const r = Math.min(y, z) * 0.6;
  const outline: [number, number][] = [[z, -y + r], [z, y - r], [z - r, y], [-z + r, y], [-z, y - r], [-z, -y + r], [-z + r, -y], [z - r, -y]];
  s.frame(stand(0, 0, 0, Math.PI / 2), () => s.slab(outline.map(([a, b]) => [-a, b] as const).reverse(), -long / 2, long / 2, paint));
}

function red(s: Shaper): void {
  const d = s.dice('boards');
  const slat = (y: number, z: number, lean: number): void => { // laid by hand: none quite level, or quite as long
    const tone = d.pick(['#a93a2b', '#a13526', '#b0412f']);
    s.frame(stand(d.between(-0.004, 0.004), y, z, 0, 1, lean, d.between(-0.004, 0.004)), () =>
      board(s, WIDE + d.between(-0.008, 0.008), 0.014, 0.044, { color: tone }));
  };
  for (const z of [0.07, 0.02, -0.03]) slat(SEAT.high - 0.007, z, 0.03);
  for (const up of [0.075, 0.135]) slat(SEAT.high + up, -0.062 - up * Math.tan(LEAN), Math.PI / 2 - LEAN);
  for (const m of [-1, 1]) {
    s.frame(stand(m * 0.21, 0, 0), () => {
      s.box([0, 0.02, 0.066], [0.032, 0.236, 0.036], TIMBER); // from well under the ground, for a slope
      s.box([0, SEAT.high - 0.027, 0.004], [0.03, 0.026, 0.168], TIMBER);
      // the hind leg carries on up to hold the back, and leans with it
      s.box([0, 0.0, -0.062], [0.032, 0.276, 0.036], TIMBER);
      s.frame(stand(0, 0.12, -0.062, 0, 1, -LEAN), () => s.box([0, 0.1, -0.004], [0.032, 0.2, 0.026], TIMBER));
    });
  }
  s.level(3, () => { // two bolts through every board, at each frame
    const iron: Paint = { color: '#4a4a48', kind: 'metal' };
    for (const m of [-0.21, 0.21]) {
      for (const z of [0.07, 0.02, -0.03]) s.ball([m, SEAT.high, z], [0.005, 0.0025, 0.005], iron, 7, 4);
    }
  });
}

function log(s: Shaper): void {
  const d = s.dice('log');
  const half = (long: number, r: number, bark: Paint, cut: Paint, up: number): void => { // split, its flat side to +y
    const round = 9;
    const at = (k: number): [number, number] => [Math.cos(Math.PI + (k / round) * Math.PI) * r, Math.sin(Math.PI + (k / round) * Math.PI) * r * up];
    const outline = Array.from({ length: round + 1 }, (_, k) => at(k));
    s.frame(stand(0, 0, 0, Math.PI / 2), () => {
      s.slab(outline, -long / 2, long / 2, bark);
      s.box([0, 0.001, 0], [r * 1.94, 0.004, long * 0.995], cut); // the sawn face
      s.level(2, () => s.slab(outline.map(([x, y]) => [x * 0.88, y * 0.88] as const), -long / 2 - 0.002, long / 2 + 0.002, cut)); // and the ends
    });
  };
  const pale: Paint = { color: '#c9a67a', kind: 'boards' };
  s.frame(stand(0, SEAT.high - 0.002, 0.01, 0, 1, 0, d.between(-0.01, 0.01)), () => half(WIDE * 1.05, 0.088, BARK, pale, 0.85));
  for (const m of [-1, 1]) {
    const lean = d.between(-0.04, 0.04);
    s.frame(stand(m * 0.19, 0, 0.01, d.between(0, TAU), 1, lean), () => s.tube([0, -0.12, 0], [0, SEAT.high - 0.05, 0], 0.062, 0.056, BARK, 10));
    s.tube([m * 0.2, -0.1, -0.072], [m * 0.2, 0.31, -0.108], 0.02, 0.016, BARK, 8);
  }
  s.frame(stand(0, SEAT.high + 0.115, -0.082, 0, 1, Math.PI / 2 - 0.2), () => half(WIDE * 1.02, 0.045, BARK, pale, 0.55));
}

/** The nearest place to a view where a bench stands level, off the path, with nothing before it. */
function restful(site: Site, at: readonly [number, number], look: readonly [number, number]): [number, number] | null {
  const { land } = site;
  for (let k = 0; k < 1600; k++) { // outwards in a spiral
    const [far, round] = [0.42 * Math.sqrt(k), k * 2.4];
    const [x, z] = [at[0] + Math.sin(round) * far, at[1] + Math.cos(round) * far];
    if (!site.open(x, z, 0.75) || !site.free(x, z, 0.8) || land.slope(x, z) > 0.14) continue;
    const long = Math.hypot(look[0] - x, look[1] - z);
    const [dx, dz] = [(look[0] - x) / long, (look[1] - z) / long];
    const eye = land.at(x, z) + EYE;
    const clear = [1.6, 3.2, 5, 7, 10, 14].every((d) => site.free(x + dx * d, z + dz * d, 0.5) && land.at(x + dx * d, z + dz * d) < eye - 0.08);
    // and no house fills the view to either side
    const wide = [-0.45, -0.2, 0, 0.2, 0.45].every((aside) => {
      const [s, c] = [Math.sin(aside), Math.cos(aside)];
      return [4, 7, 10, 13, 16].every((d) => land.gap(land.toHome, x + (dx * c + dz * s) * d, z + (dz * c - dx * s) * d) > 0.5);
    });
    if (clear && wide) return [x, z];
  }
  return null;
}

export const bench: Thing = {
  id: 'bench', name: 'Bench', group: 'Round the houses', solid: 0.2, size: { wide: 1.8, high: 0.95 },
  looks: ['Red boards', 'Half a log'], variants: 3,
  recipe(look, seed, level) {
    const s = new Shaper(seed, level);
    (look ? log : red)(s);
    return { bench: s.done() };
  },
  joins: {
    town(site) {
      const { land } = site;
      land.map.views.forEach(({ at, look }, k) => {
        const spot = restful(site, at, look);
        if (!spot) return;
        const [x, z] = spot;
        const turn = Math.atan2(look[0] - x, look[1] - z);
        site.take(x, z, 0.8);
        // nothing is to grow up in front of it
        for (const far of [1.6, 3.2, 5, 7]) site.take(x + Math.sin(turn) * far, z + Math.cos(turn) * far, 0.7 + far * 0.12);
        for (const far of [0.4, 2, 3.4]) site.mow(x + Math.sin(turn) * far, z + Math.cos(turn) * far, 1.5);
        site.put({ x, z, turn, look: k % 2 });
      });
    },
  },
};
