import { Store } from './detail/store.ts';
import { Pace } from './draw/pace.ts';
import { View } from './draw/view.ts';
import { Gate } from './core/registry.ts';
import { firnmere } from './map/firnmere.ts';
import { Land } from './map/land.ts';
import type { MapPage } from './atlas/page.ts';
import { Explorer } from './player/explorer.ts';
import { Hands } from './player/hands.ts';
import { riding } from './player/riding.ts';
import { keepForNextTime } from './page/keep.ts';
import { showGate } from './page/sheets.ts';
import { Tag } from './page/tag.ts';
import { Speaker } from './sound/speaker.ts';
import { yearOf } from './sound/year.ts';
import { things } from './things/index.ts';
import { ADMITTED } from './world/admitted.ts';
import { announced } from './world/journey.ts';
import { fresh, restore, save } from './world/state.ts';
import { opening } from './world/timetable.ts';
import { warmth } from './world/weather.ts';
import { World, callerOf } from './world/world.ts';
// Puts the parts together and runs the clock. Nothing is decided here.
const $ = <T extends HTMLElement>(id: string): T => document.querySelector<T>(`#${id}`)!;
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
  const trying = asked.has('trial'); // what each part of a frame costs, always from the same spot
  if (trying) Object.assign(state.you, { aboard: false, x: at[0], z: at[1], turn: Math.atan2(at[0] - look[0], at[1] - look[1]), pitch: -0.1 });
  const you = new Explorer(world);
  state.time = opening(land.railway);
  if (!trying) you.board(); // every visit begins by the window
  const speaker = new Speaker(land.streams, firnmere.lake, () => world.treetops(), () => world.callers(view.year));
  world.life.register('page-voices', { used: ({ being }) => speaker.used(callerOf(being)) });
  const pace = new Pace(view, keeper);
  const trial = trying ? new (await import('./draw/trial.ts')).Trial(view, (text) => ($('pace').textContent = text)) : null;

  let map: MapPage | null = null;
  const openMap = async (): Promise<void> => {
    const { MapPage } = await import('./atlas/page.ts'); // fetched when it is first wanted
    map ??= new MapPage($<HTMLDialogElement>('map'), world);
    if (!map.open) map.show();
  };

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
    hour: () => world.grant('hour'),
    season: () => world.grant('season'),
    sound: () => world.grant('sound'),
    map: () => void openMap(),
  };
  const hands = new Hands(canvas, { walk: $('walk'), gaze: $('gaze') }, orders);
  $('act').onclick = orders.act;
  $('open').onclick = orders.map;
  $<HTMLDialogElement>('map').onclose = () => canvas.focus();
  // for whoever is working on the game: ?gate in the address shows what is let in to the world
  $('gate').hidden = !asked.has('gate');
  $('pace').hidden = !asked.has('pace') && !trying; // and ?pace, how smoothly it runs
  $('gate').onclick = () => showGate(world);
  $('shut').onclick = () => $<HTMLDialogElement>('sheet').close();
  speaker.listen(state.sound);
  world.life.register('page-sound', { granted({ wish }) {
    if (wish !== 'sound') return;
    speaker.listen(state.sound); // at once: a browser starts sound only while you press something
    say(state.sound ? 'The valley sings.' : 'The valley is hushed.');
  } });
  world.life.register('page-map', { granted: ({ wish }) => { if (wish === 'map') void openMap(); } });
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => speaker.start());
  for (const moment of ['admitted', 'removed'] as const) {
    world.life.register(`page-${moment}`, { [moment]: () => { you.paths.learn(world); view.relay(); } });
  }
  addEventListener('pagehide', () => save(state, keeper));
  setInterval(() => save(state, keeper), 10000);

  const tag = new Tag($('act'));
  let news = '';
  const words = (): void => {
    const now = announced(world);
    if (now && now !== news) say(now);
    news = now;
    document.body.classList.toggle('afoot', !state.you.aboard);
  };
  /** You and the world go on, with nothing drawn. */
  const live = (dt: number): void => {
    you.step(dt, hands.wishes(dt));
    world.step(dt, [state.you.x, state.you.z]);
  };
  const frame = (dt: number): void => {
    const size = pace.size(trial?.less);
    if (canvas.width !== size.w || canvas.height !== size.h) view.renderer.setSize(size.w, size.h, false);
    live(dt);
    const cam = you.aim(size.w / size.h);
    view.riding = state.you.aboard;
    view.inside = state.you.aboard && you.way === 'eyes';
    if (map?.open) map.draw(performance.now()); // it covers the valley, which rests its picture meanwhile
    else if (trial?.draws ?? true) view.draw(cam, dt, size);
    tag.show(you.offer(), (spot) => you.onPicture(spot));
    const { x, y: high, z } = cam.position;
    const way = cam.matrixWorld.elements;
    speaker.update({ x, z, high, ahead: [-way[8], -way[10]] }, {
      hour: state.hour, stars: view.sky.now.star, time: state.time,
      year: yearOf(state.season, warmth(state.season, state.day + state.hour / 24), view.year.ice),
      inside: view.inside, still: you.still, train: riding(world, view.inside),
    }, dt);
  };
  Object.assign(globalThis, { demo: { world, view, you, store, live, frame, pace, orders, speaker, riding } });
  let last = performance.now();
  let shown = 0;
  let worked = 0;
  const still = asked.has('still');
  const tick = (now: number): void => {
    const gone = (now - last) / 1000;
    last = now;
    const from = performance.now();
    if (!document.hidden && !map?.open && !trial) pace.learn(gone, worked); // how the frame before this one went
    frame(Math.min(0.1, gone));
    worked = (performance.now() - from) / 1000;
    trial?.learn(gone, worked);
    if (now - shown > 200) {
      shown = now;
      words();
      const told = asked.has('pace') ? pace.say() : '';
      if (told && told !== $('pace').textContent) $('pace').textContent = told; // or writing it would itself hold up the picture
    }
    if (!still) requestAnimationFrame(tick);
  };
  frame(0.01);
  await view.settled();
  last = performance.now(); // the wait does not count, or the train would start with a leap
  tick(last);
  document.body.classList.add('ready');
  if (import.meta.env.PROD && !still) void keepForNextTime();
  canvas.focus();
  if (!document.body.classList.contains('touch')) say('Drag to look round.');
}

begin().catch((e: unknown) => {
  console.error(e);
  $('wait').textContent = 'The valley could not be drawn. It needs a browser with WebGL 2; try reloading the page.';
});
