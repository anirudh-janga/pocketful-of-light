import { stand } from '../src/lib/matrix.ts';
import { CROPS, grownBy } from '../src/things/garden-beds.ts';
import { PLANS, plantedIn } from '../src/things/garden-plan.ts';
import { between, must } from './say.ts';
// The gardens: planted as a gardener would, no two alike, and grown and gone with the year.
const lookOf = (name: string): number => CROPS.findIndex((c) => c.name === name);
const [BEANS, SUNFLOWERS] = [lookOf('Runner beans'), lookOf('Sunflowers')];
const told = PLANS.map((p) => p.join());
must('no plan is written down twice', new Set(told).size === PLANS.length);
must('and none grows one thing in two beds', PLANS.every((p) => new Set(p).size === 4));

const used = new Set<string>();
for (let k = 0; k < PLANS.length; k++) {
  const turn = k * 0.7;
  const beds = plantedIn(k, stand(10, 2, -5, turn), turn);
  used.add(beds.map((b) => b.look).join());
  const south = beds.map(({ at }) => at[14] + 5);
  const tall = beds.filter(({ look }) => look === BEANS || look === SUNFLOWERS);
  const low = beds.filter((b) => !tall.includes(b));
  must(`garden ${k} has something tall`, tall.length > 0);
  must(`in garden ${k} nothing tall stands south of what is low`, tall.every((t) => low.every((l) => south[beds.indexOf(t)] <= south[beds.indexOf(l)] + 0.8)));
  for (const { look, at } of beds) if (look === SUNFLOWERS) must(`the sunflowers of garden ${k} look east`, at[8] > 0.7, at[8].toFixed(2));
}
must('every plan is used before one comes again', used.size === PLANS.length, `${used.size} of ${PLANS.length}`);

for (const { name, grown } of CROPS) {
  must(`${name}: the bed is bare in winter`, grownBy({ season: 3, ice: 1 }, grown) === 0);
  must(`${name}: at its best in summer or autumn`, Math.max(grown[1], grown[2]) === 1);
  let most = 0;
  for (let season = 0; season < 4; season += 0.01) {
    const by = grownBy({ season: (season + 0.01) % 4, ice: 0 }, grown) - grownBy({ season, ice: 0 }, grown);
    most = Math.max(most, Math.abs(by));
  }
  between(`${name}: the most it grows in a hundredth of a season`, most, 0.001, 0.03);
}
