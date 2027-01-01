import { makeDoors } from '../game/village/doors.js';
import { between, must } from './say.ts';
// The doors of the village: nobody is in a doorway before its door is open, and it shuts behind them.
const house = (x: number, y: number, r: number, s = 1): { x: number; y: number; r: number; s: number } => ({ x, y, r, s });
const { DOORS, atDoor, ofDoor, through, shutFor, swing } = makeDoors({
  bake: { ...house(-9, -4, .3, 1.1), door: -.9 }, mill: house(8, -11, -.2), cottage: house(0, -12, .35, 1.15), station: house(0, 11, 0), own: house(9, 9, -.3, 1.15),
});
const [shop] = DOORS;
for (const d of DOORS) {
  const at = atDoor(d, .2, -.7), [x, y] = ofDoor(d, at.x, at.y);
  between('a place at a door and back again', Math.hypot(x - .2, y + .7), 0, 1e-9);
}

// someone walks in, past the middle of the room, and stays
const from = atDoor(shop, .5, -2), to = atDoor(shop, .3, 1.5);
const way = through([[to.x, to.y]], from.x, from.y);
must('the way in leads through the middle of the doorway', way.length === 3 && way.slice(0, 2).every((p) => Math.abs(ofDoor(shop, ...p)[0]) < 1e-9));
const guest = { ...from, hidden: false, fade: 0, way };
const player = { ...atDoor(shop, 0, -9), ride: false, step: 0, way: [] };
const heard: string[] = [];
let [crossed, widest, waited] = [-1, 0, 0];
for (let t = 0; t < 8 * 30; t++) {
  const next = guest.way[0];
  if (next) {
    const l = Math.hypot(next[0] - guest.x, next[1] - guest.y), k = Math.min(1, 1.2 / 30 / l);
    const [x, y] = [guest.x + (next[0] - guest.x) * k, guest.y + (next[1] - guest.y) * k];
    if (l < .05) guest.way.shift();
    else if (shutFor(guest.x, guest.y, x, y)) waited++;
    else {
      if (ofDoor(shop, guest.x, guest.y)[1] < 0 && ofDoor(shop, x, y)[1] >= 0) crossed = shop.open;
      [guest.x, guest.y] = [x, y];
    }
  }
  swing(1 / 30, [guest], player, (_door: unknown, loud: number) => heard.push(loud > .2 ? 'shut' : 'open'));
  widest = Math.max(widest, shop.open);
}
must('they come all the way in', ofDoor(shop, guest.x, guest.y)[1] > 1.4);
between('the door is open as they cross', crossed, .62, 1.02);
between('nobody waits long at a door', waited, 0, 20);
between('it swings no further than it can', widest, .9, 1.02);
must('it shuts behind them, with one sound each way', shop.open === 0 && heard.join() === 'open,shut', heard.join());
must('the other doors stay shut', DOORS.slice(1).every((d) => d.open === 0));

// the traveler's own door minds only the traveler, and only when they mean to go in
const own = DOORS[4];
const stands = { ...atDoor(own, 0, -.6), ride: false, step: 0, way: null, goingIn: false };
for (let t = 0; t < 30; t++) swing(1 / 30, [], stands, () => {});
must('your own door stays shut as you pass', own.open === 0);
stands.goingIn = true;
for (let t = 0; t < 30; t++) swing(1 / 30, [], stands, () => {});
between('and opens when you mean to go in', own.open, .9, 1.02);
