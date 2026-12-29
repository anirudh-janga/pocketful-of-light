import type { Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
import { stand } from '../lib/matrix.ts';
import { along } from '../map/railway.ts';
import { door, flowerBox, roof, window } from './joinery.ts';
// The station: a small house of yellow plaster, and a stone platform on the town side.
export const PLATFORM = -0.0; // level with the rails' top, as on small mountain lines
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
          window(s, [0, 1.75, long / 2 + 0.02], 0.26, 0.28, { frame });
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
    s.level(2, () => { // the clock over the door
      s.tube([0, 1.28, wide / 2], [0, 1.28, wide / 2 + 0.05], 0.12, 0.12, { color: '#f7f2e4' }, 18);
      s.box([0, 1.31, wide / 2 + 0.056], [0.01, 0.07, 0.006], { color: '#2f2b2c' });
      s.box([0.025, 1.28, wide / 2 + 0.056], [0.06, 0.01, 0.006], { color: '#2f2b2c' });
    });
    for (const x of [-0.62, 0.62]) bench(s, x, wide / 2 + 0.2, wood);
    return { station: s.done() };
  },
  joins: {
    town(site) {
      const r = site.land.railway;
      const p = along(r, (r.station / r.x.length) * r.length - 6);
      const [x, z] = [p.x + Math.cos(p.turn) * 3.05, p.z - Math.sin(p.turn) * 3.05];
      const y = site.land.level(x, z, 2.1, p.y - 0.15);
      site.take(x, z, 2.8);
      site.put({ x, z, y, turn: p.turn - Math.PI / 2, seed: 1 });
    },
  },
};

function canopy(s: Shaper, front: number, wood: Paint): void {
  s.level(2, () => {
    s.frame(stand(0, 1.24, front + 0.32, 0, 1, 0.2), () => s.box([0, 0, 0], [3.2, 0.035, 0.75], { color: '#a65f45', kind: 'shingle' }));
    for (const x of [-1.45, -0.5, 0.5, 1.45]) {
      s.box([x, 0.62, front + 0.62], [0.06, 1.05, 0.06], wood);
      s.level(3, () => s.frame(stand(x, 1.02, front + 0.48, 0, 1, 0.8), () => s.box([0, 0, 0], [0.04, 0.3, 0.04], wood)));
    }
  });
}
function bench(s: Shaper, x: number, z: number, wood: Paint): void {
  s.level(2, () => {
    s.box([x, 0.33, z], [0.5, 0.02, 0.14], wood);
    for (const y of [0.42, 0.49]) s.box([x, y, z - 0.07], [0.5, 0.04, 0.014], wood);
    for (const m of [-0.2, 0.2]) s.box([x + m, 0.25, z], [0.025, 0.16, 0.12], { color: '#3b4440', kind: 'metal' });
  });
}

export const platform: Thing = {
  id: 'platform', name: 'Platform', group: 'Railway', variants: 3, size: { long: 6, wide: 5 },
  recipe(_look, seed, level) {
    const s = new Shaper(seed, level);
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
    if (seed === 2) {
      s.level(2, () => s.box([0.66, 0.09, 0], [0.2, 0.18, 0.7], { color: '#8d6a48', kind: 'boards' }));
      flowerBox(s, [0.66, 0.16, 0], 0.18, ['#d8433f', '#f2b632', '#f5f0e2']);
      flowerBox(s, [0.66, 0.16, 0.22], 0.18, ['#ef7d92', '#f2b632']);
      flowerBox(s, [0.66, 0.16, -0.22], 0.18, ['#ef7d92', '#8a6fc0']);
    }
    return { platform: s.done() };
  },
  joins: {
    railway(site) {
      const r = site.land.railway;
      const from = (r.station / r.x.length) * r.length;
      const spots = Array.from({ length: 9 }, (_, k) => along(r, from + 2 - BACK + k * 1.95));
      spots.forEach((p, k) => {
        const [x, z] = [p.x + Math.cos(p.turn) * 1.42, p.z - Math.sin(p.turn) * 1.42];
        site.take(x, z, 1.3);
        site.put({ x, z, at: stand(x, p.y - 0.06, z, p.turn), seed: (k % 3) + 1 });
        const [dx, dz] = [Math.sin(p.turn), Math.cos(p.turn)];
        site.deck({ a: [x - dx, p.y - 0.06, z - dz], b: [x + dx, p.y - 0.06, z + dz], half: 0.85 }, true);
      });
    },
  },
};
