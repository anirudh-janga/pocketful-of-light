import type { Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint, Shape } from '../core/shape.ts';
import { stand } from '../lib/matrix.ts';
import { along } from '../map/railway.ts';
import { door, roof, window } from './joinery.ts';
import { planter } from './window-box.ts';
// The station: a small house of yellow plaster, and a stone platform on the town side.
const BACK = 13; // how much platform lies behind where the engine stops

export const station: Thing = {
  id: 'station', name: 'Station house', group: 'Railway', solid: 2, size: { wide: 13, long: 9, high: 8.5 },
  recipe(_look, seed, level) {
    const s = new Shaper(seed, level);
    const wood: Paint = { color: '#7d4f36', kind: 'boards' };
    const wall: Paint = { color: '#ecd08c', kind: 'plaster' };
    const stone: Paint = { color: '#aca396', kind: 'stone' };
    const frame: Paint = { color: '#f6f0e1' };
    const shutters: Paint = { color: '#3f6b5d', kind: 'boards' };
    const [wide, long, eaves, ridge] = [2.3, 3.5, 1.5, 2.4];
    // its long side faces the line, so the house is drawn turned
    s.frame(stand(0, 0, 0, Math.PI / 2), () => {
      s.box([0, 0, 0], [wide + 0.1, 0.44, long + 0.1], stone);
      s.box([0, (0.22 + eaves) / 2, 0], [wide, eaves - 0.22, long], wall);
      s.slab([[-wide / 2, eaves], [wide / 2, eaves], [0, ridge - 0.01]], -long / 2, long / 2, { color: '#8a5f43', kind: 'boards' });
      roof(s, { wide, long, eaves, ridge, side: 0.38, gable: 0.34, tiles: { color: '#a65f45', kind: 'shingle' }, wood });
      for (const m of [1, -1]) {
        s.frame(stand(0, 0, 0, m > 0 ? 0 : Math.PI), () => {
          for (const x of [-0.55, 0.55]) window(s, [x, 0.85, long / 2 + 0.01], 0.3, 0.42, { frame, shutters });
          window(s, [0, 1.75, long / 2 + 0.01], 0.26, 0.28, { frame });
        });
      }
    });
    for (const m of [1, -1]) {
      s.frame(stand(0, 0, 0, m > 0 ? 0 : Math.PI), () => {
        door(s, [0, 0.2, wide / 2 + 0.01], 0.42, 0.8, shutters, frame);
        for (const x of [-1.15, 1.15]) window(s, [x, 0.85, wide / 2 + 0.01], 0.34, 0.46, { frame, shutters, flowers: ['#d8433f', '#f5f0e2', '#ef7d92'] });
      });
    }
    canopy(s, wide / 2, wood);
    for (const x of [-0.62, 0.62]) bench(s, x, wide / 2 + 0.2, wood);
    return { station: s.done() };
  },
  joins: {
    town(site) {
      const r = site.land.railway;
      const p = along(r, r.stops[0].at - 6);
      const [x, z] = [p.x + Math.cos(p.turn) * 3.05, p.z - Math.sin(p.turn) * 3.05];
      const y = site.land.level(x, z, 2.1, p.y - 0.15);
      site.take(x, z, 2.8);
      site.mow(x, z, 7);
      site.put({ x, z, y, turn: p.turn - Math.PI / 2, seed: 1 });
    },
  },
};

function canopy(s: Shaper, front: number, wood: Paint): void {
  s.level(2, () => {
    s.frame(stand(0, 1.24, front + 0.32, 0, 1, 0.2), () => s.box([0, 0, 0], [3.2, 0.035, 0.75], { color: '#a65f45', kind: 'shingle' }));
    for (const x of [-1.45, -0.5, 0.5, 1.45]) {
      s.box([x, 0.575, front + 0.62], [0.06, 1.21, 0.06], wood); // from under the platform up into the roof
      s.level(3, () => s.frame(stand(x, 1.02, front + 0.48, 0, 1, 0.8), () => s.box([0, 0, 0], [0.04, 0.3, 0.04], wood)));
    }
  });
}
function bench(s: Shaper, x: number, z: number, wood: Paint): void {
  s.level(2, () => {
    const iron: Paint = { color: '#3b4440', kind: 'metal' };
    s.box([x, 0.25, z], [0.5, 0.02, 0.14], wood);
    for (const y of [0.34, 0.41]) s.box([x, y, z - 0.07], [0.5, 0.04, 0.014], wood);
    for (const m of [-0.2, 0.2]) { // legs that stand on the platform, and carry on up to hold the back
      s.box([x + m, 0.11, z + 0.01], [0.025, 0.26, 0.1], iron);
      s.box([x + m, 0.2, z - 0.056], [0.025, 0.44, 0.018], iron);
    }
  });
}

export const platform: Thing = {
  id: 'platform', name: 'Platform', group: 'Railway', looks: ['Stone', 'Timber'], variants: 3, size: { long: 6, wide: 5 },
  recipe(look, seed, level) {
    const s = new Shaper(seed, level);
    if (look) return { platform: timber(s, seed) };
    const stone: Paint = { color: '#b8ae9f', kind: 'stone' };
    s.box([0, -0.3, 0], [1.7, 0.6, 2.02], stone);
    s.level(2, () => s.box([-0.8, -0.02, 0], [0.16, 0.07, 2.02], { color: '#d3cabb', kind: 'rock' }));
    s.level(3, () => { // paving, a little uneven
      const roll = s.dice('paving');
      for (let j = 0; j < 7; j++) {
        for (let i = 0; i < 4; i++) {
          s.box([-0.52 + i * 0.4, 0.001 + roll.between(0, 0.004), -0.87 + j * 0.29], [0.385, 0.012, 0.275],
            { color: roll.pick(['#bfb5a6', '#b3a999', '#c8beae', '#aaa192']), kind: 'rock' });
        }
      }
    });
    if (seed === 2) planter(s, [0.66, 0.007, 0], 0.7, ['#d8433f', '#ef7d92', '#f2b632', '#8a6fc0', '#f5f0e2']);
    return { platform: s.done() };
  },
  joins: {
    railway(site) {
      const r = site.land.railway;
      const spots = r.stops.flatMap(({ at }, stop) => Array.from({ length: 9 }, (_, k) => ({ ...along(r, at + 2 - BACK + k * 1.95), k, stop })));
      spots.forEach(({ k, stop, ...p }) => {
        const [x, z] = [p.x + Math.cos(p.turn) * 1.42, p.z - Math.sin(p.turn) * 1.42];
        site.take(x, z, 1.3);
        site.put({ x, z, at: stand(x, p.y - 0.06, z, p.turn), look: Math.min(stop, 1), seed: (k % 3) + 1 });
        const [dx, dz] = [Math.sin(p.turn), Math.cos(p.turn)];
        site.deck({ a: [x - dx, p.y - 0.06, z - dz], b: [x + dx, p.y - 0.06, z + dz], half: 0.85 }, true);
      });
    },
  },
};

/** The platform of a halt: planks across two beams, on short piles. */
function timber(s: Shaper, seed: number): Shape {
  const [plank, beam]: Paint[] = [{ color: '#a98a68', kind: 'boards' }, { color: '#6f543d', kind: 'boards' }];
  s.box([0, -0.03, 0], [1.68, 0.05, 2.02], plank);
  for (const x of [-0.72, 0.72]) s.box([x, -0.12, 0], [0.12, 0.14, 2.02], beam);
  s.level(2, () => {
    for (const x of [-0.72, 0.72]) for (const z of [-0.7, 0.3]) s.tube([x, -0.9, z], [x, -0.06, z], 0.07, 0.065, beam, 9);
    s.box([-0.8, 0, 0], [0.09, 0.022, 2.02], { color: '#e9dfc8' }); // a pale edge, so that you see where it ends
  });
  s.level(3, () => { // no two planks are quite the same
    const roll = s.dice('planks');
    for (let k = 0; k < 14; k++) {
      s.box([0.02 + roll.between(-0.01, 0.01), 0, -0.94 + k * 0.1446], [1.62, 0.014 + roll.between(0, 0.003), 0.142],
        { ...plank, color: roll.pick(['#a98a68', '#b3956f', '#9e7f5f', '#ad8f70']) });
    }
  });
  if (seed === 2) planter(s, [0.62, 0.007, 0], 0.7, ['#f2b632', '#f5f0e2', '#8a6fc0', '#ef7d92']);
  return s.done();
}
