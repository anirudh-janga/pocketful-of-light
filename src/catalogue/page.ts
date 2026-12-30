import { SEASONS } from '../world/state.ts';
import { ENTRIES, GROUPS } from './entries.ts';
import type { Act, Entry } from './entry.ts';
import { shapes } from './crowded.ts';
import { GROUNDS } from './ground.ts';
import { handle } from './hands.ts';
import { LIKENESS, likenessOf } from './likeness.ts';
import { showPhotos } from './photos.ts';
import { lightOldLamps, moved } from './sketches.ts';
import { Stage } from './stage.ts';
// The catalogue page: a list to choose from, and the buttons and keys that turn, move and
// light whatever is chosen. The address keeps the choice: #fox/0/night/winter/watch
// Photographs of the real thing stand beside it, unless you put them away (alone).
const $ = <T extends HTMLElement>(id: string): T => document.querySelector<T>(`#${id}`)!;
const HOURS = [['Morning', 6.6], ['Day', 11], ['Evening', 18.6], ['Night', 22]] as const;
const DETAIL = ['By size', 'Roughest', 'Rough', 'Fine', 'Finest'] as const;
const STANDS = {
  world: 'In the open world.', drawing: 'Drawn in detail, and not let in to the world yet.', sketch: 'A sketch, waiting to be drawn in detail.',
} as const;
const low = (s: string): string => s.toLowerCase();

const stage = new Stage($<HTMLCanvasElement>('view'));
stage.sky.onLamp = lightOldLamps;
const now: { entry: Entry; look: number; light: number | null; season: number; act: string; detail: number; photos: boolean; ground: string } = {
  entry: ENTRIES[0], look: 0, light: null, season: 1, act: '', detail: 0, photos: true, ground: '',
};
const rows = new Map<string, { row: HTMLButtonElement; box: HTMLDetailsElement; words: string }>();

function button(text: string, press: () => void, more: Partial<HTMLButtonElement> = {}): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.addEventListener('click', press);
  return Object.assign(b, more);
}
const press = (id: string, k: number): void =>
  [...$(id).children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));

// ---- the list
function shelve(group: (typeof GROUPS)[number]): HTMLDetailsElement {
  const box = document.createElement('details');
  const head = document.createElement('summary');
  head.textContent = `${group.name} (${group.entries.length})`;
  box.append(head);
  let shelf: string | undefined;
  for (const e of group.entries) {
    if (e.shelf !== shelf) {
      shelf = e.shelf;
      box.append(Object.assign(document.createElement('h3'), { textContent: shelf ?? '' }));
    }
    const row = button(e.name, () => choose(e.id));
    rows.set(e.id, { row, box, words: low(`${e.name} ${e.shelf ?? ''} ${group.name} ${e.stands ?? ''} ${likenessOf(e.id).length ? 'photo' : ''}`) });
    box.append(row);
  }
  return box;
}
function search(): void {
  const words = low($<HTMLInputElement>('search').value.trim());
  const shown = new Set<Element>();
  for (const { row, box, words: about } of rows.values()) {
    row.hidden = !about.includes(words);
    if (!row.hidden) shown.add(box);
  }
  for (const box of $('list').children as Iterable<Element> as Iterable<HTMLDetailsElement>) {
    box.hidden = !shown.has(box);
    box.open = words ? shown.has(box) : box === rows.get(now.entry.id)!.box;
    box.querySelectorAll('h3').forEach((h) => { h.hidden = !!words; });
  }
}

// ---- what is on the stage
/** What it can do, in the look it has now. */
const acts = (): readonly Act[] => stage.made?.acts ?? now.entry.acts ?? [];

function choose(id: string, look = 0, lamp: number | null = null, act?: string): void {
  const entry = ENTRIES.find((e) => e.id === moved(id)) ?? ENTRIES[0];
  const looks = entry.looks ?? [];
  rows.get(now.entry.id)?.row.removeAttribute('aria-current');
  const wanted = entry.acts?.some(([a]) => a === act) ? act! : (entry.acts?.[0]?.[0] ?? '');
  Object.assign(now, { entry, look: looks[look] ? look : 0, light: lamp, act: wanted });
  const { row, box } = rows.get(entry.id)!;
  row.setAttribute('aria-current', 'true');
  box.open = true;
  row.scrollIntoView({ block: 'nearest' });
  $('name').textContent = entry.name;
  $('more').textContent = [entry.stands && STANDS[entry.stands], entry.about].filter(Boolean).join(' ');
  $('looks').replaceChildren(...(looks.length > 1 ? looks.map((name, k) => button(name, () => wear(k))) : []));
  document.body.classList.remove('listing');
  $('menu').setAttribute('aria-expanded', 'false');
  shine();
  wear(now.look);
}
function wear(look: number): void {
  now.look = look;
  compare();
  stage.show(now.entry, look, now.act);
  refine();
  tread(now.ground);
  if (!acts().some(([a]) => a === now.act)) perform(acts()[0]?.[0] ?? '');
  $('acts').replaceChildren(...acts().map(([a, name]) => button(name, () => perform(a))));
  mark();
  press('looks', look);
  const f = (v: number): string => (v < 1 ? `${Math.round(v * 100)} cm` : `${v.toFixed(1)} m`);
  const [long, wide, high] = stage.metres ?? [0, 0, 0];
  const size = [long && `${f(long)} long`, wide && `${f(wide)} wide`, high && `${f(high)} high`].filter(Boolean).join(', ');
  $('about').textContent = [now.entry.group, now.entry.shelf, size].filter(Boolean).join(' · ');
  remember();
}
function perform(act: string): void {
  now.act = act;
  stage.act(act);
  play(true);
  mark();
  remember();
}
const mark = (): void => press('acts', acts().findIndex(([a]) => a === now.act));

function shine(pick?: number): void {
  if (pick !== undefined) now.light = pick;
  const own = HOURS.findIndex(([, h]) => h >= (now.entry.hour ?? 11));
  const k = now.light ?? (own < 0 ? 3 : own);
  stage.hour = now.light === null ? (now.entry.hour ?? 11) : HOURS[k][1];
  press('hours', k);
  if (pick !== undefined) remember();
}
function turnTo(season: number): void {
  now.season = stage.season = season;
  press('seasons', season);
  remember();
}
/** Holds the detail at one level, or lets it go by size. Only for what is made the new way. */
function refine(detail = 0): void {
  now.detail = detail;
  const own = now.entry.id.startsWith('odd-');
  $('detail').hidden = own || !stage.made?.detail;
  if (!own) stage.made?.detail?.(detail || null);
  press('detail', detail);
}

/** Tries it on other ground. Only for what walks; the choice is kept for the next one that does. */
function tread(ground: string): void {
  now.ground = ground;
  $('grounds').hidden = !stage.made?.stand;
  if (stage.made?.stand) stage.stand(ground);
  press('grounds', GROUNDS.findIndex(([id]) => id === ground));
}

/** Puts the photographs beside it, or puts them away. */
function compare(on = now.photos): void {
  now.photos = on;
  const many = showPhotos($('photos'), now.entry.id, now.look);
  $('photos').hidden = !on || !many;
  $('compare').hidden = !many;
  $('compare').setAttribute('aria-pressed', String(on));
  stage.resize();
}
function putAway(): void {
  compare(!now.photos);
  remember();
}

function remember(): void {
  const parts = [now.entry.id, now.look, now.light !== null && low(HOURS[now.light][0]),
    now.season !== 1 && low(SEASONS[now.season]), !now.photos && 'alone', stage.made?.stand && now.ground, now.act];
  history.replaceState(null, '', `#${parts.filter((p) => p || p === 0).join('/')}`);
}
function recall(): void {
  const [id, look, ...more] = decodeURIComponent(location.hash.slice(1)).split('/');
  const k = HOURS.findIndex(([name]) => more.includes(low(name)));
  const s = SEASONS.findIndex((name) => more.includes(low(name)));
  now.photos = !more.includes('alone');
  now.ground = GROUNDS.find(([g]) => g && more.includes(g))?.[0] ?? '';
  choose(id, Number(look) || 0, k < 0 ? null : k, more.at(-1));
  if (s >= 0) turnTo(s);
}
function beside(step: number): void {
  const i = ENTRIES.findIndex((e) => e.id === now.entry.id);
  choose(ENTRIES[(i + step + ENTRIES.length) % ENTRIES.length].id);
}
function play(on = !stage.playing): void {
  stage.playing = on;
  $('play').textContent = on ? 'Pause' : 'Play';
}
function list(): void {
  $('menu').setAttribute('aria-expanded', String(document.body.classList.toggle('listing')));
}

// ---- keys
const TURN: Record<string, readonly [number, number]> = { ArrowLeft: [24, 0], ArrowRight: [-24, 0], ArrowUp: [0, 20], ArrowDown: [0, -20] };
const KEYS: Record<string, () => void> = {
  '+': () => stage.zoom(0.85), '=': () => stage.zoom(0.85), '-': () => stage.zoom(1.18),
  b: () => {
    const all = acts();
    if (all.length) perform(all[(all.findIndex(([a]) => a === now.act) + 1) % all.length][0]);
  },
  y: () => turnTo((now.season + 1) % 4), d: () => refine((now.detail + 1) % DETAIL.length),
  g: () => {
    tread(GROUNDS[(GROUNDS.findIndex(([id]) => id === now.ground) + 1) % GROUNDS.length][0]);
    remember();
  },
  r: () => stage.home(), c: putAway, p: () => play(), '[': () => beside(-1), ']': () => beside(1), l: list,
  1: () => shine(0), 2: () => shine(1), 3: () => shine(2), 4: () => shine(3),
};
addEventListener('keydown', (e) => {
  if (e.target === $('search') || e.ctrlKey || e.metaKey || e.altKey) return;
  const turn = TURN[e.key];
  if (turn && e.shiftKey) stage.pan(...turn);
  else if (turn) stage.orbit(...turn);
  else if (KEYS[low(e.key)]) KEYS[low(e.key)]();
  else return;
  e.preventDefault();
});

$('list').append(...GROUPS.map(shelve));
$('hours').append(...HOURS.map(([name], k) => button(name, () => shine(k), { title: `Key ${k + 1}` })));
$('seasons').append(...SEASONS.map((name, k) => button(name, () => turnTo(k), { title: 'Key Y for the next one' })));
$('detail').append(...DETAIL.map((name, k) => button(name, () => refine(k), { title: 'Key D for the next one' })));
$('grounds').append(...GROUNDS.map(([id, name]) => button(name, () => {
  tread(id);
  remember();
}, { title: 'Key G for the next one' })));
$('total').textContent = `${ENTRIES.length} things`;
$('search').addEventListener('input', search);
const clicks: Record<string, () => void> = {
  menu: list, compare: putAway, play: () => play(), reset: () => stage.home(), nearer: () => stage.zoom(0.75), further: () => stage.zoom(1.33),
  before: () => beside(-1), after: () => beside(1),
};
for (const [id, what] of Object.entries(clicks)) $(id).addEventListener('click', what);
const canvas = $<HTMLCanvasElement>('view');
handle(canvas, stage);
addEventListener('hashchange', recall);
new ResizeObserver(() => stage.resize()).observe(canvas.parentElement!);
stage.resize();
press('seasons', 1);
recall();

let last = performance.now();
const hold = location.search.includes('still');
const frame = (t: number): void => {
  stage.step(Math.min(0.05, (t - last) / 1000));
  last = t;
  if (!document.hidden) stage.draw();
  if (!hold) requestAnimationFrame(frame);
};
Object.assign(globalThis, { catalogue: { stage, ENTRIES, LIKENESS, moved, choose, shine, perform, turnTo, refine, tread, shapes, now, frame } });
requestAnimationFrame(frame);
