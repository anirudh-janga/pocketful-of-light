import fs from 'node:fs';
import { Room } from '../game/garden/atlas.ts';
import { Rabbit } from '../game/garden/animals.ts';
import type { World } from '../game/garden/animals.ts';
import { Beds, clump, firstPlants } from '../game/garden/beds.ts';
import { asFlower, builtOf, decks, riseAt, solids } from '../game/garden/built.ts';
import { Earth, diggable, dugOf } from '../game/garden/dig.ts';
import type { Plant } from '../game/garden/beds.ts';
import { flowerOf } from '../game/garden/flowers.ts';
import type { Flower } from '../game/garden/flowers.ts';
import type { Picture } from '../game/garden/art.ts';
import type { Spot } from '../game/garden/geo.ts';
import { groundAt, uOf, vOf } from '../game/garden/geo.ts';
import { HOME } from '../game/garden/home.ts';
import { layGround, measure } from '../game/garden/lay.ts';
import { Life } from '../game/garden/life.ts';
import { Planting } from '../game/garden/planting.ts';
import type { Change, Choice } from '../game/garden/planting.ts';
import { floorOf, floorWith, isOpen, wayTo } from '../game/garden/walk.ts';
import { cornersOf, fill, frameAt, readFrames, writeFrames } from '../game/home/frames.ts';
import { ROOM, STREET_DOOR, WALLS } from '../game/home/room.ts';
import { plantAgain, strokesOf } from '../game/garden/brought.ts';
import { mixture, partsOf, seasonNow } from '../game/garden/mixes.ts';
import { COLORS, OTHERS, REGIONS } from '../game/garden/flowers.ts';
import { must } from './say.ts';
// The garden behind the traveler's house: you can get about in it, flowers go in where you touch, and nothing planted is ever lost.
const flowers = JSON.parse(fs.readFileSync('game/garden/flowers.json', 'utf8')) as Flower[];
const flower = (home: string): Flower => flowers.find((f) => f.home === home)!;

// ---- the book
must('all 230 flowers of Sunday Garden are here', flowers.length === 230);
must('no flower is listed twice', new Set(flowers.map((f) => f.id)).size === flowers.length);
for (const f of flowers) {
  must(`${f.id} has a name, a botanical name and a place it comes from`, !!f.name && !!f.latin && !!f.native && !!f.region);
  must(`${f.id} has as many pictures as colors`, f.sheet.length === 6 && f.sheet[4] === f.colors.length && f.colors.length > 0);
}

// ---- getting about
const [u, v] = [uOf(3, -7), vOf(3, -7)];
must('a spot in the picture is found again on the ground', Math.hypot(groundAt(u, v)[0] - 3, groundAt(u, v)[1] + 7) < 1e-9);
const ground = layGround(HOME);
const floor = floorOf(HOME, ground);
const wet = (x: number, y: number): boolean => measure(HOME, ground, 'water', x, y) < 0;
for (const t of HOME.things) must(`the garden knows what a ${t.is} is`, t.is in HOME.kinds);
must('you come in where you can stand', isOpen(floor, ...HOME.start.at));
const landing = HOME.things.find((t) => HOME.kinds[t.is].deck)!;
const over: Spot = [landing.at[0], landing.at[1] - 0.9];
must('the landing stands in the water', wet(...over));
const [x0, y0, x1, y1] = HOME.inner;
for (const to of [over, [x0 + 1, y0 + 1], [x1 - 1, y0 + 1], [x0 + 1, y1 - 3], [x1 - 1, y1 - 1]] as Spot[]) {
  const way = wayTo(floor, HOME.start.at, to);
  must(`there is a way to ${to.join(', ')}`, !!way);
  let at = HOME.start.at;
  let dry = true;
  for (const next of way ?? []) {
    for (let k = 0; k <= 20; k++) dry &&= isOpen(floor, at[0] + ((next[0] - at[0]) * k) / 20, at[1] + ((next[1] - at[1]) * k) / 20);
    at = next;
  }
  must('and it goes through nothing solid', dry);
}

// ---- the room
const inRoom = floorOf(ROOM, layGround(ROOM));
for (const t of ROOM.things) must(`the room knows what a ${t.is} is`, t.is in ROOM.kinds);
must('you come into the room where you can stand', isOpen(inRoom, ...ROOM.start.at));
must('the bed is not walked through', !isOpen(inRoom, -2.4, 1.2));
for (const door of [ROOM.door.at, STREET_DOOR.at])
  must('there is a way from the chair by the window to each door', !!wayTo(inRoom, [-2, 0], door));
WALLS.frames.forEach((f, k) => {
  const [a, , , d] = cornersOf(WALLS, f);
  must(`a tap on frame ${k} finds it`, frameAt(WALLS, (a[0] + d[0]) / 2, (a[1] + d[1]) / 2) === k);
  const [x, y, w, h] = fill(1600, 900, f);
  must(
    'a picture fills its frame and is not squeezed',
    Math.abs((w * 1600) / (h * 900) - f.w / f.h) < 1e-9 && x >= 0 && y >= 0 && x + w < 1.0001 && y + h < 1.0001,
  );
});
const hung = [7, null, 1767300000000, null, null, null, null];
must('what hangs on the walls is kept', JSON.stringify(readFrames(writeFrames(hung), 7)) === JSON.stringify(hung));
must(
  'and spoiled notes leave the frames empty',
  [null, '', '{', '[]', '{"version":1,"pictures":["a"]}'].every((t) => readFrames(t, 7).every((id) => id === null)),
);

// ---- planting
const beds = new Beds();
const planting = new Planting(beds, { home: (x, y) => (wet(x, y) ? 'water' : 'land') });
const pond = HOME.water[0].at;
const act = (at: Spot, f: Flower, way: 'one' | 'clump' | 'move' | 'take', dragging = false): ReturnType<Planting['touch']> => {
  planting.begin();
  const c = planting.touch(at, { flower: f, color: -1, way }, dragging);
  planting.done();
  return c;
};
const first = act([-9, 3], flower('land'), 'one');
must('a flower goes in exactly where you touch', first.put.length === 1 && first.put[0].x === -9 && first.put[0].y === 3);
must('a clump is more than one', act([-12, 3], flower('land'), 'clump').put.length > 3);
must('a flower of the land does not go into the pond', act(pond, flower('land'), 'one').put.length === 0);
must('and you are told why', !!act(pond, flower('land'), 'one').why);
must('a water lily does', act(pond, flower('water'), 'one').put.length === 1);
must('no two stand on one spot', act([-9, 3], flower('land'), 'one').put.length === 0);
const many = beds.plants.length;
const again = new Beds();
must('the garden is kept and comes back', again.read(beds.write()) && JSON.stringify(again.plants) === JSON.stringify(beds.plants));
must('one is taken out', act([-9, 3], flower('land'), 'take').took.length === 1 && beds.plants.length === many - 1);
beds.undo();
must('and is there again after undo', beds.plants.length === many && !!beds.nearest(-9, 3, 0.1));
const before = beds.write();
planting.begin();
const choice = { flower: flower('land'), color: 0, way: 'move' } as const;
for (const x of [-9, -8.5, -8, -7]) planting.touch([x, 3], choice, true);
planting.touch(pond, choice, true);
planting.done();
must('a flower moves with the finger, and not into the pond', !!beds.nearest(-7, 3, 0.01) && !beds.nearest(-9, 3, 0.1));
must('and there are as many as before', beds.plants.length === many);
beds.undo();
must('moving is undone in one step', beds.write().length === before.length && !!beds.nearest(-9, 3, 0.01));
beds.redo();
must('and done again', !!beds.nearest(-7, 3, 0.01));
beds.undo();
for (let k = 0; k < 20; k++) act([-20 + k * 0.9, -2], flower('land'), 'one');
const all = beds.write();
for (let k = 0; k < 20; k++) beds.undo();
must('twenty steps back', beds.plants.length === many);
for (let k = 0; k < 20; k++) beds.redo();
must('and twenty forward leave everything as it was', beds.write() === all);
must('something new ends what could be done again', (beds.undo(), act([-9, 5], flower('land'), 'one'), !beds.canRedo));
while (beds.canUndo) beds.undo();
must('everything can be undone', beds.plants.length === 0);
for (const odd of [null, '', '[]', '{"version":1}', '{"version":1,"names":["a"],"plants":[[0],[3,0,0,0,0],"x",null]}']) {
  const b = new Beds();
  b.read(odd);
  must(`a garden that cannot be read is an empty one: ${odd}`, b.plants.length === 0);
}

// ---- what is set up between the flowers
const yard = new Beds();
const builder = new Planting(yard, { home: (x, y) => (wet(x, y) ? 'water' : 'land') });
const setUp = (id: string, along: Spot[], color = 0): Plant[] => {
  const choice = { flower: asFlower(builtOf(id)!), color, way: 'one' } as const;
  builder.begin();
  const put = along.flatMap((at) => builder.touch(at, choice, along.length > 1).put);
  builder.done();
  return put;
};
const fence = setUp('picket', [
  [-12, 2],
  [-11, 2],
  [-9, 2],
  [-9, 3],
  [-9, 5],
]);
must('a fence follows the stroke', fence.length === 10, `${fence.length}`);
must(
  'and its lengths meet',
  fence.every((p, k) => !k || Math.abs(Math.hypot(p.x - fence[k - 1].x, p.y - fence[k - 1].y) - 0.6) < 0.2),
);
must('each turned the way the finger went', fence[0].color === 0 && fence.at(-1)!.color === 8);
must('one thing does not stand in another', setUp('bench', [[-9, 4]]).length === 0);
must('nothing is set up in the pond', setUp('hive', [[...pond]]).length === 0);
const [house] = setUp('gazebo', [[-15, -6]]);
const walked = floorWith(floor, solids(yard.plants));
must('nobody walks through a fence', isOpen(floor, -10.5, 2) && !isOpen(walked, -10.5, 2));
must('you can walk into the summer house by its front', !!wayTo(walked, [-15, -9], [house.x, house.y]));
must('but not through its railing', !isOpen(walked, -15, -4.85));
const bench2 = setUp('bench', [[-5, -6]], 2)[0];
must('a bench can be turned', builder.turn(bench2, 8)?.put[0].color === 3);
const copied = new Beds();
must('it is kept with the flowers', copied.read(yard.write()) && copied.plants.length === yard.plants.length);

// ---- ponds and paths somebody digs
const laid = layGround(HOME);
const untouched = laid.cells.slice();
const dugYard = new Beds();
const earth = new Earth(HOME, laid);
const digger = new Planting(dugYard, {
  home: (x, y) => {
    const w = measure(HOME, laid, 'water', x, y);
    return w < -0.16 ? 'water' : w < 0.1 || measure(HOME, laid, 'path', x, y) < 0.02 ? null : 'land';
  },
  bar: () => null,
  dig: (changed) => void earth.change(dugYard.plants, changed),
});
const choose = (id: string, color = 0): Choice => {
  const f = dugOf(id) ? diggable(dugOf(id)!) : builtOf(id) ? asFlower(builtOf(id)!) : flowerOf(id)!;
  return { flower: f, color, way: 'one' };
};
const stroke = (c: Choice, along: Spot[]): Change[] => {
  digger.begin();
  const all = along.map((at) => digger.touch(at, c, along.length > 1));
  digger.done();
  return all;
};
stroke(choose('daisy'), [[-9, 4]]);
const daisies = dugYard.plants.length;
const dug = stroke(choose('pond'), [
  [-11, 4],
  [-9, 4],
  [-7, 4],
]);
must(
  'a pond follows the stroke',
  [-11, -10, -9, -8, -7].every((x) => measure(HOME, laid, 'water', x, 4) < -0.3),
);
must('and is as wide as you chose', measure(HOME, laid, 'water', -9, 4.5) < 0 && measure(HOME, laid, 'water', -9, 5.2) > 0);
must('a flower in its way is taken up', daisies === 1 && dug.flatMap((c) => c.took).length === 1);
must('a water lily can grow in it', stroke(choose('waterlily'), [[-10, 4]])[0].put.length === 1);

const across = stroke(choose('bridge', 1), [[-9, 4]])[0].put;
must('a bridge finds its way across', across.length === 1 && across[0].color !== 1);
const shore = floorOf(HOME, laid);
must('nobody walks through the pond', !wayTo(shore, [-9, 2], [-9, 4]) || !isOpen(shore, -9, 4));
const bridged = floorWith(shore, solids(dugYard.plants), decks(dugYard.plants));
must('but over the bridge', isOpen(bridged, -9, 4) && !!wayTo(bridged, [-9, 2], [-9, 6]));
must('which is highest in the middle', riseAt(decks(dugYard.plants)[0], -9, 4) > 0.2 && riseAt(decks(dugYard.plants)[0], -9, 2) === 0);
const nextVisit = new Beds();
nextVisit.read(dugYard.write());
const same = layGround(HOME);
new Earth(HOME, same).change(nextVisit.plants, nextVisit.plants);
must(
  'a garden that was dug up is the same on the next visit',
  same.cells.every((v, k) => Math.abs(v - laid.cells[k]) < 0.05 || v > 1),
);
for (let c; (c = dugYard.undo());) earth.change(dugYard.plants, [...c.put, ...c.took]);
must(
  'all of it can be taken back',
  laid.cells.every((v, k) => v === untouched[k]),
);
for (let c; (c = dugYard.redo());) earth.change(dugYard.plants, [...c.put, ...c.took]);
must('and be done again', measure(HOME, laid, 'water', -9, 4) < -0.3);
stroke(choose('path'), [
  [-14, 8],
  [-10, 8],
]);
must('a path is laid', measure(HOME, laid, 'path', -12, 8) < -0.2, measure(HOME, laid, 'path', -12, 8).toFixed(2));
digger.touch([-12, 8], { ...choose('path'), way: 'take' }, false);
must('and can be filled in where you touch it', dugYard.plants.filter((p) => p.id === 'path').length > 10);

// a rabbit finds itself in the middle of a new pond
const hopper = new Rabbit(3, [-9, 4], 0);
const wetWorld: World = {
  water: (x, y) => measure(HOME, laid, 'water', x, y),
  lawn: (x, y) => measure(HOME, laid, 'water', x, y) > 0.12,
  flower: () => null,
  ripple: () => undefined,
};
for (let t = 0; t < 4 * 30; t++) hopper.live(1 / 30, wetWorld, { x: 9, y: 9 });
must('a rabbit hops out of a new pond', wetWorld.lawn(hopper.x, hopper.y));

const apart = (id: string): number | undefined => flowers.find((f) => f.id === id)?.apart;
for (const id of new Set([...HOME.beds, ...HOME.wild].flatMap((b) => b.with ?? [])))
  must(`${id}, which stands in a bed at first, is in the book`, !!apart(id));
must('flowers stand in the beds when you first come', firstPlants(HOME.beds, apart).length > 40);
const wildOnes = firstPlants(HOME.wild, apart);
must('the lawn has flowers all over', HOME.wild.length > 30);
must(
  'no wild flower grows on a path',
  wildOnes.every((p) => measure(HOME, ground, 'path', p.x, p.y) > 0),
);
for (const at of HOME.rabbits ?? []) must(`a rabbit can sit at ${at.join(', ')}`, isOpen(floor, ...at));
must('a clump has as many spots as asked for', clump([0, 0], 0.2, 6, 1).length === 6);

// ---- the animals, for ten minutes
const kinds = [
  '',
  'ducks',
  'rabbits',
  'fishes',
  'butterflies',
  'butterflies2',
  'bees',
  'bees2',
  'dragonflies',
  'hummingbirds',
  'songbirds',
  'fireflies',
];
const picture = (kind: string): Picture => ({ cell: { layer: 0, x: 0, y: 0, w: kinds.indexOf(kind), h: 1 }, x: 0, y: 0, ppu: 1 });
const world = {
  water: (x: number, y: number) => measure(HOME, ground, 'water', x, y),
  lawn: (x: number, y: number) => isOpen(floor, x, y) && !wet(x, y),
  flower: (pick: number): Spot => [wildOnes[Math.floor(pick * wildOnes.length)].x, wildOnes[Math.floor(pick * wildOnes.length)].y],
  ripple: () => undefined,
};
const life = new Life(picture, world, HOME.water[0].at, HOME.rabbits ?? []);
const about = (kind: string, dusk = 0): { x: number; y: number; z?: number }[] =>
  life.draw(dusk).filter((s) => kinds[s.picture.cell.w] === kind);
const swum = new Set<string>();
let allIn = true;
let onLawn = true;
let landed = true;
let byPond = true;
const flown = new Set<number>();
for (let k = 0; k < 600 * 20; k++) {
  const me = { x: Math.sin(k / 900) * 12, y: Math.cos(k / 700) * 9 };
  life.live(1 / 20, me, 0);
  if (k % 20) continue;
  const inWater = [...about('ducks'), ...about('fishes')];
  allIn &&= inWater.every((a) => world.water(a.x, a.y) < 0);
  onLawn &&= about('rabbits').every((a) => world.lawn(a.x, a.y));
  landed &&= about('songbirds').every((a) => (a.z ?? 0) > 0 || world.lawn(a.x, a.y) || k < 20);
  flown.add(about('songbirds').filter((a) => (a.z ?? 0) > 0.5).length);
  byPond &&= about('dragonflies').every((a) => world.water(a.x, a.y) < 1.2);
  swum.add(`${Math.round(inWater[0].x)} ${Math.round(inWater[0].y)}`);
}
must('ducks and fish stay in the water', allIn);
must('rabbits stay on dry, open ground', onLawn);
must('the ducks get about', swum.size > 15, `${swum.size}`);
must('songbirds come down only on the lawn', landed);
must('and fly up now and then', flown.size > 2);
must('dragonflies keep to the pond', byPond);
let flashes = 0;
for (let k = 0; k < 200; k++) {
  life.live(1 / 20, { x: 0, y: 0 }, 1);
  flashes += about('fireflies', 1).length;
}
must('fireflies light up in the dark, a few at a time', flashes > 100 && flashes < 200 * 12, `${flashes}`);
must('and never by day', !about('fireflies').length && about('hummingbirds').length === 4 && about('butterflies2').length === 9);
must('bees and butterflies sleep at night', about('bees').length > 5 && !about('bees', 1).length && !about('butterflies', 1).length);

// ---- the sheets
const room = new Room(2);
const cells = Array.from({ length: 300 }, (_, k) => room.find(60 + ((k * 37) % 200), 80 + ((k * 53) % 240))).filter((c) => c !== null);
must('most pictures find room', cells.length > 120);
must(
  'no picture lies on another',
  cells.every((a, i) =>
    cells.every((b, k) => i === k || a.layer !== b.layer || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y),
  ),
);
must(
  'and each begins where its smaller copies do',
  cells.every((c) => c.x % 8 === 0 && c.y % 8 === 0),
);
room.clear(1);
must('a sheet that was cleared can be used again', room.find(200, 300)?.layer === 1);

// ---- mixtures
must('in January it is still autumn in the garden', seasonNow(new Date(2027, 0, 1), 'America/Los_Angeles') === 'autumn');
must('and summer in Sydney', seasonNow(new Date(2027, 0, 1), 'Australia/Sydney') === 'summer');
for (const c of [...REGIONS, ...OTHERS, ...COLORS]) {
  for (const seed of [1, 2, 3]) {
    const parts = partsOf(c, 'summer', seed);
    must(`${c.id} has a mixture of at least three`, parts.length >= 3 && new Set(parts.map((p) => p.flower.id)).size === parts.length);
    must(
      `all of it belongs to ${c.id}`,
      parts.every((p) => c.has(p.flower) && (c.paints?.(p.flower.colors[p.color]) ?? true)),
    );
    must(`${c.id} can be planted`, c.id === 'water' || parts.every((p) => p.flower.home === 'land'));
  }
}
const meadow = new Beds();
const sower = new Planting(meadow, { home: () => 'land' });
sower.begin();
for (let x = 0; x < 8; x += 0.3) sower.touch([x, 0], { flower: mixture(REGIONS[0], 'summer', 4), color: -1, way: 'clump' }, true);
sower.done();
must('a line of a mixture has many kinds in it', new Set(meadow.plants.map((p) => p.id)).size >= 4);

// ---- a garden from the game before this one
const saved = {
  v: 1,
  a: [
    ['f', 'rose-tea:1', '-800,0,100,0,100,0,100,0,100,0'],
    ['f', 'mix-world@c', '-900,-700'],
    ['c', 'an old cottage', '0,0'],
    ['o', '-1400,900,150,0,150,0'],
    ['n', 'picket', '-1500,-500,300,0,300,0'],
    ['n', 'stoneEdge', '-1500,-900,300,0'],
    ['d', 'bench', '600,1200'],
    ['e', 60, '-600,0'],
    ['f', 'no-such-flower', '0,0'],
  ],
};
must(
  'what cannot be read is no garden',
  ['', 'null', '{}', '{"v":1,"a":[1,["f"],["f","daisy","x"]]}'].every((t) => !strokesOf(t).length),
);
const strokes = strokesOf(JSON.stringify(saved));
must(
  'a line that was rubbed out in the middle is two lines',
  strokes.filter((s) => s.with.id === 'rose-tea').length === 2,
  String(strokes.length),
);
const replanted = new Beds();
const both = layGround(HOME);
const turned = new Earth(HOME, both);
const planter = new Planting(replanted, {
  home: (x, y) => {
    const w = measure(HOME, both, 'water', x, y);
    return w < -0.16 ? 'water' : w < 0.1 ? null : 'land';
  },
  bar: () => null,
  dig: (changed) => void turned.change(replanted.plants, changed),
});
const came = plantAgain(strokes, planter);
const count = (id: string): number => replanted.plants.filter((p) => p.id === id).length;
must(
  'roses, pond, fence and bench are there again',
  count('rose-tea') > 8 && count('pond') > 2 && count('picket') > 4 && count('stone_edge') > 2 && count('bench') === 1,
);
// planted alone, because a mixture may hold roses of other colors
const roses = new Beds();
plantAgain(
  strokes.filter((s) => s.with.id === 'rose-tea'),
  new Planting(roses, { home: () => 'land', bar: () => null, dig: () => undefined }),
);
must('the roses have the color they had', roses.plants.length > 8 && roses.plants.every((p) => p.id === 'rose-tea' && p.color === 1));
must('what came is what stands there', came.put.length === replanted.plants.length);
replanted.undo();
must('one step takes all of it back', replanted.plants.length === 0);

// ---- nothing of Sunday Garden is forgotten
type Row = { id?: string; what?: string; now: string; where?: string; why?: string; story?: string; picture?: string };
const list = JSON.parse(fs.readFileSync('archive/sunday-garden.json', 'utf8')) as { things: Row[]; features: Row[] };
must('every one of its 325 things has an answer', new Set([...flowers.map((f) => f.id), ...list.things.map((t) => t.id)]).size === 325);
for (const t of [...list.things, ...list.features]) {
  const answer = t.now === 'here' ? t.where : t.now === 'to come' ? t.story : t.now === 'left out' ? t.why : undefined;
  must(`${t.id ?? t.what} says what became of it`, !!answer);
  must(`the photograph of ${t.id} is here`, !t.picture || fs.existsSync(`references/garden/pictures/${t.picture}`));
}
const makers = JSON.parse(fs.readFileSync('references/garden/pictures.json', 'utf8')) as Record<string, { by?: string; licence?: string }>;
must(
  'every photograph names its maker and licence',
  Object.values(makers).length === 315 && Object.values(makers).every((m) => m.by && m.licence),
);
