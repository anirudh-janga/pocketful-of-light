import { Curtain, freeOnLeaving, travel } from '../maps/curtain.ts';
import { Traveler } from '../people/traveler.ts';
import { DATA } from '../village/data.js';
import { Garden } from './garden.ts';
import { HOME } from './home.ts';
import { hourInWords } from './hour.ts';
// The page of the garden behind the house: brings everything in behind the curtain, and then lets time run.
const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const ROOM = { page: './home.html', title: 'Your home', words: 'Somebody left the fire on for you' };
const VILLAGE = { page: './village.html#home', title: 'Lantern Halt', words: 'Down the path and over the rails' };

async function begin(): Promise<void> {
  Curtain.share(0);
  const view = byId<HTMLCanvasElement>('view');
  const gl = view.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL2');
  freeOnLeaving(gl);
  await Traveler.ready;
  const garden = await Garden.bring({
    gl,
    view,
    place: HOME,
    inside: () => travel(ROOM),
    people: DATA.people,
    hear: Curtain.share.bind(Curtain),
    folders: { garden: 'art/home-garden', people: 'art/lantern-halt/people', sound: 'sound' },
  });
  Object.assign(globalThis, { garden });

  const leave = (): void => {
    garden.keep();
    travel(VILLAGE);
  };
  byId('leave').addEventListener('click', leave);
  byId('inside').addEventListener('click', () => garden.goIn());
  const sound = byId('sound');
  const pressed = (): void => sound.setAttribute('aria-pressed', String(!garden.sound.quiet));
  sound.addEventListener('click', () => {
    garden.sound.hush(!garden.sound.quiet);
    pressed();
  });
  pressed();
  const day = byId<HTMLInputElement>('day');
  day.addEventListener('input', () => {
    garden.hour = Number(day.value) / 60;
  });

  let last = 0;
  let shown = '';
  const frame = (t: number): void => {
    requestAnimationFrame(frame);
    garden.sight.pace((t - last) / 1000);
    garden.live(Math.min(0.05, (t - last) / 1000));
    last = t;
    garden.draw();
    const words = hourInWords(garden.hour);
    if (words === shown) return;
    shown = words;
    byId('hour').textContent = words;
    if (document.activeElement !== day) day.value = String(Math.floor(garden.hour * 60));
  };
  garden.draw();
  Curtain.open();
  requestAnimationFrame((t) => {
    last = t;
    frame(t);
  });
}

begin().catch((e: unknown) => {
  console.error(e);
  Curtain.trouble('The garden did not load. Check your connection, and try once more.');
});
