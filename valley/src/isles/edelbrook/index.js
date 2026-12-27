import { land } from './land.js';
import { settle } from './layout.js';
import { designs, buildWheel, millWheel } from './homes.js';
import { viaduct, STONE } from '../../lib/railway.js';
import { dice } from '../../util.js';
// Edelbrook, the first place on the island: lakes, tea gardens and chalets.
const size = {chalet: 2, cottage: 1.9, timber: 1.9, mill: 1.9, farm: 2.4, barn: 2.6, chapel: 2.3, hut: 1.4, station: 1.9, teahouse: 2.5}, names = { chalet: 'Flower-balcony chalet', cottage: 'Thatched cottage', timber: 'Timbered house', mill: 'Water mill', farm: 'Stone farmhouse', barn: 'Hay barn', chapel: 'Chapel', hut: 'Shepherd hut', station: 'Village station', teahouse: 'Tea house' };
export const edelbrook = {
  id: 'edelbrook', ...land, view: [5, 22], station: [16, 74],
  buildings: Object.fromEntries(Object.keys(size).map((k) => [k, { r: size[k], name: names[k], draw: designs[k] }])), settle,
  gardens: ['chalet', 'cottage', 'timber', 'farm'], lived: ['chalet', 'cottage', 'timber'], beds: [[1, 'tulip'], [-1, 'lavender']], pets: ['chalet', 'cottage', 'timber', 'farm'],
  tea: { x: 49, z: 45, from: 0.36, to: 1.4, inner: 23, outer: 45 },
  plant({ plant, rr }) {
    const ORCHARDS = [[-58, 47, 4, 3, 'apple'], [-91, 45, 3, 3, 'cherry'], [48, 52, 3, 3, 'cherry']];
    for (const [x, z, a, b, k] of ORCHARDS) for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) plant(k, x + (i - (a - 1) / 2) * 3.1 + rr(-0.25, 0.25), z + (j - (b - 1) / 2) * 3.1 + rr(-0.25, 0.25));
    for (let k = 0; k < 13; k++) for (const s of [-1, 1]) plant('poplar', -46 - k * 1.9 + s * 0.6, 31.5 + k * 1.05 + s * 2.2);
    for (let k = 0; k < 9; k++) plant('cherry', 30 + k * 3.4, 57 + Math.sin(k) * 0.6 - k * 0.7);
  },
  herds(settle, { shade, hAt, home }) {
    settle('cow', 4, 2.3, { steep: 0.35 });
    settle('sheep', 7, 1.9);
    settle('deer', 6, 1.7, { extra: (x, z) => shade(x, z, 4) });
    settle('goat', 4, 1.6, { steep: 0.7, extra: (x, z) => hAt(x, z) > 9 });
    settle('marmot', 3, 1.2, { steep: 0.75, hi: 22, extra: (x, z) => hAt(x, z) > 13 });
    settle('rabbit', 9, 1.9);
    settle('bird', 9, 1.1);
    settle('fox', 5, 1, { extra: (x, z) => shade(x, z, 3) });
    settle('hedgehog', 5, 0.6, { garden: 2.6, extra: (x, z) => home(x, z) < 6 });
  },
  waterfowl: [-46, 54, -10, 60],
  boats: { mid: [7, 24], jetty: [-36, 22], fleet: ({ ring, oval }) => [
    { name: 'Lake steamer', kind: 'steamer', way: ring(), v: 0.95, r: 3.9 }, { name: 'White sail', kind: 'sail', way: oval(-4, 20, 6.5, 4), v: 0.62, r: 1.4, look: ['#fbf5e8', '#fffaf0', '#4f7391'] }, { name: 'Red sail', kind: 'sail', way: oval(16, 21, 6, 5, -1), v: 0.7, r: 1.4, look: ['#8c4a2f', '#c94f3a', '#fbf5e8'] }, { name: 'Golden sail', kind: 'sail', way: oval(3, 34, 7.5, 2.4), v: 0.55, r: 1.4, look: ['#3f6f86', '#eebb4d', '#fbf5e8'] },
  ] },
  strings: { homes: { chalet: 1.75, cottage: 1.45, timber: 1.45, farm: 1.45, teahouse: 1.45 }, paper: ['teahouse'], lanes: [[1, 0.95], [2, 0.9]] },
  waters: [{ at: [5, 22], size: [134, 84], y: 0 }, { at: [land.tarn.x, land.tarn.z], size: [34, 28], y: land.tarn.y }], mirror: [[2, 26, 52, 34, 0]],
  eagles: [[-70, 44, 0, 15], [20, 42, -52, 17], [96, 40, 14, 14]],
  sights: { viaduct: 'The viaduct', falls: 'The waterfall', lake: 'The lake', tea: 'The tea gardens', quiet: 'The quiet lakes' },
  views: ({ P, V, arches, MID, BUSHES, QUIET }) => ({
    viaduct: { far: 90, need: 3, pts: arches }, falls: { far: 90, need: 1, pts: [P(78.5, -70, 1), P(78.5, -68, 1)] },
    lake: { far: 90, need: 1, pts: [[0, 0], [-14, -4], [12, 4], [0, 12], [0, -12], [24, -2], [-24, -4]].map(([a, b]) => V(MID.x + a, 0.05, MID.z + b)) },
    tea: { far: 60, need: 2, pts: BUSHES.filter((_, k) => k % 90 === 0).map((b) => P(b[0], b[1], 0.4)) },
    quiet: { far: 60, need: 2, pts: QUIET.flatMap((l) => [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].map(([a, b]) => V(l.x + a * l.rx, l.y + 0.05, l.z + b * l.rz))) },
  }),
  landmarks: ['teahouse', 'chapel'],
  pieces: {
    viaduct: { name: 'Viaduct', landmark: true, draw: (S) => viaduct(S, 6, 9, STONE, dice(5)) },
    watermill: { name: 'Water mill with its wheel turning', landmark: true, draw: designs.mill, moving(g) {
      const wheel = millWheel();
      wheel.position.set(1.62, 0.46, 0); // as it stands on the stream
      wheel.rotation.set(0, Math.PI / 2, 0, 'YXZ');
      g.add(wheel);
      return (t) => { wheel.rotation.z = -t * 0.55; };
    } },
  },
  extras: (scene, api) => ({ update: buildWheel(scene, api) }),
};
