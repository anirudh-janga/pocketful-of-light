import { ENTRIES, GROUPS } from './entries.js';
import { Stage } from './stage.js';
// The catalogue page: a list to choose from, and the buttons and keys that turn,
// move and light whatever is chosen. The address keeps the choice: #animal-fox/1/night/watch
const $ = (id) => document.getElementById(id);
const HOURS = [['Morning', 6.6], ['Day', 11], ['Evening', 18.6], ['Night', 22]];
const stage = new Stage($('view'));
const now = { entry: null, look: 0, light: null, act: '' };
const rows = new Map();

function button(text, press, more = {}) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.addEventListener('click', press);
  return Object.assign(b, more);
}

// ---- the list
function shelve(group) {
  const box = document.createElement('details'), head = document.createElement('summary');
  head.textContent = `${group.name} (${group.entries.length})`;
  box.append(head);
  let shelf;
  for (const e of group.entries) {
    if (e.shelf !== shelf) {
      shelf = e.shelf;
      const h = document.createElement('h3');
      h.textContent = shelf || '';
      box.append(h);
    }
    const row = button(e.name, () => choose(e.id));
    rows.set(e.id, { row, box, words: `${e.name} ${e.shelf || ''} ${group.name}`.toLowerCase() });
    box.append(row);
  }
  return box;
}
function search() {
  const words = $('search').value.trim().toLowerCase();
  const shown = new Set();
  for (const { row, box, words: about } of rows.values()) {
    row.hidden = !about.includes(words);
    if (!row.hidden) shown.add(box);
  }
  for (const box of $('list').children) {
    box.hidden = !shown.has(box);
    box.open = words ? shown.has(box) : box === rows.get(now.entry.id).box;
    for (const h of box.querySelectorAll('h3')) h.hidden = !!words;
  }
}

// ---- what is on the stage
function choose(id, look = 0, lamp = null, act = '') {
  const entry = ENTRIES.find((e) => e.id === id) || ENTRIES[0], looks = entry.looks || [];
  rows.get(now.entry?.id)?.row.removeAttribute('aria-current');
  Object.assign(now, { entry, look: looks[look] ? look : 0, light: lamp, act: entry.acts?.some(([a]) => a === act) ? act : '' });
  const { row, box } = rows.get(entry.id);
  row.setAttribute('aria-current', 'true');
  box.open = true;
  row.scrollIntoView({ block: 'nearest' });
  $('name').textContent = entry.name;
  $('looks').replaceChildren(...(looks.length > 1 ? looks.map((name, k) => button(name, () => wear(k))) : []));
  document.body.classList.remove('listing');
  $('menu').setAttribute('aria-expanded', 'false');
  shine();
  wear(now.look);
}
function wear(look) {
  now.look = look;
  stage.show(now.entry, look, now.act);
  if (!acts().some(([a]) => a === now.act)) perform(''); // a grown sheep does not skip
  $('acts').replaceChildren(...acts().map(([a, name]) => button(name, () => perform(a))));
  mark();
  [...$('looks').children].forEach((b, k) => b.setAttribute('aria-pressed', k === look));
  const m = stage.metres, f = (v) => (v < 1 ? `${Math.round(v * 100)} cm` : `${v.toFixed(1)} m`);
  const size = m ? `${f(m.x)} long, ${f(m.z)} wide, ${f(m.y)} high` : '';
  $('about').textContent = [now.entry.group, now.entry.shelf, size].filter(Boolean).join(' · ');
  remember();
}
// the things it can do, in the look it has now
const acts = () => stage.made.acts || now.entry.acts || [];
function perform(act) {
  now.act = act;
  stage.act(act);
  play(true);
  mark();
  remember();
}
const mark = () => [...$('acts').children].forEach((b, k) => b.setAttribute('aria-pressed', acts()[k]?.[0] === now.act));
function shine(pick) {
  if (pick !== undefined) now.light = pick;
  const own = HOURS.findIndex(([, h]) => h >= (now.entry.hour || 11));
  const k = now.light ?? (own < 0 ? 3 : own);
  stage.hour = HOURS[k][1];
  [...$('hours').children].forEach((b, i) => b.setAttribute('aria-pressed', i === k));
  if (pick !== undefined) remember();
}
const remember = () => {
  const parts = [now.entry.id, now.look, ...(now.light === null ? [] : [HOURS[now.light][0].toLowerCase()]), ...(now.act ? [now.act] : [])];
  history.replaceState(null, '', `#${parts.join('/')}`);
};
function recall() {
  const [id, look, ...more] = decodeURIComponent(location.hash.slice(1)).split('/');
  const k = HOURS.findIndex(([name]) => more.includes(name.toLowerCase()));
  choose(id, Number(look) || 0, k < 0 ? null : k, more.at(-1));
}
function beside(step) {
  const i = ENTRIES.findIndex((e) => e.id === now.entry.id);
  choose(ENTRIES[(i + step + ENTRIES.length) % ENTRIES.length].id);
}
function play(on = !stage.playing) {
  stage.playing = on;
  $('play').textContent = on ? 'Pause' : 'Play';
}
function list() {
  const open = document.body.classList.toggle('listing');
  $('menu').setAttribute('aria-expanded', open);
}

// ---- hands: drag to turn, right button, Shift or two fingers to move, wheel or pinch to come closer
const held = new Map();
let spread = 0;
const middle = () => {
  const p = [...held.values()];
  return [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
};
const apart = () => {
  const [a, b] = [...held.values()];
  return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
};
const canvas = $('view');
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  held.set(e.pointerId, [e.clientX, e.clientY]);
  spread = apart();
});
canvas.addEventListener('pointermove', (e) => {
  if (!held.has(e.pointerId)) return;
  const [x0, y0] = middle();
  held.set(e.pointerId, [e.clientX, e.clientY]);
  const [x1, y1] = middle(), aside = held.size > 1 || e.shiftKey || (e.buttons & 6);
  if (aside) stage.pan(x1 - x0, y1 - y0);
  else stage.orbit(x1 - x0, y1 - y0);
  const wide = apart();
  if (spread && wide) stage.zoom(spread / wide);
  spread = wide;
});
const release = (e) => {
  held.delete(e.pointerId);
  spread = apart();
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  stage.zoom(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0012)));
}, { passive: false });

const TURN = { ArrowLeft: [24, 0], ArrowRight: [-24, 0], ArrowUp: [0, 20], ArrowDown: [0, -20] };
const KEYS = {
  '+': () => stage.zoom(0.85), '=': () => stage.zoom(0.85), '-': () => stage.zoom(1.18),
  b: () => {
    const all = acts();
    if (all.length) perform(all[(all.findIndex(([a]) => a === now.act) + 1) % all.length][0]);
  },
  r: () => stage.home(), p: () => play(), '[': () => beside(-1), ']': () => beside(1), l: list,
  1: () => shine(0), 2: () => shine(1), 3: () => shine(2), 4: () => shine(3),
};
addEventListener('keydown', (e) => {
  if (e.target === $('search') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (TURN[e.key]) {
    if (e.shiftKey) stage.pan(...TURN[e.key]);
    else stage.orbit(...TURN[e.key]);
  } else if (KEYS[e.key.toLowerCase()]) KEYS[e.key.toLowerCase()]();
  else return;
  e.preventDefault();
});

$('list').append(...GROUPS.map(shelve));
$('hours').append(...HOURS.map(([name], k) => button(name, () => shine(k), { title: `Key ${k + 1}` })));
$('total').textContent = `${ENTRIES.length} things`;
$('search').addEventListener('input', search);
$('menu').addEventListener('click', list);
$('play').addEventListener('click', () => play());
$('reset').addEventListener('click', () => stage.home());
$('nearer').addEventListener('click', () => stage.zoom(0.75));
$('further').addEventListener('click', () => stage.zoom(1.33));
$('before').addEventListener('click', () => beside(-1));
$('after').addEventListener('click', () => beside(1));
addEventListener('hashchange', recall);
new ResizeObserver(() => stage.resize()).observe(canvas.parentElement);
stage.resize();
recall();

let last = performance.now();
const frame = (t) => {
  stage.step(Math.min(0.05, (t - last) / 1000));
  last = t;
  if (!document.hidden) stage.draw();
  if (!globalThis.catalogue.hold) requestAnimationFrame(frame);
};
globalThis.catalogue = { stage, ENTRIES, choose, shine, perform, now, frame, hold: location.search.includes('still') };
requestAnimationFrame(frame);
