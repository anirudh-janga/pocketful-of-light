import * as THREE from 'three';
import { BUILDING, Lifecycle } from '../src/core/lifecycle.ts';
import { Gate, Registry } from '../src/core/registry.ts';
import type { Thing } from '../src/core/thing.ts';
import { sunAt, TILT } from '../src/style/hours.ts';
import { firnmere } from '../src/map/firnmere.ts';
import { coverOf } from '../src/map/colours.ts';
import { Land } from '../src/map/land.ts';
import { MOST, grown, thick } from '../src/style/shaders/grass.ts';
import { HALF } from '../src/things/garden.ts';
import { NEAR_MARKS } from '../src/style/shaders/land.ts';
import { CLIPPED, TURF_ENDS, TURF_WIDE, turfThick } from '../src/style/shaders/turf.ts';
import { apply, bent } from '../src/lib/matrix.ts';
import { along } from '../src/map/railway.ts';
import { curveOf } from '../src/things/bridges.ts';
import { firstStep, highest, patience, recall, remember, stepAfter, usual } from '../src/draw/pace.ts';
import { onLake } from '../src/draw/crowd.ts';
import { Turns, shadeOld, waterOld } from '../src/draw/turns.ts';
import type { Hopping } from '../src/abilities/hop.ts';
import { swimmer, trail } from '../src/abilities/swim.ts';
import { Paths } from '../src/player/walk.ts';
import { perch } from '../src/sound/perch.ts';
import { yearOf } from '../src/sound/year.ts';
import { mixOf, nextBed } from '../src/sound/mix.ts';
import type { Bed } from '../src/sound/mix.ts';
import { things } from '../src/things/index.ts';
import { PASTURES } from '../src/things/cow.ts';
import { ADMITTED } from '../src/world/admitted.ts';
import { fresh, restore, save } from '../src/world/state.ts';
import { roundTrip, standing, trainAt } from '../src/world/timetable.ts';
import { World } from '../src/world/world.ts';
import { land } from './map.ts';
import { between, must } from './say.ts';
import { FLOWERS, NOON } from './standards.ts';
// The building of the world, the gate, and getting about in it on foot.
const { at: start } = firnmere.views[0];
const world = (gate = new Gate(ADMITTED), on = new Land(firnmere)): World => new World(on, things(), gate, fresh(start[0], start[1], 0)).build();

// ---- the moments come in order, and only to those who asked
const heard: string[] = [];
const plain = (id: string, joins: Thing['joins']): Thing => ({ id, name: id, group: 'x', size: {}, recipe: () => ({}), joins });
const hooks = Object.fromEntries(BUILDING.map((p) => [p, () => heard.push(p)]));
const small = new Registry().add(plain('all', { ...hooks, ready: () => heard.push('ready') }), plain('shut', { town: () => heard.push('never') }));
new World(land, small, new Gate({ all: 'world', shut: 'drawing' }), fresh(0, 0, 0)).build();
must('the world is built in order', heard.join() === [...BUILDING, 'ready'].join(), heard.join());
const life = new Lifecycle();
life.register('a', { hour: () => {} });
let twice = false;
try {
  life.register('a', { hour: () => {} });
} catch {
  twice = true;
}
must('nobody is told twice', twice);

// ---- the gate
const w = world(new Gate(ADMITTED), land);
const has = (id: string): boolean => w.beings.some((b) => b.thing.id === id);
for (const t of things().all()) {
  must(`${t.id} is on the list of who is let in`, t.id in ADMITTED);
  must(`${t.id} is in the world only if let in`, has(t.id) === (ADMITTED[t.id] === 'world'));
}
for (const id of Object.keys(ADMITTED)) must(`${id} exists`, things().all().some((t) => t.id === id));
const before = JSON.stringify(w.beings.map((b) => b.at));
w.admit('larch');
must('a thing can be let in while you watch', has('larch'));
w.remove('larch');
must('and taken out, leaving all else alone', !has('larch') && JSON.stringify(w.beings.map((b) => b.at)) === before);
must('the same map gives the same world', JSON.stringify(world().beings.map((b) => b.at)) === before);
const without = world(new Gate({ ...ADMITTED, cow: 'drawing' })).beings.filter((b) => b.thing.id === 'farmhouse');
must('leaving one thing out moves no house', JSON.stringify(without.map((b) => b.at))
  === JSON.stringify(w.beings.filter((b) => b.thing.id === 'farmhouse').map((b) => b.at)));

// ---- nothing grows through a floor that lies on the ground
{
  const { edge } = coverOf(w.land);
  const net = Math.sqrt(edge.length / 2);
  const spot = (v: number): number => Math.floor(((v - w.land.start) / w.land.map.wide) * net);
  const floors = w.beings.filter((b) => b.thing.id === 'platform');
  must('the station has a platform', floors.length > 5);
  for (const { at } of floors) {
    for (const aside of [-0.8, 0, 0.8]) {
      const [x, , z] = apply(at, [aside, 0, 0]);
      const off = (edge[(spot(z) * net + spot(x)) * 2 + 1] / 255) * 1.5;
      between(`units off the platform, as the grass sees it, at ${x.toFixed(1)}, ${z.toFixed(1)}`, off, 0, 0.034); // it stands from .035 on
    }
  }
  const flowers = w.beings.filter((b) => b.thing.group === 'Flowers');
  for (const id of new Set(flowers.map((b) => b.thing.id))) {
    const spots = flowers.filter((b) => b.thing.id === id).map((b) => [b.at[12], b.at[14]] as const);
    must(`there are plenty of ${id}`, spots.length > 100, `${spots.length}`);
    const near = ([x, z]: readonly [number, number]): number => spots.filter(([u, v]) => Math.hypot(x - u, z - v) < 3).length - 1;
    if (FLOWERS[id]) must(`${id} grow together, not one by one`, spots.filter((s) => near(s) > 1).length > spots.length * 0.8);
    const { toWater, toLane, toRail, toHome } = w.land;
    const nearest = Math.min(...[toWater, toLane, toRail, toHome].map((list) => Math.min(...spots.map(([x, z]) => w.land.gap(list, x, z)))));
    must(`${id} keep out of water, lanes, rails and homes`, nearest > 0.5, nearest.toFixed(2));
  }
  // what is lower than the grass stands on a stone, or where the grass is short: never on a mound of its own
  for (const id of Object.keys(FLOWERS)) {
    const { size: { high = 0 } } = things().get(id);
    if (high > 0.5) continue; // metres. The short blades of a meadow are about 0.25
    const low = flowers.filter((b) => b.thing.id === id);
    const hidden = low.filter(({ at }) => w.land.cropped(at[12], at[14]) > 0.6 || Math.abs(at[13] - w.land.at(at[12], at[14])) > 0.001);
    must(`${id} stand on the ground, in short grass`, low.length > 0 && !hidden.length, `${hidden.length} of ${low.length} do not`);
  }
  must('no flower stands on a built floor', flowers.every((b) => w.land.toFloor(b.at[12], b.at[14]) > 0.5));
  between('blades beside you at the edge of a lane, for each there can be', thick(0, 1) / MOST, 0.99, 1.001);
  // as you walk a step, no blade that is wide enough to see grows much taller
  for (let far = 1.5; far < 12; far += 0.5) {
    for (let rank = 0; rank < thick(far, 0); rank += 50) {
      const [before, after] = [far, far - 0.33].map((d) => grown((thick(d, 0) - rank) / thick(d, 0)));
      between(`how much a blade grows in a step, ${far} away`, after.tall - before.tall, 0, 0.1);
    }
  }
}

// ---- time
const trip = roundTrip(land.railway);
const stood = new Map(land.railway.stops.map(({ name }) => [name, 0]));
for (let t = 0; t < trip; t += 0.5) {
  const [a, b] = [trainAt(land.railway, t, 0), trainAt(land.railway, t + 0.5, 0)];
  const stop = standing(land.railway, t);
  if (stop) stood.set(stop.name, stood.get(stop.name)! + 0.5);
  must(`the train goes smoothly at ${t}`, Math.hypot(b.x - a.x, b.z - a.z) < 2);
}
for (const [name, long] of stood) between(`seconds the train waits for you at ${name}`, long, 15, 40);
for (let k = 0; k < 600; k++) w.step(0.1, [start[0], start[1]]);
must('nobody is lost', w.beings.every((b) => b.at.every(Number.isFinite)));

// ---- on foot: walk out from the platform, by the same steps the player takes
const paths = new Paths(w.site).learn(w);
const GRID = 0.4;
const key = (i: number, j: number): string => `${i},${j}`;
const been = new Map<string, number>([[key(0, 0), paths.floor(start[0], start[1], 1e3)!]]);
const next: [number, number][] = [[0, 0]];
while (next.length) {
  const [i, j] = next.pop()!;
  const y = been.get(key(i, j))!;
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (been.has(key(i + a, j + b))) continue;
    const up = paths.step(start[0] + i * GRID, y, start[1] + j * GRID, start[0] + (i + a) * GRID, start[1] + (j + b) * GRID);
    if (up === null) continue;
    been.set(key(i + a, j + b), up);
    next.push([i + a, j + b]);
  }
}
const reached = (x: number, z: number, within: number): boolean => {
  const [ci, cj] = [Math.round((x - start[0]) / GRID), Math.round((z - start[1]) / GRID)];
  const r = Math.ceil(within / GRID);
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (been.has(key(ci + i, cj + j))) return true;
  return false;
};
for (const v of firnmere.views) must(`you can walk to: ${v.name}`, reached(v.at[0], v.at[1], 1.2));
for (const b of w.beings) {
  if (b.thing.id !== 'farmhouse') continue;
  const [x, , z] = apply(b.at, [0, 0, 2.6]);
  must(`you can walk to the house at ${x.toFixed(0)}, ${z.toFixed(0)}`, reached(x, z, 1));
}
const barns = w.beings.filter((b) => b.thing.id === 'barn');
must('every herd has a barn', barns.length === PASTURES.length, `${barns.length}`);
for (const b of barns) {
  const [x, , z] = apply(b.at, [0, 0, 2.7]);
  must(`you can walk to the barn at ${x.toFixed(0)}, ${z.toFixed(0)}, and look in`, reached(x, z, 0.6));
  must('its herd is not far off', PASTURES.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 32));
}
for (const [season, field, inside] of [[1, 1, 0], [3, 0, 1]] as const) {
  const [out, home] = ['cow', 'stalled'].map((id) => things().get(id).about?.(0, { season, ice: 0 }));
  must(`the cattle are in one place in season ${season}`, out === field && home === inside, `${out}, ${home}`);
}
must('there is a stall for every cow', w.beings.filter((b) => b.thing.id === 'stalled').length >= w.beings.filter((b) => b.thing.id === 'cow').length);
// ---- the duck families
const ducks = w.beings.filter((b) => b.thing.id === 'duck' && b.placement.look === 1);
must('three duck families live on the lake', ducks.length === 3, `${ducks.length}`);
const { lake } = firnmere;
for (const { placement: p } of ducks) {
  const [x, z] = [p.at[12], p.at[14]];
  const family = w.beings.filter((b) => b.placement.seed === p.seed && b.thing.id.startsWith('duck'));
  must('a mother, a drake and her young, each with its own place in the line', new Set(family.map((b) => b.placement.index)).size === family.length);
  let shore = -Infinity;
  for (let t = 0; t < 400; t++) for (const b of family) shore = Math.max(shore, lake(...trail(swimmer(p.seed, p.at, b.placement.index), t)));
  between(`the family at ${x.toFixed(0)}, ${z.toFixed(0)} keeps to the water all the way round`, shore, -6, -0.8);
  const spots = Array.from({ length: 60 }, (_, k) => [x + Math.sin(k / 9.5) * 7.5, z + Math.cos(k / 9.5) * 7.5] as const);
  must('and you can walk to where they see you', spots.some(([a, b]) => lake(a, b) > 0.3 && lake(a, b) < 2 && reached(a, b, 0.6)));
}
// ---- the rabbits
const rabbits = w.beings.filter((b) => b.thing.id === 'rabbit');
const holes = w.beings.filter((b) => b.thing.id === 'burrow');
must('every rabbit has a hole of its own', rabbits.length > 12 && rabbits.length === holes.length, `${rabbits.length}, ${holes.length}`);
must('and lives at its mouth', rabbits.every((r, k) => Math.hypot(r.placement.at[12] - holes[k].at[12], r.placement.at[14] - holes[k].at[14]) < 0.15));
must('there are rabbits a short walk from the station',
  rabbits.some((r) => Math.hypot(r.at[12] - firnmere.station[0], r.at[14] - firnmere.station[1]) < 28 && reached(r.at[12], r.at[14], 1)));
must('the lawn by their holes is short', holes.every((h) => w.land.cropped(h.at[12], h.at[14]) < 0.5) && w.land.cropped(0, -60) === 1);
// ---- grass is mown, grazed, or left to grow
{
  const long = coverOf(w.land).map;
  const at = (x: number, z: number): number => w.land.cropped(x, z);
  for (const b of w.beings) {
    if (b.thing.id !== 'farmhouse' && b.thing.id !== 'station') continue;
    const [x, , z] = apply(b.at, [0, 0, 3]);
    must(`there is a lawn before the ${b.thing.id} at ${x.toFixed(0)}, ${z.toFixed(0)}`, at(x, z) < 0.4, at(x, z).toFixed(2));
  }
  for (const { at } of w.beings.filter((b) => b.thing.id === 'garden')) {
    const gap = (x: number, z: number): number => { const [u, , v] = apply(at, [x, 0, z]); return Math.min(w.land.toFloor(u, v), w.land.gap(w.land.toHome, u, v)); };
    const out = HALF + 0.15;
    const sides = [[out, 0], [-out, 0], [0, out], [0, -out]].map(([x, z]) => gap(x, z));
    const floor = Math.min(...[[out, 0], [-out, 0], [0, out], [0, -out]].map(([x, z]) => { const [u, , v] = apply(at, [x, 0, z]); return w.land.toFloor(u, v); }));
    // one side may lie against its own farmhouse, which keeps the grass off there itself
    must('grass grows up to the fence of a garden', sides.filter((g) => g > 0.1).length >= 3 && floor > 0.1, sides.map((g) => g.toFixed(2)).join(' '));
    const inside = [-0.95, -0.5, 0, 0.5, 0.95].flatMap((x) => [-0.95, 0, 0.95].map((z) => gap(x * HALF, z * HALF)));
    must('and none within', Math.max(...inside) < 0.04, `${Math.max(...inside)}`);
  }
  for (const [x, z] of PASTURES) must(`the herd keeps its pasture at ${x}, ${z} short, and no lawn`, at(x, z) < 0.6 && !w.site.mown(x + 5, z));
  const houses = w.beings.filter((b) => b.thing.id === 'farmhouse');
  const picked = w.beings.filter((b) => b.thing.group === 'Flowers'
    && houses.some((h) => Math.hypot(h.at[12] - b.at[12], h.at[14] - b.at[14]) < 4));
  must('no wild flower stands on a lawn', picked.length === 0, `${picked.length}`);
  const open = Array.from(w.land.kept, (k, i) => (k === 1 && w.land.shade[i] === 0 && w.land.toWater[i] > 1 ? long[i * 4 + 3] : 0)).filter((v) => v > 170);
  const spread = Math.max(...open.slice(0, 50000)) - Math.min(...open.slice(0, 50000));
  must('the meadow is not all one height', spread > 40, `${spread}`);
  // Anirudh, 2027-01-01: "grass is too wide, they have to be short and more dense". A blade was 19 mm wide, and there were 700 to a square metre.
  const BLADES = 9; // to a clump, in src/style/turf.ts
  between('how wide a blade of short grass is at your feet, in mm', TURF_WIDE * 2 * 3000, 3, 8);
  between('how many there are to a square metre', (turfThick(0.7) * BLADES) / 9, 5000, 12000);
  for (let far = 0; far < 3; far += 0.5) must(`blades are packed closer on a lawn than in the meadow, ${far} away`, turfThick(far) * BLADES > thick(far, 0) * 1.5);
  must('and the meadow has enough where it takes over', thick(TURF_ENDS[0], 0) > 300, `${thick(TURF_ENDS[0], 0)}`);
  const cut = (x: number, z: number): boolean => at(x, z) < CLIPPED;
  must('only what is mown is clipped', w.beings.every((b) => !['rabbit', 'fox', 'sheep', 'cow'].includes(b.thing.id) || !cut(b.at[12], b.at[14])
    || houses.some((h) => Math.hypot(h.at[12] - b.at[12], h.at[14] - b.at[14]) < 6)));
  must('the marks of fallen leaves are skipped where none have come down', /if\(under>\.01\)\{[^}]*floor\(X\*9/.test(NEAR_MARKS));
  must('and most of the land is still meadow', w.land.kept.filter((k) => k === 1).length > w.land.kept.length * 0.85);
}
let nearest = Infinity;
{
  const live = world();
  live.state.flowing = false;
  live.state.hour = 9;
  const [first] = live.beings.filter((b) => b.thing.id === 'rabbit');
  const all = live.beings.filter((b) => b.thing.id === 'rabbit').slice(0, 3);
  const mounds = live.beings.filter((b) => b.thing.id === 'burrow').slice(0, 3);
  for (let k = 0; k < 6000; k++) {
    live.step(0.05, [first.placement.at[12], first.placement.at[14]]);
    for (const { state } of all) for (const m of mounds) nearest = Math.min(nearest, Math.hypot((state as Hopping).to.x - m.at[12], (state as Hopping).to.z - m.at[14]));
  }
}
between('in five minutes no rabbit sits in a mound: units from the middle of one', nearest, 0.11, 0.2);
must('you cannot walk on the lake', !reached(0, 0, 1));
for (const { name, at } of land.railway.stops) {
  const p = along(land.railway, at - 8);
  must(`you can walk to the platform of ${name}`, reached(p.x + Math.cos(p.turn) * 1.4, p.z - Math.sin(p.turn) * 1.4, 0.4));
  for (let back = 0; back < 13; back++) between(`the line is level at ${name}`, along(land.railway, at - back).climb, -0.012, 0.012);
}

// ---- a bridge follows the line it carries, all the way across
for (const b of w.beings.filter((q) => q.thing.id === 'bridge')) {
  let off = 0;
  const curve = curveOf(b.placement.look);
  const r = land.railway;
  for (let z = -6; z <= 6; z += 0.5) {
    const [x, , y] = apply(b.at, bent([0, 0, z], curve));
    off = Math.max(off, Math.min(...Array.from({ length: Math.round(r.length * 10) }, (_, k) => {
      const p = along(r, k / 10);
      return Math.hypot(p.x - x, p.z - y);
    })));
  }
  between(`the bridge at ${b.at[12].toFixed(0)}, ${b.at[14].toFixed(0)} strays from the line, in units`, off, 0, 0.08);
}

// ---- the state is kept, and rubbish does no harm
const box = new Map<string, string>();
const keeper = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) };
w.state.hour = 20.5;
save(w.state, keeper);
must('it remembers', restore(fresh(0, 0, 0), keeper).hour === 20.5);
box.set([...box.keys()][0], '{"version":1,"state":{"hour":"x"}}');
must('it starts afresh if what was kept is spoilt', restore(fresh(0, 0, 0), keeper).hour === fresh(0, 0, 0).hour);

// ---- light, sound and speed
const noon = (tilt: number): number => (Math.asin(sunAt(12, tilt)[1]) * 180) / Math.PI;
between('the sun at noon at midsummer', noon(TILT[1]), ...NOON.summer);
between('the sun at noon at midwinter', noon(TILT[3]), ...NOON.winter);
const heardAt = { hour: 23, stars: 1, toLake: 99, stream: 0, high: 3, time: 0, inside: false, year: yearOf(0, 10, 0) };
const valley = world();
for (const id of ['arrive', 'river', 'town', 'glacier']) { // there is hardly a tree at the shore, and no thrush
  const [x, z] = firnmere.views.find((v) => v.id === id)!.at;
  must(`a thrush finds a treetop near ${id}`, perch(valley.treetops(), x, z, 0.5) !== null);
}
must('no birds by night', mixOf(heardAt).day === 0 && mixOf(heardAt).dawn === 0);
const none = new Set<Bed>();
const byDay = mixOf({ ...heardAt, hour: 13, stars: 0 });
const first = nextBed(byDay, none)!;
const second = nextBed(byDay, new Set([first]))!;
must('by day the birds are fetched first, then the wind', first === 'day' && second === 'pines', `${first}, ${second}`);
must('and nothing that cannot be heard there', nextBed(byDay, new Set([first, second])) === null);
must('the lake brings the marsh', nextBed(mixOf({ ...heardAt, hour: 13, stars: 0, toLake: 0 }), new Set([first, second])) === 'marsh');
must('a strong machine starts with all the detail', firstStep('ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Max)', 16, false) === 0);
must('a phone starts with less', firstStep('Apple GPU', 6, true) === 3);
must('an iPad with a keyboard starts as an iPad', firstStep('Apple GPU', 8, false, 5) === 3);
must('a Mac that will not name its chip starts in the middle', firstStep('Apple GPU', 8, false) === 2);
const climb = (first: number, seconds: number): number => {
  let step = first;
  for (let k = 0; k < 9; k++) step = stepAfter(step, seconds, highest(first), false);
  return step;
};
must('that Mac climbs to all the detail when its frames are quick', climb(2, 1 / 60) === 0);
must('a tablet climbs one step at most', climb(3, 1 / 60) === 2);
must('a phone stays where it begins', highest(3, true) === 3);
// a screen skips a frame that comes late, so it is on for two
const lateEach = (n: number): number[] => Array.from({ length: 90 }, (_, k) => (k % n ? 1 : 2) / 60);
must('every third frame late is too slow', stepAfter(3, usual(lateEach(3)), 3, false) === 4);
must('and no reason to climb', stepAfter(3, usual(lateEach(12)), 2, false) === 3);
must('three hitches in a second and a half are no reason to go down', stepAfter(3, usual([...Array(87).fill(1 / 60), 0.2, 0.2, 0.2]), 3, false) === 3);
must('it goes down at once when far too slow, else asks twice, and climbs after longer', patience(false, 1 / 30) === 1
  && patience(false, 1 / 50) === 2 && patience(true, 1 / 60) > 2);
const seen = { at: [0, 0, 0], way: [0, 0, 1], lens: 2, sun: [0, 1, 0] };
const turned = { ...seen, way: [Math.sin(0.5), 0, Math.cos(0.5)] };
must('shadows last while you turn, and the reflection does not', !shadeOld(seen, turned) && waterOld(seen, turned));
must('neither lasts when you are carried off', shadeOld(seen, { ...seen, at: [3, 0, 0] }) && waterOld(seen, { ...seen, at: [3, 0, 0] }));
must('a step at walking pace lets both last', !shadeOld(seen, { ...seen, at: [0.05, 0, 0] }) && !waterOld(seen, { ...seen, at: [0.05, 0, 0] }));
{
  const eye = new THREE.PerspectiveCamera();
  const [turns, noon] = [new Turns(), new THREE.Vector3(0, 1, 0)];
  turns.shades = turns.lake = true;
  const drawn = (rolling: boolean): number => Array.from({ length: 10 }, () => turns.next(eye, noon, rolling)).filter((d) => d.shade).length;
  must('far shadows rest every second frame, but not while a train goes by', drawn(false) === 5 && drawn(true) === 10);
  const lake = Array.from({ length: 12 }, () => turns.next(eye, noon, true)).filter((d) => d.water).length;
  must('and then the lake waits longer, so that both seldom come together', lake === 4, `${lake}`);
  turns.lake = false;
  const ride = Array.from({ length: 10 }, () => turns.next(eye, noon));
  must('on a ride on a strong machine the shadows rest, and the lake never does', ride.every((d) => d.water) && ride.filter((d) => d.shade).length === 5);
}
{
  const lake = new THREE.Box3(new THREE.Vector3(-20, 0, -20), new THREE.Vector3(20, 0, 20));
  const by = (x: number, y: number, r: number): boolean => onLake(new THREE.Vector3(0, 2, 30), new THREE.Sphere(new THREE.Vector3(x, y, -30), r), lake);
  must('a tree on the far shore shows in the lake', by(0, 3, 3));
  must('a house far up the slope shows nearer to you', by(0, 20, 3));
  must('what stands beside you does not', !onLake(new THREE.Vector3(0, 2, 30), new THREE.Sphere(new THREE.Vector3(0, 1, 36), 1), lake));
  must('nor what has only land before it', !by(200, 1, 1));
}
{
  const kept = new Map<string, string>();
  const keeper = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  const [now, day] = [1e12, 24 * 3600 * 1000];
  must('a first visit knows nothing', recall(keeper, now) === 0);
  remember(keeper, 1, now);
  must('what was too much on the last visit is not tried on the next, but is after some time', recall(keeper, now + day) === 1 && recall(keeper, now + 8 * day) === 0);
  must('nonsense that was kept does no harm', recall({ getItem: () => '{"best":99,"when":1e12}' }, now) === 0 && recall({ getItem: () => '?' }, now) === 0);
}
must('slow frames bring any machine down', climb(0, 1 / 30) === 5);
must('what was once too much is not tried again', stepAfter(2, 1 / 60, 0, true) === 2);
