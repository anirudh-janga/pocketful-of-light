import { M, BOX } from '../solid.js';
import { washing, beehive, well, woodpile, footbridge } from '../lib/yard.js';
import { jetty, lilyPad, whiteLily, pinkLily } from '../lib/shore.js';
import { pickets } from '../chalet.js';
import { dice } from '../util.js';
import { own } from './buildings.js';
import { still } from './make.js';
// The small things round a house, and the things at the water's edge.
export const yard = [
  { id: 'fence', name: 'Garden fence', make: still((S) => pickets(S, [[-3, 0], [3, 0]], () => 0)) },
  { id: 'washing', name: 'Washing line', make: still((S) => washing(S, [-1.1, 0, 0], [1.1, 0, 0])) },
  { id: 'beehives', name: 'Beehives', make: still((S) => {
    for (const x of [-0.6, 0, 0.6]) beehive(S, [x, 0, 0], 0);
  }) },
  { id: 'well', name: 'Well', make: still((S) => well(S, [0, 0, 0])) },
  { id: 'woodpile', name: 'Woodpile', from: [1, 0.2], make: still((S) => woodpile(S, [0, 0, 0], 0)) },
  { id: 'footbridge', name: 'Footbridge', make: still((S) =>
    footbridge(S, { a: [-2.4, 0, 0], b: [2.4, 0, 0], rise: 0.4 })) },
];
export const shore = [
  { id: 'jetty', name: 'Jetty', hour: 19, make: still((S) =>
    jetty(S, { x: -3, z: 0, dx: 1, dz: 0, len: 6.2, y: 0.42 }, dice(43))) },
  { id: 'lilies', name: 'Water lilies', looks: ['Pink', 'White', 'Rose'], ground: false, make(look) {
    const { rr, rnd, pick } = dice(43);
    return still((S) => {
      const water = look === 1 ? '#3d5f78' : '#4f8fa8';
      S.put(BOX, water, M(0, -0.002, 0, 0, 2.2, 0.04, 2.2));
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4, r = 0.28 * Math.sqrt(k), x = Math.cos(a) * r, z = Math.sin(a) * r;
        lilyPad(S, x, 0.025, z, rr(0.12, 0.24), rnd() * 6, pick);
        if (k % 3) continue;
        if (look === 1) whiteLily(S, x, 0.07, z);
        else pinkLily(S, x, z, look ? '#ee9ab8' : '#f6b8cc');
      }
    })();
  } },
  ...own,
];
