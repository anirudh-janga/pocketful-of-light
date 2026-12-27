import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-600.css';
import * as THREE from 'three';
import { tiles, left, top, rails, homes } from './isles/edelbrook/mapped.js';
import { HERE } from './isles/here.js';
import { railAt, inTunnel, LOOP } from './track.js';
import { DAYLIGHT } from './sky.js';
import { PLACES9, LINE, BRANCHES } from './places.js';
import { dice, fbm, noise, ss, clamp } from './util.js';
// The island, drawn in pixels. The land is painted once; the trains and the
// evening lights are drawn over it several times a second.
export const MW = 420, MH = 264, K = 0.29; // size in pixels, and pixels to one step of the valley
const P = { deep: '#2b5f9e', sea: '#3f86c4', shoal: '#6fbfd9', foam: '#e9f7f2', sand: '#ecd9a0', grass: '#7dbb4e', lush: '#5fa347', pale: '#a2cf63', wood: '#3f7d45', pine: '#2c5f48', rock: '#8d8794', stone: '#b9b0b0', snow: '#f7fafc', ice: '#cfe3f2', ink: '#2e2532', rail: '#5a4238', tie: '#c9a978', wall: '#f7ecd2', red: '#c8402f', roof: '#a8452f', gold: '#f3bf3c', plum: '#8a62b8', lilac: '#b18ad6', rust: '#d9762f', ember: '#b8492a', teal: '#3f9a8c', blue: '#3f62b0', brown: '#7a4c2f', glass: '#9ed3de' };
const home = PLACES9[0], at = Object.fromEntries(PLACES9.map((p) => [p.id, p])), near = (p, x, y) => Math.hypot(x - p.x, (y - p.y) * 1.25);
// how far inside the coast: above 0 is land
const inland = (x, y) => { let d = 1 - Math.hypot((x - 210) / 190, (y - 134) / 116) + (fbm(x / 38 + 3, y / 38 + 8) - 0.47) * 0.5; d -= 0.42 * ss(24, 6, Math.hypot(x - 58, (y - 200) * 1.1)) + 0.2 * ss(26, 8, Math.hypot(x - 384, y - 154)); for (const p of PLACES9) d = Math.max(d, -1 + 1.13 * ss(27, 13, near(p, x + (p.id === 'marigold' ? -8 : p.id === 'saltwhistle' ? 8 : 0), y))); return d; };
// where you are now: its trains run on the map just as they do outside
const here = at[HERE], ZOOM = here === home ? K : 0.15, COACH = 6.09 / ZOOM;
export const toMap = (x, z) => [here.x + x * ZOOM, here.y + z * ZOOM];

function land(g) {
  const { rnd } = dice(77), px = (x, y, c, w = 1, h = 1) => { g.fillStyle = P[c] || c; g.fillRect(Math.round(x), Math.round(y), w, h); }, dither = (x, y, v) => v + (((x + y) & 1) - 0.5) * 0.05;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const d = inland(x, y); let c; if (d < 0) { const s = dither(x, y, d) - 0.45 * ss(20, 2, Math.min(x, y, MW - x, MH - y)); c = s > -0.025 ? 'foam' : s > -0.09 ? 'shoal' : s > -0.26 ? 'sea' : 'deep'; if (c === 'deep' && y % 9 === 4 && noise(x / 7, y) > 0.72) c = 'sea'; } else {
      const n = dither(x, y, fbm(x / 22, y / 22 + 40)); c = d < 0.035 ? 'sand' : n > 0.56 ? 'lush' : n < 0.4 ? 'pale' : 'grass'; const s = near(at.snowbell, x, y) + (noise(x / 5, y / 5) - 0.5) * 14; if (s < 44 && d > 0.03) c = noise(x / 4, y / 6) > 0.7 ? 'ice' : 'snow';
      const l = near(at.lavender, x, y); if (l < 21 + noise(x / 6, y / 6) * 8) c = (x + y * 2) % 7 < 3 ? 'plum' : (x + y * 2) % 7 < 5 ? 'lilac' : 'gold'; const w = near(at.windmere, x, y); if (w < 22 + noise(x / 6, y / 6) * 8) { const r = y % 12; c = r === 0 || x % 26 === 5 ? 'shoal' : ['red', 'gold', 'pale', '#ef8fb0', 'grass', 'lilac'][Math.floor(r / 2)]; if ((x & 1) && c !== 'shoal' && c !== 'pale') c = 'lush'; }
      const e = near(at.coppermill, x, y); if (e < 34 && noise(x / 5, y / 5) > 0.42) c = noise(x / 3, y / 3) > 0.5 ? '#c98a3a' : '#a8a046'; }
    px(x, y, c);
  }
  // rivers down to the sea
  for (const pts of [[[210, 72], [214, 92], [204, 104]], [[196, 140], [178, 168], [174, 200], [178, 236], [182, 262]], [[298, 62], [302, 92], [312, 124], [324, 160], [330, 200], [338, 240]], [[118, 84], [108, 114], [92, 136], [60, 150], [30, 160]]]) new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))).getSpacedPoints(160).forEach((p, i) => { const x = p.x + Math.sin(i * 0.13) * 2.5; if (inland(x, p.y) > 0) { px(x, p.y, 'sea', 2, 2); if (i % 5 === 0) px(x, p.y, 'foam'); } });
  // Edelbrook is the valley itself, seen from very high up
  const TILE = { s: 'sea', o: 'shoal', t: 'stone', r: 'rock', p: 'pale', w: 'wood', l: 'lush', g: 'grass' }; tiles.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== ' ') px(home.x + left + i, home.y + top + j, TILE[row[i]]); });
  const peak = (x, y, s, cap = 'snow') => { for (let j = 0; j < s; j++) for (let i = -j; i <= j; i++) px(x + i, y - s + j, j < s * 0.42 + ((i * 7) % 3) ? (i > j * 0.2 ? 'ice' : cap) : i > 0 ? '#6f6a80' : 'rock'); };
  const tree = (x, y, kind) => { if (kind === 'pine') { px(x, y - 5, 'pine', 1, 2); px(x - 1, y - 3, 'pine', 3, 2); px(x, y - 1, 'brown'); } else { const c = kind === 'fall' ? (rnd() < 0.5 ? 'rust' : 'ember') : 'wood'; px(x - 1, y - 4, c, 3, 3); px(x - 1, y - 4, kind === 'fall' ? 'gold' : 'lush'); px(x, y - 1, 'brown'); } };
  const stand = []; for (let k = 0; k < 1500; k++) stand.push([rnd() * MW, rnd() * MH, rnd()]); stand.sort((a, b) => a[1] - b[1]);
  const lines = [[...LINE, LINE[0]], ...BRANCHES].map((l) => new THREE.CatmullRomCurve3(l.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getSpacedPoints(l.length * 26)), byRail = (x, y, r) => lines.some((l) => l.some((p) => Math.abs(p.x - x) < r && Math.abs(p.y - y) < r));
  // mountains round Edelbrook and up to the snow
  const M = []; for (let k = 0; k < 2600 && M.length < 74; k++) { const x = 40 + rnd() * 340, y = 24 + rnd() * 180, r = near(home, x, y), d = near(at.snowbell, x, y), ok = (r > 45 && r < 60) || (d > 21 && d < 44 && y < 96); if (!ok || inland(x, y) < 0.07 || PLACES9.some((p) => p !== home && near(p, x, y - 4) < 21) || byRail(x, y - 4, 8) || M.some((m) => Math.hypot(m[0] - x, (m[1] - y) * 1.6) < 9)) continue; M.push([x, y, 7 + Math.floor(rnd() * 7)]); } M.sort((a, b) => a[1] - b[1]).forEach((m) => peak(...m));
  for (const [x, y, q] of stand) { const d = inland(x, y); if (d < 0.06 || PLACES9.some((p) => near(p, x, y) < (p === home ? 41 : 20)) || byRail(x, y - 2, 4) || M.some((m) => Math.abs(m[0] - x) < m[2] && y > m[1] - m[2] && y < m[1] + 2)) continue; const f = near(at.coppermill, x, y) < 40, s = near(at.snowbell, x, y) < 48; if (!f && !s && noise(x / 17, y / 17) < 0.5) continue; tree(x, y, f ? 'fall' : s || q < 0.35 ? 'pine' : 'leaf'); }
  // the main line, dotted until the places along it open
  for (const l of lines) l.forEach((p, i) => { if (Math.hypot(p.x - home.x, (p.y - home.y) * 1.2) < 35) return; px(p.x, p.y, i % 3 ? 'rail' : 'tie', 2, 2); });
  return { px };
}
// a small picture for every place; no two alike. L marks a window that is lit at night
const house = (d, L, x, y, w, h, wall, roof) => { d(x, y - h, wall, w, h); for (let k = 0; k < 3; k++) d(x - 1 + k, y - h - 1 - k, roof, w + 2 - 2 * k, 1); d(x + (w >> 1), y - 2, 'ink', 1, 2); L(x + 1, y - h + 1); };
const ART = {
  edelbrook(d, L) { for (const [x, y, t] of rails) d(x, y, t ? 'tie' : 'rail', 1, 1); homes.forEach((q) => { d(q[0] - 1, q[1] - 1, q[2], 3, 1); d(q[0] - 1, q[1], 'wall', 3, 2); L(q[0], q[1]); }); },
  marigold(d, L) { const c = ['gold', '#ef8f5a', '#f2b5a0', 'teal', '#f4e0a0', 'red']; for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) house(d, L, -12 + k * 6 + r * 2, -5 + r * 7, 4, 6 - (r & 1), c[(k + r * 2) % 6], (k + r) % 2 ? 'roof' : 'ember'); d(-17, 11, 'brown', 14, 1); d(-19, 2, 'snow', 3, 10); d(-19, 4, 'red', 3, 2); d(-19, 8, 'red', 3, 2); d(-20, 0, 'ink', 5, 1); d(-19, -1, 'gold', 3, 1); L(-18, 0); d(-14, 14, 'snow', 5, 1); d(-12, 10, 'foam', 1, 4); },
  highcrown(d, L) { for (let j = 0; j < 12; j++) d(-13 + (j < 6 ? 6 - j : 0), -4 + j, j % 3 ? 'rock' : 'stone', 26 - 2 * (j < 6 ? 6 - j : 0), 1); d(-6, -12, 'stone', 12, 9); for (const x of [-8, 0, 6]) { d(x, -16, 'wall', 3, 13); for (let k = 0; k < 4; k++) d(x - 1 + (k >> 1), -17 - k, 'blue', 5 - 2 * (k >> 1), 1); d(x + 1, -23, 'gold', 1, 2); L(x + 1, -12); } for (let k = 0; k < 7; k++) house(d, L, -17 + k * 5, 13 - (k % 2) * 2, 3, 4, 'stone', 'blue'); },
  lanternfall(d, L) { for (const [x, y] of [[-15, 4], [8, -3], [9, 9], [-14, 13]]) { d(x, y - 4, 'brown', 7, 4); d(x - 2, y - 5, 'teal', 11, 1); d(x - 1, y - 6, 'teal', 9, 1); d(x + 1, y - 7, 'teal', 5, 1); L(x + 1, y - 3); L(x + 5, y - 3); } for (let k = 0; k < 6; k++) { d(-5 + (k >> 1), 6 - k * 4, 'red', 7 - 2 * (k >> 1), 3); d(-7 + (k >> 1), 5 - k * 4, 'ink', 11 - 2 * (k >> 1), 1); L(-2, 7 - k * 4); } d(-2, -20, 'gold', 1, 3); },
  windmere(d, L) { for (const [x, y] of [[-15, -2], [-2, -7], [11, -1]]) { d(x, y - 7, 'wall', 4, 8); d(x - 1, y, 'brown', 6, 1); d(x, y - 9, 'brown', 4, 2); for (let k = -4; k <= 4; k++) { d(x + 2 + k, y - 7 + k, 'snow'); d(x + 2 + k, y - 7 - k, 'snow'); } L(x + 1, y - 3); } for (let k = 0; k < 5; k++) { const x = -14 + k * 6; d(x, 5, ['roof', 'ember', 'brown'][k % 3], 5, 7); d(x + 1, 3, ['roof', 'ember', 'brown'][k % 3], 3, 2); d(x + 2, 2, 'wall'); L(x + 1, 7); L(x + 3, 7); } },
  coppermill(d, L) { house(d, L, -15, 4, 7, 5, 'brown', 'teal'); house(d, L, 5, 2, 8, 6, 'ember', 'teal'); house(d, L, -12, 14, 6, 5, 'brown', 'teal'); house(d, L, 8, 13, 7, 5, 'ember', 'teal'); d(11, -9, 'ember', 2, 6); d(-5, -9, 'brown', 9, 1); d(-5, 3, 'brown', 9, 1); d(-7, -7, 'brown', 1, 9); d(5, -7, 'brown', 1, 9); d(-6, -8, 'brown'); d(4, -8, 'brown'); d(-1, -9, 'rust', 1, 12); d(-6, -3, 'rust', 11, 1); d(-1, -3, 'gold'); },
  snowbell(d, L) { for (const [x, y] of [[-15, 0], [-3, -5], [8, 1], [-9, 11], [5, 12]]) { d(x, y - 3, 'brown', 7, 4); d(x - 1, y - 5, 'snow', 9, 2); d(x, y - 6, 'snow', 7, 1); d(x - 1, y - 3, 'ice', 9, 1); L(x + 2, y - 1); L(x + 4, y - 1); } d(-4, 3, 'glass', 10, 4); d(-2, 2, 'ice', 6, 1); },
  saltwhistle(d, L) { [['teal', -13, 2], ['#ef8f5a', -4, -4], ['blue', 4, 3], ['#ef8fb0', -10, 11], ['gold', 1, 12]].forEach(([c, x, y]) => { d(x, y - 5, c, 6, 4); d(x - 1, y - 6, 'wall', 8, 1); d(x, y - 1, 'brown', 1, 3); d(x + 5, y - 1, 'brown', 1, 3); L(x + 2, y - 4); }); d(8, 8, 'brown', 14, 1); for (let k = 0; k < 4; k++) d(9 + k * 4, 9, 'brown', 1, 2); d(18, 4, 'red', 4, 4); L(19, 5); },
  lavender(d, L) { house(d, L, -14, 1, 8, 5, '#ecc983', 'roof'); house(d, L, 4, -2, 9, 5, '#e6bd72', 'roof'); house(d, L, -6, 12, 8, 5, '#ecc983', 'roof'); d(-2, -13, '#e6bd72', 5, 8); d(-3, -14, 'roof', 7, 1); d(-1, -15, 'roof', 3, 1); L(0, -11); for (const x of [-17, -13, 9, 13, 17]) { d(x, 5, 'pine', 2, 7); d(x, 12, 'brown'); } },
};
const TINT = { crimson: '#a3263a', brunswick: '#d9982f', black: '#5f2a24', teal: '#e0342c', moonlight: '#3f86cf' }, CAR = { goods: ['brown', 'brown', 'stone', 'red'], passenger: ['wall', 'wall', 'wall'] };
// one train in pixels, heading left or right; hop bobs the engine as it runs
function sprite(d, train, places, hop) { const cars = CAR[train.kind], c = TINT[train.livery] || train.pixel || '#c8402f'; for (let k = Math.min(cars.length, train.cars.length > 2 ? 3 : 1); k > 0; k--) { const [x, y] = places[k]; d(x - 2, y - 3, train.kind === 'goods' ? cars[k % 4] : c, 4, 3); if (train.kind !== 'goods') d(x - 2, y - 2, 'glass', 4, 1); d(x - 2, y, 'ink'); d(x + 1, y, 'ink'); } const [x, y] = places[0], f = places[0][2]; d(x - 3, y - 4 - hop, 'ink', 7, 4); d(x - 2, y - 3 - hop, c, 5, 2); d(f > 0 ? x - 3 : x + 1, y - 6 - hop, c, 3, 3); d(f > 0 ? x + 2 : x - 2, y - 6 - hop, 'ink', 1, 3); d(f > 0 ? x - 2 : x + 2, y - 5 - hop, 'glass'); d(x - 2, y, 'ink', 2, 1); d(x + 2, y, 'ink', 1, 1); d(f > 0 ? x + 4 : x - 4, y - 2 - hop, 'gold'); }

const $ = (id) => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
export class IslandMap {
  constructor(world, o) { this.w = world; this.o = o; this.lit = []; this.t = 0; $('mapBtn').onclick = () => this.show(); $('mapShut').onclick = () => this.hide(); addEventListener('keydown', (e) => e.key === 'Escape' && this.open && this.hide()); }
  paint() { // the land, once
    const c = (this.base = document.createElement('canvas')); c.width = MW; c.height = MH; const g = c.getContext('2d'), { px } = land(g);
    if (here !== home) for (let s = 0; s < LOOP; s += 2) { const p = railAt(s, {}), [x, y] = toMap(p.x, p.z); if (!inTunnel(s)) px(x, y, Math.round(s / 2) % 4 ? 'rail' : 'tie', 1, 1); }
    for (const p of [...PLACES9].sort((a, b) => a.y - b.y)) { ART[p.id]((x, y, col, w, h) => px(p.x + x, p.y + y, col, w, h), (x, y) => { px(p.x + x, p.y + y, '#6f8ea8'); this.lit.push([p.x + x, p.y + y]); }); if (!p.open) for (const [x, y] of [[-19, -14], [17, -14]]) { px(p.x + x, p.y + y, 'brown', 1, 5); px(p.x + x - 1, p.y + y, 'gold', 3, 2); px(p.x + x, p.y + y, 'ink'); } }
    const cv = $('island'); cv.width = MW; cv.height = MH; this.g = cv.getContext('2d'); const T = $('tags');
    for (const p of PLACES9) { const b = el('button', p.kind + (p.open ? '' : ' soon')); b.append(el('b', '', p.name), el('span', '', p.open ? p.kind : 'being built')); b.style.left = `${(p.x / MW) * 100}%`; b.style.top = `${((p.y + (p === home ? 33 : 18)) / MH) * 100}%`; b.dataset.place = p.id; b.onclick = () => this.tell(p); T.append(b); }
    cv.onclick = (e) => { const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * MW, y = ((e.clientY - r.top) / r.height) * MH, reach = Math.max(9, (26 / r.width) * MW), hit = this.w.trains.list.map((t, i) => { const p = this.spot(t, 0); return [Math.hypot(p[0] - x, p[1] - 2 - y), i]; }).sort((a, b) => a[0] - b[0])[0]; if (hit[0] < reach) this.pick(hit[1]); };
    this.list();
  }
  list() { const L = $('trains'); L.replaceChildren(); this.w.trains.list.forEach((t, i) => { const b = el('button'), c = el('canvas'); c.width = 30; c.height = 11; const g = c.getContext('2d'); sprite((x, y, col, w = 1, h = 1) => { g.fillStyle = P[col] || col; g.fillRect(x, y, w, h); }, t, [[24, 9, 1], [18, 9, 1], [13, 9, 1], [8, 9, 1]], 0); const n = el('span'); n.append(el('b', '', t.name), el('i', '', here.name)); b.append(c, n); b.setAttribute('aria-pressed', i === this.o.now()); b.onclick = () => this.pick(i); L.append(b); }); }
  // what a place is like, and a way to get there
  tell(p) { const S = $('mapSay'); S.textContent = p.open ? `${p.name}. ${p.about}.` : `${p.name}. ${p.about}. Still being built.`; const go = $('mapGo'); go.hidden = !p.open || p === here; go.textContent = `Go to ${p.name}`; go.onclick = () => { this.hide(); this.o.travel(p.id); }; if (p === here) S.textContent += ' You are here. Tap a train to follow it.'; document.querySelectorAll('#tags button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.place === p.id)); }
  spot(t, k) { const p = railAt(t.s - k * COACH, {}), q = railAt(t.s - k * COACH + 2, {}); return [...toMap(p.x, p.z), q.x >= p.x ? 1 : -1]; }
  pick(i) { this.hide(); this.o.follow(i); }
  show() { if (!this.base) this.paint(); else this.list(); this.open = true; this.o.away(true); $('map').hidden = false; $('mapSay').textContent = 'Tap a place to go there, or a train to follow it.'; $('mapGo').hidden = true; document.querySelectorAll('#tags button').forEach((b) => b.setAttribute('aria-pressed', false)); const [x, y] = this.spot(this.w.trains.list[this.o.now()], 0), s = $('sea'); s.scrollLeft = (x / MW) * $('chart').offsetWidth - s.clientWidth / 2; s.scrollTop = (y / MH) * $('chart').offsetHeight - s.clientHeight / 2; this.last = performance.now(); this.draw(); const run = (now) => { if (!this.open) return; requestAnimationFrame(run); const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; if (document.hidden) return; this.w.trains.update(dt); if (this.w.passing) this.w.hour = (this.w.hour + (dt * 24) / this.w.DAY) % 24; this.w.sky.set(this.w.hour); this.t += dt; if ((this.beat = (this.beat || 0) + dt) > 0.08) { this.beat = 0; this.draw(); } }; if (!this.o.still) requestAnimationFrame(run); }
  hide() { this.open = false; $('map').hidden = true; this.o.away(false); $('mapBtn').focus({ preventScroll: true }); }
  draw() {
    const g = this.g, d = (x, y, c, w = 1, h = 1) => { g.fillStyle = P[c] || c; g.fillRect(Math.round(x), Math.round(y), w, h); }, dark = clamp((DAYLIGHT.lamp - 0.3) / 1.6), now = this.o.now(); g.globalCompositeOperation = 'source-over'; g.drawImage(this.base, 0, 0);
    for (let k = 0; k < 26; k++) { const x = (k * 97 + 13) % MW, y = (k * 53 + 7) % MH; if (inland(x, y) < -0.12 && Math.sin(this.t * 1.3 + k) > 0.2) d(x, y, 'foam', 3, 1); } // glints on the sea
    const all = this.w.trains.list.map((t, i) => ({ t, i, at: [0, 1, 2, 3].map((k) => this.spot(t, k)) })).sort((a, b) => a.at[0][1] - b.at[0][1]);
    for (const { t, i, at } of all) { if (t.livery !== 'teal') for (let k = 0; k < 3; k++) { const a = (this.t * 0.7 + k / 3 + i * 0.2) % 1; d(at[0][0] - at[0][2] * a * 8 + at[0][2] * 2, at[0][1] - 8 - a * 6, 'snow', a > 0.5 ? 2 : 1, a > 0.5 ? 2 : 1); } sprite(d, t, at, t.v > 0.4 && Math.floor(this.t * 5 + i) % 2 ? 1 : 0); }
    $('sea').style.backgroundColor = `rgb(${[43, 95, 158].map((v, i) => Math.round((v * (255 - [165, 150, 70][i] * dark)) / 255))})`;
    if (dark > 0.02) { g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${Math.round(255 - 165 * dark)},${Math.round(255 - 150 * dark)},${Math.round(255 - 70 * dark)})`; g.fillRect(0, 0, MW, MH); g.globalCompositeOperation = 'source-over'; if (dark > 0.35) { for (const [x, y] of this.lit) d(x, y, '#ffe08a'); for (const { t, at } of all) at.slice(1, t.cars.length > 2 ? 4 : 2).forEach(([x, y]) => t.kind !== 'goods' && d(x - 1, y - 2, '#ffe08a', 2, 1)); } }
    const me = this.spot(this.w.trains.list[now], 0), y = me[1] - 17 + Math.round(Math.sin(this.t * 4)); d(me[0] - 4, y - 1, 'ink', 9, 2); d(me[0] - 3, y - 1, 'ink', 7, 4); d(me[0] - 1, y + 2, 'ink', 3, 3); d(me[0] - 3, y, 'red', 7, 1); d(me[0] - 2, y + 1, 'red', 5, 1); d(me[0] - 1, y + 2, 'red', 3, 1); d(me[0], y + 3, 'red');
  }
}
