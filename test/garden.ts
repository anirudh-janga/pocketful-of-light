import { Gate } from '../src/core/registry.ts';
import { apply, stand } from '../src/lib/matrix.ts';
import { firnmere } from '../src/map/firnmere.ts';
import { Land } from '../src/map/land.ts';
import { Paths } from '../src/player/walk.ts';
import { CROPS, grownBy } from '../src/things/garden-beds.ts';
import { PLANS, plantedIn } from '../src/things/garden-plan.ts';
import { GATE, HALF } from '../src/things/garden.ts';
import { things } from '../src/things/index.ts';
import { ADMITTED } from '../src/world/admitted.ts';
import { fresh } from '../src/world/state.ts';
import { World } from '../src/world/world.ts';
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

// ---- and in the valley: one at each home, on level ground, with a gate you can go in by and a fence you cannot walk through
const world = new World(new Land(firnmere), things(), new Gate(ADMITTED), fresh(0, 0, 0)).build();
const { land } = world;
const all = (id: string): typeof world.beings => world.beings.filter((b) => b.thing.id === id);
const [homes, gardens, beds] = [all('farmhouse'), all('garden'), all('garden-bed')];
const paths = new Paths(world.site).learn(world);
must('every home has a garden', gardens.length === homes.length && gardens.length > 15, `${gardens.length} of ${homes.length}`);
must('and each garden four beds', beds.length === gardens.length * 4, `${beds.length}`);
const bare = new World(new Land(firnmere), things(), new Gate({ ...ADMITTED, garden: 'drawing', 'garden-bed': 'drawing' }), fresh(0, 0, 0)).build();
for (const { at } of homes) {
  const off = [-2, 0, 2].flatMap((x) => [-1.6, 1.6].map((z) => apply(at, [x, 0, z]))).map(([x, , z]) => Math.abs(land.at(x, z) - bare.land.at(x, z)));
  must(`the ground under the house at ${at[12].toFixed(0)}, ${at[14].toFixed(0)} did not move`, Math.max(...off) < 0.05, off.map((o) => o.toFixed(2)).join());
}
const laid = gardens.map(({ at, placement }) => {
  const [x, y, z] = [at[12], at[13], at[14]];
  const name = `the garden at ${x.toFixed(0)}, ${z.toFixed(0)}`;
  must(`${name} is by a home`, homes.some((h) => Math.hypot(h.at[12] - x, h.at[14] - z) < 7));
  for (const a of [-HALF, 0, HALF]) {
    for (const b of [-HALF, 0, HALF]) {
      const [u, , v] = apply(at, [a, 0, b]);
      between(`${name} lies on the ground`, y - land.at(u, v), -0.05, 0.07);
      must(`${name} is clear of water, rails and lanes`, land.gap(land.toWater, u, v) > 1 && land.gap(land.toRail, u, v) > 2 && land.gap(land.toLane, u, v) > 0.7);
    }
  }
  /** Walks from one spot in the garden towards another, and says how far off it ends. */
  const walk = (from: readonly [number, number], to: readonly [number, number]): number => {
    const [[ax, , az], [bx, , bz]] = [apply(at, [from[0], 0, from[1]]), apply(at, [to[0], 0, to[1]])];
    let me = { x: ax, y: land.at(ax, az), z: az };
    for (let k = 0; k < 100; k++) {
      const [dx, dz] = [bx - me.x, bz - me.z];
      const far = Math.hypot(dx, dz);
      if (far < 0.03) break;
      me = paths.walk(me, (dx / far) * 0.03, (dz / far) * 0.03);
    }
    return Math.hypot(bx - me.x, bz - me.z);
  };
  for (const aside of [0, GATE * 0.4, -GATE * 0.4]) must(`you walk in at the gate of ${name}`, walk([aside, HALF + 0.6], [aside, HALF - 0.4]) < 0.05);
  must(`and out again of ${name}`, walk([0, HALF - 0.4], [0, HALF + 0.6]) < 0.05);
  for (const [a, b] of [[1, 0], [-1, 0], [0, -1]] as const) {
    must(`the fence round ${name} stops you`, walk([a * (HALF + 0.5), b * (HALF + 0.5)], [a * 0.6, b * 0.6]) > 0.4);
  }
  const mine = beds.filter((b) => Math.hypot(b.at[12] - x, b.at[14] - z) < HALF);
  return [placement.look, ...mine.map((b) => b.placement.look)].join();
});
must('no two gardens are laid out alike', new Set(laid).size === laid.length, laid.join(' | '));
