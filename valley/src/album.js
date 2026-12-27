import { where } from './seeing.js';
// The album lives on this device. If the browser will not let us keep anything,
// pictures stay until the page is closed, and we say so.
const open = () => new Promise((ok, no) => { const r = indexedDB.open('valley-album', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let db = null; const held = new Map();
const act = (mode, f) => new Promise((ok, no) => { const t = db.transaction('photos', mode), r = f(t.objectStore('photos')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); });
export const store = {
  safe: true,
  async start() { try { db = await open(); navigator.storage?.persist?.().catch(() => {}); } catch { this.safe = false; } return this.all(); },
  async all() { const kept = db ? await act('readonly', (s) => s.getAll()) : []; return [...kept, ...held.values()].sort((a, b) => b.id - a.id); },
  async add(p) { if (db) try { await act('readwrite', (s) => s.put(p)); this.safe = true; return true; } catch { /* no room left */ } this.safe = false; held.set(p.id, p); return false; },
  async drop(id) { held.delete(id); if (db) await act('readwrite', (s) => s.delete(id)); },
};
const $ = (id) => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const day = (ms) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
export const file = (p) => new File([p.blob], `${p.title} ${p.light}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.jpg', { type: 'image/jpeg' });
export class Album {
  constructor(onOpen) { this.onOpen = onOpen; this.list = []; this.urls = []; $('albumBtn').onclick = () => this.show(); $('shut').onclick = () => (this.one ? this.show() : this.hide()); addEventListener('keydown', (e) => e.key === 'Escape' && !$('album').hidden && $('shut').click()); }
  async start() { this.list = await store.start(); this.count(); }
  count() { $('albumBtn').textContent = this.list.length ? `Album ${this.list.length}` : 'Album'; }
  url(b) { const u = URL.createObjectURL(b); this.urls.push(u); return u; }
  clear() { this.urls.splice(0).forEach((u) => URL.revokeObjectURL(u)); $('page').replaceChildren(); $('page').scrollTop = 0; }
  async add(p) { const kept = await store.add(p); this.list.unshift(p); this.count(); return kept; }
  hide() { this.clear(); this.one = null; $('album').hidden = true; this.onOpen(false); $('albumBtn').focus({ preventScroll: true }); }
  show() {
    this.clear(); this.one = null; $('album').hidden = false; this.onOpen(true); $('albumTitle').textContent = 'Album'; $('shut').textContent = 'Back to the valley'; const P = $('page');
    if (!store.safe) P.append(el('p', 'note', 'This browser is not letting the album keep pictures. Save the ones you love before you close the page.'));
    if (!this.list.length) { P.append(el('p', 'empty', 'No pictures yet. Follow a train, wait for a view you like and press the round button.')); return; }
    const g = el('div', 'grid'); for (const p of this.list) { const b = el('button', 'print'), i = el('img'); i.src = this.url(p.thumb); i.alt = p.title; i.loading = 'lazy'; b.append(i, el('b', '', p.title), el('span', '', where(p))); b.onclick = () => this.open(p); g.append(b); } P.append(g);
  }
  open(p) {
    this.clear(); this.one = p; $('album').hidden = false; this.onOpen(true); $('albumTitle').textContent = p.title; $('shut').textContent = 'All pictures'; const P = $('page'), f = el('figure'), i = el('img'); i.src = this.url(p.blob); i.alt = p.title; f.append(i); const c = el('figcaption'); c.append(el('p', '', `${where(p)}. ${day(p.id)}`)); if (p.with?.length) c.append(el('p', 'with', 'Also in the picture: ' + p.with.map((w) => w[0].toLowerCase() + w.slice(1)).join(', '))); f.append(c); const r = el('div', 'acts'), save = el('a', 'act', 'Save'); save.href = i.src; save.download = file(p).name; r.append(save);
    if (navigator.canShare?.({ files: [file(p)] })) { const s = el('button', 'act', 'Share'); s.onclick = () => navigator.share({ files: [file(p)], title: p.title }).catch(() => {}); r.append(s); }
    const d = el('button', 'act quiet', 'Delete'); d.onclick = () => { const y = el('button', 'act danger', 'Delete this picture'), n = el('button', 'act', 'Keep it'); n.onclick = () => this.open(p); y.onclick = async () => { await store.drop(p.id); this.list = this.list.filter((q) => q !== p); this.count(); this.show(); }; r.replaceChildren(n, y); n.focus(); }; r.append(d); f.append(r); P.append(f);
  }
}
