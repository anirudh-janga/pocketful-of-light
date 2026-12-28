import { Store } from './detail/store.ts';
import { Pace } from './draw/pace.ts';
import { View } from './draw/view.ts';
import { Gate } from './core/registry.ts';
import { firnmere } from './map/firnmere.ts';
import { Land } from './map/land.ts';
import { Album } from './player/album.ts';
import { Hands } from './player/hands.ts';
import { Photographer } from './player/photographer.ts';
import { smaller, takePhoto, toFile } from './player/photo.ts';
import { showAlbum, showGate } from './page/sheets.ts';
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
  await new Promise((r) => setTimeout(r, 30)); // let the words be seen first
  const land = new Land(firnmere);
  const { at, look } = firnmere.views[0];
  const keeper = localStorage;
  const state = restore(fresh(at[0], at[1], Math.atan2(at[0] - look[0], at[1] - look[1])), keeper);
  const world = new World(land, things(), new Gate(ADMITTED), state).build();
  const store = new Store();
  const canvas = $<HTMLCanvasElement>('view');
  const view = new View(canvas, world, store);
  const you = new Photographer(world);
  state.time = opening(land.railway.length);
  you.board(); // every visit begins by the window
  const album = new Album();
  await album.open();
  const speaker = new Speaker();
  const pace = new Pace(view);

  let hush = 0;
  const say = (text: string): void => {
    $('say').textContent = text;
    clearTimeout(hush);
    hush = window.setTimeout(() => ($('say').textContent = ''), 5000);
  };
  let busy = false;
  const photo = async (): Promise<void> => {
    if (busy) return;
    busy = $<HTMLButtonElement>('shutter').disabled = true;
    $('flash').classList.remove('go');
    void $('flash').offsetWidth;
    $('flash').classList.add('go');
    try {
      const big = await takePhoto(view, you.camera);
      const seen = [...view.crowd.seen];
      const picture = {
        id: Date.now(), blob: await toFile(big), thumb: await toFile(smaller(big), 0.85),
        title: firnmere.name, light: `${clock(state.hour)}, ${SEASONS[state.season].toLowerCase()}`, with: seen,
      };
      await album.add(picture);
      world.life.tell('picture', { world, things: seen });
      say(album.safe ? 'In your album.' : 'Taken. Open the album to save it: this browser will not keep it.');
    } catch (e) {
      console.error(e);
      say('That picture did not come out. Try once more.');
    } finally {
      busy = $<HTMLButtonElement>('shutter').disabled = false;
    }
  };
  const orders = {
    look: (dx: number, dy: number) => you.look(dx, dy), zoom: (by: number) => you.zoomBy(by), photo: () => void photo(),
    act: () => you.offer()?.act(), way: () => you.nextWay(),
    hour: () => turnTo(state, HOURS.find((h) => h > state.hour + 0.2) ?? HOURS[0]),
    season: () => { state.season = ((state.season + 1) % 4) as Season; },
    album: () => { hands.letGo(); void showAlbum(album); },
    sound: () => { $('sound').textContent = speaker.toggle() ? 'Sound on' : 'Sound off'; },
  };
  const hands = new Hands(canvas, orders);
  for (const id of ['hour', 'season', 'sound', 'album', 'act', 'way'] as const) $(id).onclick = orders[id];
  $('shutter').onclick = orders.photo;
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
  Object.assign(globalThis, { demo: { world, view, you, store, frame, album, pace, photo } });
  let last = performance.now();
  let shown = 0;
  const still = asked.has('still');
  const tick = (now: number): void => {
    const gone = (now - last) / 1000;
    last = now;
    if (!busy) {
      frame(Math.min(0.1, gone));
      if (!document.hidden) pace.learn(gone);
      if (now - shown > 200) {
        shown = now;
        words();
      }
    }
    if (!still) requestAnimationFrame(tick);
  };
  frame(0.01);
  await view.settled();
  tick(performance.now());
  document.body.classList.add('ready');
  canvas.focus();
  if (matchMedia('(pointer: fine)').matches) say('Click once to look round with the mouse. Esc gives it back.');
}

export const clock = (hour: number): string => {
  const m = Math.floor((hour * 60) / 10) * 10;
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

begin().catch((e: unknown) => {
  console.error(e);
  $('wait').textContent = 'The valley could not be drawn. It needs a browser with WebGL 2; try reloading the page.';
});
