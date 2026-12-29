import type { Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
import { stand } from '../lib/matrix.ts';
import { along } from '../map/railway.ts';
// Two units of track. The line is laid from these, end to end, bending a little at each join.
export const GAUGE = 1.435 / 3 + 0.024; // from the middle of one rail to the other: 1.435 m between them, for the test engine. It was 1 metre
export const PIECE = 2;
const SLEEPERS = 10; // one every 60 cm
export const RAIL_TOP = 0.0; // everything on the line is measured from here

export const track: Thing = {
  id: 'track', name: 'Track', group: 'Railway', variants: 4, size: { wide: 3.4, long: 6 },
  recipe(_look, seed, level) {
    const s = new Shaper(seed, level);
    const steel: Paint = { color: '#8a8078', kind: 'metal' };
    const [half, bed] = [PIECE / 2, -0.115];
    const gravel: Paint = { color: '#9a9288', kind: 'rock' };
    s.slab([[-0.74, -0.42], [0.74, -0.42], [0.46, bed], [-0.46, bed]], -half - 0.01, half + 0.01, gravel);
    for (const m of [-1, 1]) {
      const x = (m * GAUGE) / 2;
      s.box([x, -0.012, 0], [0.024, 0.024, PIECE + 0.012], { color: '#b9b4ac', kind: 'metal' }); // polished by the wheels
      s.box([x, -0.04, 0], [0.01, 0.05, PIECE + 0.012], steel);
      s.level(2, () => s.box([x, -0.068, 0], [0.046, 0.01, PIECE + 0.012], steel));
    }
    const roll = s.dice('sleepers');
    for (let k = 0; k < SLEEPERS; k++) {
      const z = -half + ((k + 0.5) / SLEEPERS) * PIECE;
      const turn = roll.between(-0.03, 0.03);
      const color = roll.pick(['#6d5747', '#745e4c', '#665245', '#7b6655']);
      const slip = roll.between(-0.012, 0.012);
      s.level(2, () => s.frame(stand(slip, -0.096, z, turn), () => {
        s.box([0, 0, 0], [0.82, 0.05, 0.082], { color, kind: 'boards' });
        s.level(3, () => {
          for (const m of [-1, 1]) {
            for (const n of [-1, 1]) {
              s.box([(m * GAUGE) / 2 + n * 0.03, 0.03, 0], [0.022, 0.012, 0.034], steel);
              s.level(4, () => s.tube([(m * GAUGE) / 2 + n * 0.032, 0.03, 0], [(m * GAUGE) / 2 + n * 0.032, 0.045, 0], 0.006, 0.006, steel, 6));
            }
          }
        });
      }));
    }
    stones(s, half, bed);
    return { track: s.done() };
  },
  joins: {
    railway(site) {
      const r = site.land.railway;
      const n = Math.round(r.length / PIECE);
      for (let i = 0; i < n; i++) {
        const p = along(r, ((i + 0.5) / n) * r.length);
        site.put({ x: p.x, z: p.z, at: stand(p.x, p.y, p.z, p.turn, 1, -p.climb), seed: (i % 4) + 1 });
      }
    },
  },
};

function stones(s: Shaper, half: number, bed: number): void {
  const roll = s.dice('stones');
  const colors = ['#a69d92', '#8d867e', '#b5aca0', '#7f7973', '#9b8f80'];
  const lay = (many: number, small: number, large: number): void => {
    for (let k = 0; k < many; k++) {
      const x = roll.between(-0.62, 0.62);
      const y = Math.abs(x) < 0.45 ? bed : bed - (Math.abs(x) - 0.45) * 1.05;
      const r = roll.between(small, large);
      s.ball([x, y + r * 0.2, roll.between(-half, half)], [r, r * 0.75, r * roll.between(0.7, 1.1)], { color: roll.pick(colors), kind: 'rock' }, 5, 3, 0.5);
    }
  };
  s.level(3, () => lay(130, 0.012, 0.022));
  s.level(4, () => lay(320, 0.008, 0.016));
}
