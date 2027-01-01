import fs from 'node:fs';
import { Room } from '../game/garden/atlas.ts';
import { Beds, clump, firstPlants } from '../game/garden/beds.ts';
import type { Flower } from '../game/garden/flowers.ts';
import type { Spot } from '../game/garden/geo.ts';
import { groundAt, uOf, vOf } from '../game/garden/geo.ts';
import { HOME } from '../game/garden/home.ts';
import { layGround, measure } from '../game/garden/lay.ts';
import { Planting } from '../game/garden/planting.ts';
import { floorOf, isOpen, wayTo } from '../game/garden/walk.ts';
import { cornersOf, fill, frameAt, readFrames, writeFrames } from '../game/home/frames.ts';
import { ROOM, STREET_DOOR, WALLS } from '../game/home/room.ts';
import { must } from './say.ts';
// The garden behind the traveler's house: you can get about in it, flowers go in where you touch, and nothing planted is ever lost.
const flowers = JSON.parse(fs.readFileSync('game/garden/flowers.json', 'utf8')) as Flower[];
const flower = (home: string): Flower => flowers.find((f) => f.home === home)!;

// ---- the book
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
for (const door of [ROOM.door.at, STREET_DOOR.at]) must('there is a way from the chair by the window to each door', !!wayTo(inRoom, [-2, 0], door));
WALLS.frames.forEach((f, k) => {
  const [a, , , d] = cornersOf(WALLS, f);
  must(`a tap on frame ${k} finds it`, frameAt(WALLS, (a[0] + d[0]) / 2, (a[1] + d[1]) / 2) === k);
  const [x, y, w, h] = fill(1600, 900, f);
  must('a picture fills its frame and is not squeezed', Math.abs((w * 1600) / (h * 900) - f.w / f.h) < 1e-9 && x >= 0 && y >= 0 && x + w < 1.0001 && y + h < 1.0001);
});
const hung = [7, null, 1767300000000, null, null, null, null];
must('what hangs on the walls is kept', JSON.stringify(readFrames(writeFrames(hung), 7)) === JSON.stringify(hung));
must('and spoiled notes leave the frames empty', [null, '', '{', '[]', '{"version":1,"pictures":["a"]}'].every((t) => readFrames(t, 7).every((id) => id === null)));

// ---- planting
const beds = new Beds();
const planting = new Planting(beds, { home: (x, y) => (wet(x, y) ? 'water' : 'land') });
const pond = HOME.water[0].at;
const act = (at: Spot, f: Flower, way: 'one' | 'clump' | 'take', dragging = false): ReturnType<Planting['touch']> => {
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
while (beds.canUndo) beds.undo();
must('everything can be undone', beds.plants.length === 0);
for (const odd of [null, '', '[]', '{"version":1}', '{"version":1,"names":["a"],"plants":[[0],[3,0,0,0,0],"x",null]}']) {
  const b = new Beds();
  b.read(odd);
  must(`a garden that cannot be read is an empty one: ${odd}`, b.plants.length === 0);
}
const apart = (id: string): number | undefined => flowers.find((f) => f.id === id)?.apart;
for (const id of new Set([...HOME.beds, ...HOME.wild].flatMap((b) => b.with ?? [])))
  must(`${id}, which stands in a bed at first, is in the book`, !!apart(id));
must('flowers stand in the beds when you first come', firstPlants(HOME.beds, apart).length > 40);
must('a clump has as many spots as asked for', clump([0, 0], 0.2, 6, 1).length === 6);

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
