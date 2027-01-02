import './page.css';
import { pictures, portrait } from './drawn.ts';
import { handle } from './hands.ts';
import { likenessOf } from './likeness.ts';
import { find, GROUPS, isDrawn, itemOf, ITEMS, JUMPS, onWater } from './list.ts';
import type { Drawn, Item } from './list.ts';
import { leaned, LIGHTS, nearer, readAddress, spot, whole, writeAddress } from './look.ts';
import type { Box, Eye } from './look.ts';
import { MOODS } from './person.ts';
import { makeStage } from './stage.ts';
import type { Stage } from './stage.ts';
// The catalogue: pick a thing, turn it round, lean in. The address keeps what is shown: #bakery/lamplight
const $ = <T extends HTMLElement>(id: string): T => document.querySelector<T>(`#${id}`)!;
const view = $<HTMLCanvasElement>('view');
const still = new URLSearchParams(location.search).has('still'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const CLOSE = [['Whole', 0], ['Near', 3], ['Close up', .6]] as const;
const HINT = 'Tap a spot to lean in', LOST = 'This one did not arrive. Check the connection, then pick it again.';

let item: Item = itemOf(''), look = 0, box: Box = { low: [-1, -1, 0], high: [1, 1, 2] };
let eye: Eye = whole(box, 0, 1), goal: Eye | null = null, sharp = 1, dirty = true, hinted = false, here = false;
const shape = (): number => view.clientWidth / Math.max(1, view.clientHeight);
/** The whole of it, in the part of the picture that the name leaves free. */
const first = (): Eye => {
  const under = $('name').getBoundingClientRect().bottom - view.getBoundingClientRect().top;
  return whole(box, item.from ?? 0, shape(), Math.min(.4, innerWidth > 760 ? .05 : Math.max(0, under / Math.max(1, view.clientHeight) + .02)));
};
const word = (text: string): void => { $('word').textContent = text; };

function row(id: string, names: readonly string[], now: number, pick: (k: number) => void): void {
  $(id).replaceChildren(...names.map((name, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    b.setAttribute('aria-pressed', String(k === now));
    b.onclick = () => { pick(k); mark(id, k); };
    return b;
  }));
}
const mark = (id: string, now: number): void => [...$(id).children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === now)));
const thumb = (i: Item): string => portrait(i.made) ?? `art/catalogue/thumbs/${i.id}.webp`;

function shelves(words: string): void {
  const found = find(words);
  $('none').hidden = found.length > 0;
  $('shelves').replaceChildren(...GROUPS.filter((g) => found.some((i) => i.group === g)).flatMap((g) => {
    const head = document.createElement('h3'), shelf = document.createElement('div');
    head.textContent = g;
    head.dataset.group = g;
    shelf.className = /^Flowers|^To set up/.test(g) ? 'shelf flowers' : 'shelf';
    shelf.append(...found.filter((i) => i.group === g).map((i) => {
      const a = document.createElement('a'), img = document.createElement('img');
      a.href = writeAddress({ id: i.id, light: 'day', look: 0 });
      Object.assign(img, { src: thumb(i), alt: '', loading: 'lazy', width: 100, height: 100 });
      a.append(img, i.name);
      a.onclick = (e) => { e.preventDefault(); list(false); go(i.id); };
      if (i === item) a.setAttribute('aria-current', 'true');
      return a;
    }));
    return [head, shelf];
  }));
}
function jump(to: string): void {
  const search = $<HTMLInputElement>('search');
  if (search.value) { search.value = ''; shelves(''); }
  $('shelves').querySelector(`[data-group="${CSS.escape(to)}"]`)?.scrollIntoView({ block: 'start', behavior: 'instant' });
}
function list(open: boolean): void {
  document.body.classList.toggle('listing', open);
  $('all').setAttribute('aria-expanded', String(open));
  if (open) $('shut').focus();
}

const address = (): string => writeAddress({ id: item.id, light: stage.state.light.id, look });
function go(id: string): void {
  history.pushState(null, '', writeAddress({ id, light: stage.state.light.id, look: 0 }));
  void open();
}
let asked = 0, beside = false;
/** Photographs of the real thing stand next to ours when asked for, and after what is only painted. */
async function compare(): Promise<void> {
  const mine = asked, flat = isDrawn(item.made), some = likenessOf(item.id).length > 0, on = some && !flat && beside;
  $('real').hidden = !some || flat;
  $('real').setAttribute('aria-pressed', String(on));
  document.body.classList.toggle('beside', on);
  $('photos').replaceChildren();
  if (!some || (!flat && !on)) return;
  const all = (await import('./photos.ts')).photographs(item.id);
  if (mine !== asked) return;
  if (flat) $('drawn').append(...all);
  else { $('photos').replaceChildren(...all); $('photos').scrollTo(0, 0); }
}
/** Shows what has no model as it was painted, over the meadow. */
async function lay(made: Drawn, mine: number): Promise<void> {
  word('Fetching the pictures');
  try {
    const all = await pictures(made, () => still || calm.matches);
    if (mine !== asked) return;
    $('drawn').replaceChildren(...all);
    $('drawn').scrollTop = 0;
    word('');
    await compare();
    here = mine === asked;
  } catch (e) {
    console.error(e);
    if (mine === asked) word(LOST);
  }
}
/** Shows what the address names. */
async function open(): Promise<void> {
  const to = readAddress(location.hash), next = itemOf(to.id), other = next !== item || !here;
  item = next;
  look = to.look < (item.looks?.length ?? 0) ? to.look : 0;
  stage.state.light = LIGHTS.find((l) => l.id === to.light)!;
  if (other) stage.state.mood = MOODS[0];
  document.title = `${item.name} · Catalog · Pocketful of Light`;
  $('name').querySelector('h1')!.textContent = item.name;
  $('about').textContent = item.about;
  $('left').textContent = item.left ?? '';
  const looks = item.looks ?? [];
  row('looks', looks.length > 1 ? looks.map((l) => l.name) : [], look, (k) => { look = k; history.replaceState(null, '', address()); void open(); });
  row('moods', item.made.as === 'person' ? MOODS : [], MOODS.indexOf(stage.state.mood), (k) => { stage.state.mood = MOODS[k]; dirty = true; });
  mark('lights', LIGHTS.indexOf(stage.state.light));
  $('cost').textContent = '\u00a0'; // its line stays, so that the picture keeps its size
  shelves($<HTMLInputElement>('search').value);
  here = false;
  const mine = ++asked;
  document.body.classList.toggle('flat', isDrawn(item.made));
  $('drawn').replaceChildren();
  $('drawn').classList.toggle('pond', onWater(item.made));
  if (isDrawn(item.made)) {
    document.body.classList.remove('beside');
    return lay(item.made, mine);
  }
  void compare();
  word(`Fetching the ${item.made.as === 'person' ? 'drawings' : 'model'}`);
  if (other) eye = first();
  try {
    const shown = await stage.show(item, looks[look], eye);
    if (!shown || mine !== asked) return;
    box = shown.box;
    if (other) { eye = first(); goal = null; mark('far', 0); }
    $('cost').textContent = item.made.as === 'person' ? 'Drawn from up to 25 sides'
      : `${(Math.round(shown.triangles / 100) * 100).toLocaleString('en')} triangles, ${(shown.bytes / 1e6).toFixed(1)} MB`;
    word(hinted ? '' : HINT);
    here = dirty = true;
  } catch (e) {
    console.error(e);
    if (mine === asked) word(LOST);
  }
}

function glide(to: Eye): void {
  if (still || calm.matches) { eye = to; goal = null; } else goal = to;
  dirty = true;
}
function lean(x: number, y: number, far: number, round = 0): boolean {
  const deep = stage.deep(x, y, round);
  if (deep === null) return false;
  hinted = true;
  word('');
  glide(leaned(eye, spot(eye, x, y, deep, shape()), far));
  return true;
}
function close(k: number): void {
  const far = CLOSE[k][1];
  if (!far) glide(first());
  else if (!lean(0, 0, far, .07)) glide(leaned(eye, eye.at, far));
}

/** Fewer dots when the device cannot keep up, never below half. */
const pace = { at: 0, sum: 0, n: 0 };
function measure(now: number): void {
  const took = now - pace.at;
  pace.at = now;
  if (still || took > 200) return;
  pace.sum += took;
  if (++pace.n < 40) return;
  if (pace.sum / pace.n > 24 && sharp > .5) sharp = Math.max(.5, sharp * .85);
  pace.sum = pace.n = 0;
}
function size(): void {
  const k = Math.min(devicePixelRatio, 2) * sharp, w = Math.max(1, Math.round(view.clientWidth * k)), h = Math.max(1, Math.round(view.clientHeight * k));
  if (view.width !== w || view.height !== h) { view.width = w; view.height = h; dirty = true; }
}
let last = 0;
function frame(now: number): void {
  const dt = Math.min(.05, (now - last) / 1000), rolling = !!item.looks?.[look]?.rolling;
  last = now;
  size();
  if (goal) {
    const k = 1 - Math.exp(-dt * 7);
    eye = {
      at: [0, 1, 2].map((i) => eye.at[i] + (goal!.at[i] - eye.at[i]) * k) as unknown as Eye['at'],
      far: eye.far * (goal.far / eye.far) ** k, yaw: eye.yaw + (goal.yaw - eye.yaw) * k, pitch: eye.pitch + (goal.pitch - eye.pitch) * k,
    };
    if (Math.abs(Math.log(goal.far / eye.far)) < .002 && Math.hypot(...goal.at.map((v, i) => v - eye.at[i])) < .002) goal = null;
  }
  if (rolling) stage.state.rolled += dt * .9;
  // grass and leaves move in the wind, unless calm was asked for
  const wind = !calm.matches;
  if (wind) stage.state.time += dt;
  if (here && !isDrawn(item.made) && (wind || rolling || goal || dirty || stage.changed())) { dirty = false; stage.draw(eye); measure(now); }
  requestAnimationFrame(frame);
}

let stage: Stage;
try {
  word('Setting the scene');
  stage = await makeStage(view);
  row('lights', LIGHTS.map((l) => l.name), 0, (k) => { stage.state.light = LIGHTS[k]; history.replaceState(null, '', address()); dirty = true; });
  row('far', CLOSE.map(([name]) => name), 0, close);
  handle(view, {
    get: () => goal ?? eye,
    set: (e) => { eye = e; goal = null; dirty = true; mark('far', -1); },
    tap: (x, y) => { if (here && lean(x, y, Math.max(.6, Math.min(eye.far * .45, 3)))) mark('far', -1); },
  });
  $('jumps').append(...JUMPS.map(([name, to]) => Object.assign(document.createElement('button'), { type: 'button', textContent: name, onclick: () => jump(to) })));
  $('real').onclick = () => { beside = !beside; void compare(); size(); glide(first()); mark('far', 0); };
  $('all').onclick = () => list(true);
  $('shut').onclick = () => { list(false); $('all').focus(); };
  $('search').oninput = (e) => shelves((e.target as HTMLInputElement).value);
  addEventListener('popstate', () => void open());
  addEventListener('hashchange', () => void open());
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') list(false);
    if (e.target instanceof HTMLInputElement) return;
    if (e.key === '+' || e.key === '=') eye = nearer(eye, .85);
    else if (e.key === '-') eye = nearer(eye, 1 / .85);
    else return;
    goal = null;
    dirty = true;
  });
  // for the checks, and for the command that takes the small pictures
  Object.assign(globalThis, { catalogue: {
    stage, open, close, lean, all: ITEMS,
    get item() { return item; },
    get here() { return here && (isDrawn(item.made) || stage.whole(eye)); },
    get eye() { return eye; },
    set eye(e: Eye) { eye = e; },
    draw: () => { size(); stage.draw(eye); },
  } });
  await open();
  if (!still) requestAnimationFrame(frame);
} catch (e) {
  console.error(e);
  word(e instanceof Error && e.message.includes('3D') ? e.message : 'The catalog did not arrive. Check the connection, then load the page again.');
}
