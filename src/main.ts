import { Store } from './detail/store.ts';
import { Pace } from './draw/pace.ts';
import { View } from './draw/view.ts';
import { Gate } from './core/registry.ts';
import { firnmere } from './map/firnmere.ts';
import { Land } from './map/land.ts';
import { Explorer } from './player/explorer.ts';
import { Hands } from './player/hands.ts';
import { keepForNextTime } from './page/keep.ts';
import { showGate } from './page/sheets.ts';
import * as desk from './sound/desk.ts';
import { mixOf } from './sound/mix.ts';
import { Speaker } from './sound/speaker.ts';
import { things } from './things/index.ts';
import { ADMITTED } from './world/admitted.ts';
import { fresh, restore, save, SEASONS, turnTo } from './world/state.ts';
import type { Season } from './world/state.ts';
import { opening } from './world/timetable.ts';
import { World } from './world/world.ts';
// Puts the parts together and runs the clock. Nothing is decided here.
const $ = <T extends HTMLElement>(id: string): T => document.querySelector<T>(`#${id}`)!;
const HOURS = [5.6, 9.2, 13, 18.9, 22.5];
const asked = new URLSearchParams(location.search);

async function begin(): Promise<void> {
  const store = new Store(); // the makers get ready on threads of their own while the land is worked out here
  await new Promise((r) => setTimeout(r, 30)); // let the words be seen first
  const land = new Land(firnmere);
  const { at, look } = firnmere.views[0];
  const keeper = localStorage;
  const state = restore(fresh(at[0], at[1], Math.atan2(at[0] - look[0], at[1] - look[1])), keeper);
  const world = new World(land, things(), new Gate(ADMITTED), state).build();
  const canvas = $<HTMLCanvasElement>('view');
  const view = new View(canvas, world, store);
  const you = new Explorer(world);
  state.time = opening(land.railway.length);
  you.board(); // every visit begins by the window
  const speaker = new Speaker();
  const pace = new Pace(view);

  let hush = 0;
  const say = (text: string): void => {
    $('say').textContent = text;
    clearTimeout(hush);
    hush = window.setTimeout(() => ($('say').textContent = ''), 5000);
  };
  const orders = {
    look: (dx: number, dy: number) => you.look(dx, dy), zoom: (by: number) => you.zoomBy(by),
    tap: (x: number, y: number) => you.tap(x, y),
    act: () => you.offer()?.act(), way: () => you.nextWay(),
    hour: () => turnTo(state, HOURS.find((h) => h > state.hour + 0.2) ?? HOURS[0]),
    season: () => { state.season = ((state.season + 1) % 4) as Season; },
    sound: () => { $('sound').textContent = speaker.toggle() ? 'Sound on' : 'Sound off'; },
  };
  const hands = new Hands(canvas, { walk: $('walk'), gaze: $('gaze') }, orders);
  for (const id of ['hour', 'season', 'sound', 'act', 'way'] as const) $(id).onclick = orders[id];
  // for whoever is working on the game: ?gate in the address shows what is let in to the world
  $('gate').hidden = !asked.has('gate');
  $('gate').onclick = () => showGate(world);
  $('shut').onclick = () => $<HTMLDialogElement>('sheet').close();
  $('sound').textContent = speaker.on ? 'Sound on' : 'Sound off';
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => speaker.start());
  for (const moment of ['admitted', 'removed'] as const) {
    world.life.register(`page-${moment}`, { [moment]: () => { you.paths.learn(world); view.relay(); } });
  }
  addEventListener('pagehide', () => save(state, keeper));
  setInterval(() => save(state, keeper), 10000);

  const words = (): void => {
    const offer = you.offer();
    $('act').hidden = !offer;
    if (offer) $('act').textContent = `${offer.text} (E)`;
    document.body.classList.toggle('afoot', !state.you.aboard);
    $('way').hidden = !state.you.aboard && you.way === 'eyes';
    $('hour').textContent = clock(state.hour);
    $('season').textContent = SEASONS[state.season];
  };
  const frame = (dt: number): void => {
    const size = pace.size();
    if (canvas.width !== size.w || canvas.height !== size.h) view.renderer.setSize(size.w, size.h, false);
    you.step(dt, hands.wishes(dt));
    world.step(dt, [state.you.x, state.you.z]);
    const cam = you.aim(size.w / size.h);
    view.draw(cam, dt, size);
    const { x, y, z } = cam.position;
    speaker.update({
      hour: state.hour, stars: view.sky.now.star, toLake: Math.max(0, firnmere.lake(x, z)), toStream: land.gap(land.toWater, x, z),
      high: y, time: state.time, winter: state.season === 3 ? 1 : 0, ice: view.year.ice, inside: state.you.aboard && you.way === 'eyes',
    }, dt);
  };
  Object.assign(globalThis, { demo: { world, view, you, store, frame, pace, orders, sound: { ...desk, mixOf } } });
  let last = performance.now();
  let shown = 0;
  const still = asked.has('still');
  const tick = (now: number): void => {
    const gone = (now - last) / 1000;
    last = now;
    frame(Math.min(0.1, gone));
    if (!document.hidden) pace.learn(gone);
    if (now - shown > 200) {
      shown = now;
      words();
    }
    if (!still) requestAnimationFrame(tick);
  };
  frame(0.01);
  await view.settled();
  tick(performance.now());
  document.body.classList.add('ready');
  if (import.meta.env.PROD && !still) void keepForNextTime();
  canvas.focus();
  if (!document.body.classList.contains('touch')) say('Drag to look round.');
}

export const clock = (hour: number): string => {
  const m = Math.floor((hour * 60) / 10) * 10;
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

begin().catch((e: unknown) => {
  console.error(e);
  $('wait').textContent = 'The valley could not be drawn. It needs a browser with WebGL 2; try reloading the page.';
});
