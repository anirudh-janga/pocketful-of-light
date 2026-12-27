import { FLOWERS } from './flowers.js';
import { COMMON as ANIMALS } from './fauna.js';
import { ISLES, homeId } from './isles/here.js';
import { PLACES9 } from './places.js';
import { TRAINS } from './trains.js';
import { ROOM_NAMES } from './inside.js';
import { COMMON as SIGHTS, TREE_NAMES, LIGHT, lightAt } from './seeing.js';
// The journal fills in by itself as you take pictures. Nothing in it is ever
// lost, and there is no wrong picture.
const list = (o) => Object.entries(o).map(([id, name]) => ({ id, name }));
const named = (o) => Object.entries(o || {}).map(([id, { name }]) => ({ id, name })), of = (type, l) => l.map((i) => ({ type, ...i }));
// every other place has a page of its own: its sights, its homes and the animals only it has
const AWAY = PLACES9.filter((p) => p.id !== 'edelbrook' && p.open && ISLES[p.id]).map((p) => { const I = ISLES[p.id]; return { type: p.id, name: p.name, items: [...of('sight', list({ ...I.sights, ...I.craft })), ...of('animal', named(I.animals)), ...of('home', named(I.buildings).map((b) => ({ ...b, id: homeId(I, b.id) })))] }; });
export const PAGES = [
  { type: 'train', name: 'Trains', items: TRAINS.map(({ id, name }) => ({ id, name })) }, { type: 'room', name: 'Inside the trains', items: list(ROOM_NAMES) }, { type: 'animal', name: 'Animals', items: list(ANIMALS) }, { type: 'flower', name: 'Flowers', items: FLOWERS.map(({ id, name }) => ({ id, name })) }, { type: 'tree', name: 'Trees', items: list(TREE_NAMES) },
  { type: 'home', name: 'Homes', items: named(ISLES.edelbrook.buildings) }, { type: 'sight', name: 'Places and boats', items: [...list({ ...SIGHTS, ...ISLES.edelbrook.sights }), { id: 'steamer', name: 'Lake steamer' }, { id: 'sail', name: 'Sailing boat' }] }, { type: 'light', name: 'Light', items: LIGHT.slice(1).map(([, name, id]) => ({ id, name })) }, ...AWAY,
];
// a picture, asked in plain words
export const ask = (p) => { const s = p.seen, one = (t, id) => s.find((e) => (e.type === t || (t === 'sight' && e.type === 'boat')) && (!id || e.id === id)); return { has: (t, id) => !!one(t, id), n: (t, id) => one(t, id)?.n || 0, size: (t, id) => one(t, id)?.size || 0, kinds: (t) => s.filter((e) => e.type === t && (t !== 'flower' || e.size > 0.024)).length, sum: (t) => s.filter((e) => e.type === t).reduce((q, e) => q + e.n, 0), air: s.some((e) => e.air), light: lightAt(p.hour)[2] }; };
const dark = (q) => q.light === 'night' || q.light === 'dusk', warm = (q) => q.light === 'sunset' || q.light === 'golden';
export const MOMENTS = [
  { id: 'windowseat', name: 'A seat by the lake', hint: 'The lake, from inside a train', ok: (q) => q.has('room') && q.has('sight', 'lake') },
  { id: 'reading', name: 'Reading light', hint: 'Inside any train after dark', ok: (q) => q.has('room') && dark(q) },
  { id: 'sleeper', name: 'Sweet dreams', hint: 'The Moonlight Sleeper, at night', ok: (q) => q.has('train', 'sleeper') && q.light === 'night' },
  { id: 'arrow', name: 'The scarlet arrow', hint: 'The Tea Garden Railcar right up close', ok: (q) => q.size('train', 'railcar') > 0.36 },
  { id: 'daisy', name: 'Going to the lake', hint: 'The Mountain Goods, with its little boat, beside the water', ok: (q) => q.has('train', 'goods') && q.has('sight', 'lake') },
  { id: 'terrier', name: 'The littlest engine', hint: 'The Meadow Local among three kinds of flower', ok: (q) => q.has('train', 'local') && q.kinds('flower') > 2 },
  { id: 'crimson', name: 'Crimson and gold', hint: 'The Lakeside Express in golden evening light', ok: (q) => q.has('train', 'express') && warm(q) },
  { id: 'arches', name: 'Sunset on the viaduct', hint: 'A train on the viaduct as the sun goes down', ok: (q) => q.has('train') && q.has('sight', 'viaduct') && warm(q) },
  { id: 'mist', name: 'Mist on the water', hint: 'The lake at dawn', ok: (q) => q.has('sight', 'lake') && (q.light === 'dawn' || q.light === 'sunrise') },
  { id: 'night', name: 'Lamplit carriages', hint: 'A train after dark', ok: (q) => q.has('train') && dark(q) },
  { id: 'pair', name: 'Two trains at once', hint: 'Two different trains in one picture', ok: (q) => q.kinds('train') > 1 },
  { id: 'falls', name: 'Past the waterfall', hint: 'A train with the waterfall behind it', ok: (q) => q.has('train') && q.has('sight', 'falls') },
  { id: 'sails', name: 'Evening sail', hint: 'A sailing boat in golden light', ok: (q) => q.has('sight', 'sail') && warm(q) },
  { id: 'race', name: 'Steam on land and water', hint: 'The steamer and a train together', ok: (q) => q.has('sight', 'steamer') && q.has('train') },
  { id: 'fawn', name: 'Close to mother', hint: 'A fawn with a grown deer', ok: (q) => q.has('animal', 'fawn') && q.has('animal', 'deer') },
  { id: 'cygnets', name: 'The swan family', hint: 'Three swans or more', ok: (q) => q.n('animal', 'swan') > 2 },
  { id: 'flight', name: 'Up they go', hint: 'Songbirds in the air', ok: (q) => q.air },
  { id: 'portrait', name: 'Little portrait', hint: 'An animal that nearly fills the frame. Try the zoom', ok: (q) => ['cow', 'sheep', 'lamb', 'goat', 'deer', 'fawn', 'rabbit', 'fox', 'hedgehog', 'squirrel', 'marmot', 'hen', 'cat', 'duck', 'swan', 'bird'].some((k) => q.size('animal', k) > 0.28) },
  { id: 'friends', name: 'Good neighbours', hint: 'Three kinds of animal in one picture', ok: (q) => q.kinds('animal') > 2 },
  { id: 'bouquet', name: 'A whole bouquet', hint: 'Five kinds of flower in one picture', ok: (q) => q.kinds('flower') > 4 },
  { id: 'blossom', name: 'Blossom line', hint: 'A train and a cherry tree in flower', ok: (q) => q.has('train') && q.has('tree', 'cherry') },
  { id: 'tea', name: 'Tea for the railcar', hint: 'Any train beside the tea gardens', ok: (q) => q.has('train') && q.has('sight', 'tea') },
  { id: 'windows', name: 'Windows aglow', hint: 'Three homes after dark', ok: (q) => q.sum('home') > 2 && dark(q) },
  { id: 'fireflies', name: 'Fireflies', hint: 'Little lights in the meadow at night', ok: (q) => q.has('animal', 'firefly') },
  { id: 'moonlit', name: 'Only the moon', hint: 'One of the quiet lakes at night', ok: (q) => q.has('sight', 'quiet') && dark(q) },
  { id: 'strings', name: 'Under the string lights', hint: 'A train and a string of lights after dark', ok: (q) => q.has('train') && q.has('sight', 'strings') && dark(q) },
  { id: 'swarm', name: 'A meadow full of stars', hint: 'Four clouds of fireflies in one picture', ok: (q) => q.n('animal', 'firefly') > 3 },
  { id: 'tunnel', name: 'Out of the hill', hint: 'A train at the tunnel', ok: (q) => q.has('train') && q.has('sight', 'tunnel') },
  ...PLACES9.filter((p) => p.open && ISLES[p.id]?.moments).flatMap((p) => ISLES[p.id].moments({ dark, warm }).map((m) => ({ ...m, hint: `${p.name}: ${m.hint}` }))),
];
// the post: small requests from the residents
export const LETTERS = [
  { from: 'The cat on the doorstep', text: 'I sit here every day and nobody has taken my picture. My good side is both of them.', thanks: 'Yes. That is exactly how I see myself.', ok: (q) => q.has('animal', 'cat') },
  { from: 'The rabbits', text: 'We hop away when the big red train comes, so we have never seen it properly. Could you take it for us?', thanks: 'So that is what makes all the noise! It is prettier than we thought.', ok: (q) => q.has('train', 'express') },
  { from: 'A duckling, the last in line', text: 'Mother says there are five of us. I cannot count yet. Will you take us all together?', thanks: 'There I am, at the back!', ok: (q) => q.n('animal', 'duck') > 3 },
  { from: 'The old hedgehog', text: 'I am asleep by the time the sun is up. What does the sunrise look like?', thanks: 'Pink! Nobody ever told me it was pink.', ok: (q) => q.light === 'sunrise' || q.light === 'dawn' },
  { from: 'The marmots on the hill', text: 'From up here the lake is the size of a leaf. Please take it from close by.', thanks: 'It is a great deal bigger than a leaf. We held a meeting about it.', ok: (q) => q.has('sight', 'lake') },
  { from: 'The bees behind the farm', text: 'We are planning a holiday. Four kinds of flower in one picture would help us choose.', thanks: 'We could not choose. We are going to all of them.', ok: (q) => q.kinds('flower') > 3 },
  { from: 'The swans', text: 'We passed a boat today with sails as white as ours. A picture of it, please, so we can compare.', thanks: 'A handsome boat. Our necks are better.', ok: (q) => q.has('sight', 'sail') },
  { from: 'The youngest lamb', text: 'What do the trains look like when I am in bed?', thanks: 'All the windows are like little moons. Good night.', ok: (q) => q.has('train') && dark(q) },
  { from: 'The squirrel in the oak', text: 'I have buried something important under a cherry tree. I forget which. Any cherry tree will do.', thanks: 'Not that one. But what a lovely tree.', ok: (q) => q.has('tree', 'cherry') },
  { from: 'The goats', text: 'We are told there is a bridge with many arches. We would like to climb it. For now, a picture.', thanks: 'We have decided to climb it.', ok: (q) => q.has('sight', 'viaduct') },
  { from: 'The fox', text: 'I only walk past the hens to say good evening. Would you take their picture for me? Purely as a friend.', thanks: 'Charming. I shall keep it by my bed.', ok: (q) => q.has('animal', 'hen') },
  { from: 'The songbirds', text: 'We are always in too much of a hurry when we take off. How do we look in the air?', thanks: 'Magnificent. We suspected as much.', ok: (q) => q.air },
  { from: 'The cows', text: 'The tea on the hill smells wonderful, but we are not allowed in. Please show us.', thanks: 'So many rows, and not one cow in them. A pity.', ok: (q) => q.has('sight', 'tea') },
  { from: 'The eagle', text: 'I see the whole valley every day, but never the sunset, for it is always behind me. Would you?', thanks: 'Thank you. I turned round tonight, and there it was.', ok: (q) => q.light === 'sunset' },
];
const KEY = 'valley-journal', blank = () => ({ found: {}, moments: {}, letters: [], pics: {}, at: 0 });
const $ = (id) => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
export class Journal {
  constructor(onOpen) { try { this.d = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { this.d = blank(); } this.onOpen = onOpen; $('journalBtn').onclick = () => this.show(); $('bookShut').onclick = () => this.hide(); addEventListener('keydown', (e) => e.key === 'Escape' && !$('book').hidden && this.hide()); this.fresh = false; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* the journal still works until the page is closed */ } }
  get letter() { const n = LETTERS.length; for (let k = 0; k < n; k++) { const i = (this.d.at + k) % n; if (!this.d.letters.includes(i)) return i; } return -1; }
  // looks through a new picture; returns what is new, in words
  add(p, tiny) {
    const d = this.d, q = ask(p), found = [], moments = []; for (const e of [...p.seen, { type: 'light', id: q.light }]) { const t = e.type === 'boat' ? 'sight' : e.type, item = PAGES.flatMap((g) => g.items.filter((i) => (i.type || g.type) === t)).find((i) => i.id === e.id), k = `${t}:${e.id}`; if (item && !d.found[k]) { d.found[k] = p.id; found.push(item.name); } }
    for (const m of MOMENTS) if (!d.moments[m.id] && m.ok(q)) { d.moments[m.id] = p.id; moments.push(m.name); } const i = this.letter; let thanks = null; if (i >= 0 && LETTERS[i].ok(q)) { d.letters.push(i); d.at = (i + 1) % LETTERS.length; d.last = i; thanks = LETTERS[i]; }
    if ((found.length || moments.length) && tiny) d.pics[p.id] = tiny; this.save(); this.fresh ||= !!(found.length || moments.length || thanks); this.badge(); return { found, moments, thanks };
  }
  badge() { $('journalBtn').classList.toggle('new', this.fresh); }
  hide() { $('book').hidden = true; $('leaf').replaceChildren(); this.onOpen(false); $('journalBtn').focus({ preventScroll: true }); }
  show() {
    this.fresh = false; this.badge(); this.onOpen(true); $('book').hidden = false; const P = $('leaf'), d = this.d; P.replaceChildren(); P.scrollTop = 0;
    const post = el('div', 'post'); if (d.last !== undefined) { const L = LETTERS[d.last], c = el('div', 'letter thanks'); c.append(el('p', '', L.thanks), el('p', 'from', L.from)); post.append(c); }
    const i = this.letter; if (i >= 0) { const L = LETTERS[i], c = el('div', 'letter'); c.append(el('p', '', L.text), el('p', 'from', L.from)); if (LETTERS.length - d.letters.length > 1) { const b = el('button', 'act', 'Read another letter'); b.onclick = () => { d.at = (i + 1) % LETTERS.length; this.save(); this.show(); }; c.append(b); } post.append(c); } else post.append(el('p', 'done', 'Every letter has been answered. The whole valley says thank you.')); P.append(post);
    const row = (name, items, got, hint) => { const n = items.filter(got).length, s = el('section'), h = el('h2', '', name); h.append(el('span', '', `${n} of ${items.length}`)); const g = el('div', 'cards'); for (const it of items) { const at = got(it), c = el('div', at ? 'card got' : 'card'); if (at) { const im = el('img'); im.alt = ''; if (d.pics[at]) im.src = d.pics[at]; c.append(im); } else c.append(el('div', 'gap')); c.append(el('b', '', it.name)); if (hint) c.append(el('span', '', it.hint)); g.append(c); } s.append(h, g); P.append(s); };
    row('Moments', MOMENTS, (m) => d.moments[m.id], true); for (const g of PAGES) row(g.name, g.items, (it) => d.found[`${it.type || g.type}:${it.id}`]);
  }
}
