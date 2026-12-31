import type { Thing } from '../core/thing.ts';
import { stand } from '../lib/matrix.ts';
import type { V3 } from '../lib/matrix.ts';
import { dice } from '../lib/dice.ts';
import { TAU, hills } from '../lib/numbers.ts';
import { called, hop, hopper, petted, sitting } from '../abilities/hop.ts';
import type { Hopping, Ways } from '../abilities/hop.ts';
import type { Site } from '../world/site.ts';
import { fur, make } from './creature.ts';
import { ACTS, hopperOf, hopperPose } from './hopper.ts';
import type { Build, Coat } from './hopper.ts';
// The rabbit, 38 to 50 cm long, and the holes it lives in. The coats are from the photographs in references/wildlife.
const COATS: readonly Coat[] = [
  { name: 'Fawn', back: '#cf9f6c', pale: '#f6e6cd', ear: '#eeb9a4' },
  { name: 'Grey', back: '#a59b91', pale: '#ece5da', ear: '#e3b3a6' },
  { name: 'Cream', back: '#efe0c2', pale: '#fbf5e8', ear: '#f0bfae' },
];
const BUILD: Build = { ears: 1, tall: 0 };
export const WAYS: Ways = { size: 1, long: 0.135, range: 2.6, shy: 2.6, hole: true };

const [WARRENS, HOLES] = [7, 3];
const MOUTH = 0.13; // units from the middle of the mound to where a rabbit goes in
interface Warren { seed: number; x: number; z: number; holes: { x: number; z: number; turn: number }[] }
/** Where rabbits live: three holes to a warren, where the meadow meets the wood. The first is a short walk from the station. */
function warrens({ land }: Site): Warren[] {
  const d = dice(1977).part(land.map.id).part('warrens');
  const out: Warren[] = [];
  const clear = (x: number, z: number, by: number): boolean =>
    land.inside(x, z) && [land.toWater, land.toRail, land.toLane, land.toHome].every((list) => land.gap(list, x, z) > by) && land.slope(x, z) < 0.3;
  const [sx, sz] = land.map.station;
  for (let k = 0; k < 6000 && out.length < WARRENS; k++) {
    const [x, z] = [d.between(-105, 105), d.between(-95, 95)];
    const edge = hills(x / 30 + 60, z / 30, 3); // where the wood begins, as for the fox
    if (out.length ? edge < 0.4 || edge > 0.55 : Math.hypot(x - sx, z - sz) > 26) continue;
    if (!clear(x, z, 3.2) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 26)) continue;
    const first = d.next() * TAU;
    const holes = Array.from({ length: HOLES }, (_, j) => {
      const a = first + ((j + d.between(-0.2, 0.2)) / HOLES) * TAU;
      const r = d.between(0.7, 1.1);
      return { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, turn: a + Math.PI + d.between(-0.5, 0.5) }; // they open to the lawn between them
    });
    out.push({ seed: out.length + 1, x, z, holes });
  }
  return out;
}

/** The way in: a low mound of earth they have dug out, with a dark round hole in it. */
export const burrow: Thing = {
  id: 'burrow', name: 'Rabbit hole', group: 'Animals', variants: 3, size: { wide: 0.9, high: 0.5 }, // with the grass on top of it
  recipe(_look, seed, level) {
    return {
      mound: make(seed, level, (s) => {
        const d = s.dice('mound');
        const earth = fur(d.pick(['#a98659', '#9d7b52', '#b08d60']));
        s.ball([0, 0.012, -0.01], [0.15, 0.078, 0.125], earth, 16, 8, 0.12);
        s.ball([0, 0.002, 0.115], [0.085, 0.018, 0.075], { color: '#b8976a', kind: 'fur' }, 16, 7); // what was dug out last
        s.ball([0, 0.033, 0.086], [0.052, 0.045, 0.034], { color: '#2b1f1a' }, 14, 9);
        s.level(2, () => {
          for (let k = 0; k < 22; k++) { // grass over the top of it
            const a = d.between(1.35, 4.95);
            const [x, z, r] = [Math.sin(a), Math.cos(a), d.between(0.55, 1)];
            const foot: V3 = [x * 0.14 * r, 0.012 + 0.07 * Math.sqrt(Math.max(0, 1 - r * r)), z * 0.115 * r - 0.01];
            s.tube(foot, [foot[0] * 1.2, foot[1] + d.between(0.035, 0.07), foot[2] * 1.2], 0.0065, 0, fur(d.pick(['#86a645', '#7a9a3e', '#98b552'])), 4, false);
          }
        });
        s.level(3, () => {
          for (let k = 0; k < 9; k++) {
            const [x, z] = [d.between(-0.07, 0.07), d.between(0.12, 0.18)];
            const on = Math.sqrt(Math.max(0, 1 - (x / 0.085) ** 2 - ((z - 0.115) / 0.075) ** 2)); // they lie on the spoil, or beside it
            s.ball([x, 0.002 + 0.018 * on, z], [0.007, 0.005, 0.006], fur('#8f7048'), 6, 4, 0.3);
          }
        });
      }),
    };
  },
  joins: {
    animals(site) {
      for (const { x, z, holes } of warrens(site)) {
        site.graze(x, z, 3.4);
        for (const hole of holes) {
          const { x: hx, z: hz, turn } = hole;
          const [dx, dz] = [Math.sin(turn) * 0.13, Math.cos(turn) * 0.13];
          const [front, back] = [site.land.at(hx + dx, hz + dz), site.land.at(hx - dx, hz - dz)];
          site.take(hx, hz, 0.17);
          site.put({ x: hx, z: hz, at: stand(hx, (front + back) / 2, hz, turn, 1, -Math.atan2(front - back, 0.26)) }); // as the land lies
        }
      }
    },
  },
};

export const rabbit: Thing<Hopping> = {
  id: 'rabbit', name: 'Rabbit', group: 'Animals', variants: 1, looks: COATS.map((c) => c.name), size: { long: 0.42, high: 0.5 },
  acts: [['', 'Out on the grass'], ...ACTS],
  recipe: (look, seed, level) => hopperOf(COATS[look], BUILD, seed, level),
  start: hopper,
  step: (s, senses, dt) => hop(s, senses, dt, WAYS),
  where: (s, senses) => sitting(s, senses, WAYS),
  pose: (s, senses) => hopperPose(s, senses, WAYS, BUILD),
  joins: {
    animals(site) {
      for (const { holes, seed } of warrens(site)) holes.forEach(({ x, z, turn }, k) =>
        site.put({ x: x + Math.sin(turn) * MOUTH, z: z + Math.cos(turn) * MOUTH, look: (seed + k) % COATS.length, index: k, seed: seed * 5 + k }));
    },
  },
  use: {
    text: (s) => (s.inside > 0.4 ? null : 'Pet the rabbit'), act: petted, call: called, near: 1.4, middle: [0, 0.06, 0], round: 0.1, over: 0.13,
  },
};
