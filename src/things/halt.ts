import type { Thing } from '../core/thing.ts';
import { Shaper } from '../core/shape.ts';
import type { Paint } from '../core/shape.ts';
import { stand } from '../lib/matrix.ts';
import { along } from '../map/railway.ts';
import { roof, window } from './joinery.ts';
import { flowerBox } from './window-box.ts';
// The shelter at a small stop: three walls, a roof and a bench, open to the line. Each has a carved
// sign in its gable in place of a name: a fish at the lake shore, a peak with its snow below the glacier.
const [WIDE, DEEP, EAVES, RIDGE] = [1.2, 0.62, 0.92, 1.2];
const TALL = EAVES + 0.02; // the walls, from a little under the floor to a little under the roof
interface Look { name: string; wall: Paint; trim: Paint; tiles: Paint; sign(s: Shaper): void }

const fish = (s: Shaper): void => {
  const body = Array.from({ length: 16 }, (_, k): [number, number] => {
    const a = (k / 16) * Math.PI * 2;
    return [0.022 + Math.cos(a) * 0.075, Math.sin(a) * 0.036];
  });
  s.slab(body, 0, 0.016, { color: '#f6efdc' });
  s.slab([[-0.1, -0.04], [-0.044, 0], [-0.1, 0.04]], 0, 0.016, { color: '#f6efdc' });
  s.level(3, () => s.ball([0.066, 0.01, 0.017], [0.007, 0.007, 0.004], { color: '#2f3b45' }, 7, 5));
};
const peak = (s: Shaper): void => {
  s.slab([[-0.11, -0.045], [0.11, -0.045], [0.052, 0.022], [0.03, 0.002], [-0.02, 0.07]], 0, 0.014, { color: '#6f8798' });
  s.slab([[-0.052, 0.027], [-0.03, 0.036], [-0.014, 0.02], [0.004, 0.038], [-0.02, 0.07]], 0.004, 0.019, { color: '#fbfaf4' });
};
const LOOKS: readonly Look[] = [
  {
    name: 'On the east shore', wall: { color: '#c79a62', kind: 'boards' }, trim: { color: '#3f7f8c', kind: 'boards' },
    tiles: { color: '#9a6f4e', kind: 'shingle' }, sign: fish,
  },
  {
    name: 'Below the glacier', wall: { color: '#7c5238', kind: 'boards' }, trim: { color: '#b0463a', kind: 'boards' },
    tiles: { color: '#75757c', kind: 'shingle' }, sign: peak,
  },
];
const STONE: Paint = { color: '#aca396', kind: 'stone' };

export const halt: Thing = {
  id: 'halt', name: 'Shelter at a halt', group: 'Railway', solid: 0.5, size: { wide: 2.8, long: 4.5, high: 3.8 },
  looks: LOOKS.map((l) => l.name),
  recipe(look, seed, level) {
    const s = new Shaper(seed, level);
    const { wall, trim, tiles, sign } = LOOKS[look];
    const [x, z] = [WIDE / 2, DEEP / 2];
    s.box([0, -0.12, 0], [WIDE + 0.1, 0.32, DEEP + 0.1], STONE);
    s.box([0, TALL / 2 - 0.02, -z + 0.02], [WIDE, TALL, 0.04], wall);
    for (const m of [-1, 1]) s.box([m * (x - 0.02), TALL / 2 - 0.02, 0], [0.04, TALL, DEEP], wall);
    s.frame(stand(0, 0, 0, Math.PI / 2), () => { // the ends go up to the ridge, which runs along the line
      for (const m of [-1, 1]) {
        s.slab([[-z, EAVES - 0.01], [z, EAVES - 0.01], [0, RIDGE - 0.012]], m * (x - 0.02) - 0.02, m * (x - 0.02) + 0.02, wall);
      }
      roof(s, { wide: DEEP, long: WIDE, eaves: EAVES, ridge: RIDGE, side: 0.12, gable: 0.13, tiles, wood: trim });
    });
    front(s, trim);
    seat(s, wall);
    s.frame(stand(0, 0.765, z + 0.018), () => { // the sign, on a board that hangs from the beam
      s.box([0, 0.022, -0.012], [0.34, 0.175, 0.024], trim);
      s.level(2, () => sign(s));
    });
    s.level(2, () => s.frame(stand(0, 0, 0, Math.PI / 2), () => { // a small window in each end, to see the train come
      for (const m of [0, Math.PI]) s.frame(stand(0, 0, 0, m), () => window(s, [0, 0.52, x + 0.002], 0.22, 0.24, { frame: { color: '#f6f0e1' } }));
    }));
    return { halt: s.done() };
  },
  joins: {
    railway(site) {
      const { land } = site;
      land.railway.stops.slice(1).forEach((stop, k) => {
        for (let back = -4; back <= 13; back += 1) { // a bank behind the platform, so that you can step up to it from the meadow
          const p = along(land.railway, stop.at - back);
          land.bank(p.x + Math.cos(p.turn) * 2.7, p.z - Math.sin(p.turn) * 2.7, 1, p.y - 0.14);
        }
        const p = along(land.railway, stop.at - 5.6);
        const [x, z] = [p.x + Math.cos(p.turn) * 2.72, p.z - Math.sin(p.turn) * 2.72];
        const y = land.level(x, z, 0.8, p.y - 0.08);
        site.take(x, z, 1.4);
        site.put({ x, z, y, turn: p.turn - Math.PI / 2, look: k % LOOKS.length, seed: 1 });
      });
    },
  },
};

/** A beam across the open side, on two posts with a brace to each, and flowers beside the way in. */
function front(s: Shaper, trim: Paint): void {
  const z = DEEP / 2 - 0.02;
  s.box([0, 0.885, z], [WIDE, 0.05, 0.05], trim);
  for (const m of [-1, 1]) {
    s.box([m * (WIDE / 2 - 0.02), TALL / 2 - 0.02, z], [0.05, TALL, 0.05], trim);
    s.level(3, () => s.frame(stand(m * (WIDE / 2 - 0.1), 0.79, z, 0, 1, 0, m * 0.8), () => s.box([0, 0, 0], [0.03, 0.2, 0.03], trim)));
    s.level(2, () => s.box([m * 0.44, 0.17, z], [0.28, 0.3, 0.03], trim));
    s.frame(stand(m * 0.44, 0.3, z + 0.052), () => flowerBox(s, [0, 0, 0], 0.26, ['#d8433f', '#f5f0e2', '#8a6fc0'], 0.037));
  }
}
function seat(s: Shaper, wood: Paint): void {
  s.level(2, () => {
    s.box([0, 0.19, -DEEP / 2 + 0.12], [WIDE - 0.06, 0.02, 0.17], wood);
    for (const m of [-0.36, 0, 0.36]) s.box([m, 0.11, -DEEP / 2 + 0.12], [0.03, 0.16, 0.13], wood);
  });
}
