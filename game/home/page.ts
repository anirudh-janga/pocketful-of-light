import { Curtain, freeOnLeaving, travel } from '../maps/curtain.ts';
import { Traveler } from '../people/traveler.ts';
import { DATA } from '../village/data.js';
import { Indoors } from './indoors.ts';
// The page of the traveler's own room.
const DOORS = {
  garden: { page: './garden.html', title: 'Your garden', words: 'The grass is still wet from the morning' },
  village: { page: './village.html#home', title: 'Lantern Halt', words: 'Down the path and over the rails' },
};
const byId = (id: string): HTMLElement => document.getElementById(id)!;

async function begin(): Promise<void> {
  Curtain.share(0);
  const view = byId('view') as HTMLCanvasElement;
  const gl = view.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL2');
  freeOnLeaving(gl);
  await Traveler.ready;
  const home = await Indoors.bring({
    gl,
    view,
    people: DATA.people,
    hear: (share) => Curtain.share(share),
    out: (to) => travel(DOORS[to]),
    folders: { room: 'art/home-garden/room', people: 'art/lantern-halt/people', sound: 'sound' },
  });
  Object.assign(globalThis, { home });
  for (const to of ['garden', 'village'] as const) byId(to).addEventListener('click', () => home.leave(to));
  byId('who').addEventListener('click', () => void Traveler.choose());
  Traveler.on(() => void home.parts.me.dressed());
  addEventListener('pointerdown', () => home.sound.wake(), { capture: true });
  let last = 0;
  const frame = (t: number): void => {
    requestAnimationFrame(frame);
    home.sight.pace((t - last) / 1000);
    home.live(Math.min(0.05, (t - last) / 1000));
    last = t;
    home.draw();
  };
  home.draw();
  Curtain.open();
  requestAnimationFrame((t) => {
    last = t;
    frame(t);
  });
}

begin().catch((e: unknown) => {
  console.error(e);
  Curtain.trouble('The room did not load. Check your connection, and try once more.');
});
