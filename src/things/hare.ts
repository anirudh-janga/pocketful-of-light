import type { Thing } from '../core/thing.ts';
import { hills } from '../lib/numbers.ts';
import { called, hop, hopper, petted, sitting } from '../abilities/hop.ts';
import type { Hopping, Ways } from '../abilities/hop.ts';
import { about } from '../abilities/year.ts';
import { ACTS, hopperOf, hopperPose } from './hopper.ts';
import type { Build, Coat } from './hopper.ts';
// The mountain hare, in its winter coat: white all over but for the tips of its ears. It is
// the one that comes out when the cattle have gone in. 45 to 65 cm long, so larger than a rabbit,
// with longer ears and longer legs. It has no hole: it lives out in the snow all day.
const COAT: Coat = { name: 'Winter', back: '#f6f2ea', pale: '#fffdf8', ear: '#edc3b6', tip: '#3a2f2d' };
const BUILD: Build = { ears: 1.22, tall: 0.014 };
export const WAYS: Ways = { size: 1.28, long: 0.26, range: 5, shy: 2.9, hole: false };

export const hare: Thing<Hopping> = {
  id: 'hare', name: 'Mountain hare', group: 'Animals', variants: 1, size: { long: 0.55, high: 0.5 },
  acts: [['', 'Out in the snow'], ...ACTS],
  about: (_look, year) => about(year, 3, 3), // the rest of the year it is brown, high up and hard to see
  recipe: (_look, seed, level) => hopperOf(COAT, BUILD, seed, level),
  start: hopper,
  step: (s, senses, dt) => hop(s, senses, dt, WAYS),
  where: (s, senses) => sitting(s, senses, WAYS),
  pose: (s, senses) => hopperPose(s, senses, WAYS, BUILD),
  joins: {
    animals(site) {
      const d = site.dice('forms');
      const { land } = site;
      for (let k = 0, got = 0; k < 1500 && got < 14; k++) {
        const [x, z] = [d.between(-105, 105), d.between(-95, 95)];
        const edge = hills(x / 30 + 60, z / 30, 3); // where the wood begins, as for the fox
        if (edge < 0.4 || edge > 0.56 || !site.open(x, z, 2) || land.slope(x, z) > 0.4 || !site.free(x, z, 0.6)) continue;
        site.take(x, z, 4);
        for (let j = 0; j < (got % 3 ? 1 : 2); j++) {
          site.put({ x: x + j * 0.9, z: z + j * 0.5, index: got, seed: k * 2 + j + 1 });
          got++;
        }
      }
    },
  },
  use: { text: () => 'Pet the hare', act: petted, call: called, near: 1.5, middle: [0, 0.08, 0], round: 0.13, over: 0.17 },
};
