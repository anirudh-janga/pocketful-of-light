// Surveys the railway: plans every line on the continent once, offline, and
// writes src/data/railway.json. The game only reads the result.
//
//   npm run survey
//
// Lines are planned on a grid of 2 x 2 tile cells. Each line is a chain of
// cells joining towns, and its two tracks are the outline of that chain: a
// closed circuit, out on one track and back on the other, with a turning loop
// at each end. Trains only ever run one way round, so they never meet head on.
import { writeFileSync } from 'node:fs';
import { World, W, H, T, KINDS, BUILT, isWater } from '../src/world/world.js';
import { hash2 } from '../src/core/rng.js';

const CW = W / 2, CH = H / 2;
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
const TURN = 5; // a bend costs as much as five dull cells
const SITE = 5; // straight cells at every station
const MAX_STOPS = 7; // towns on one line

const w = new World().generate();
const towns = w.towns.filter((t) => t.kind !== 'hamlet');

// ---- the lie of the land ----
const dist = (src) => { const d = new Uint16Array(W * H); w.bfs(d, src, () => true); return d; };
const toWater = dist((i) => isWater(w.tiles[i]));
const toRock = dist((i) => w.tiles[i] === T.STONE);
const ramp = (d, near, far) => (d <= near ? 1 : d >= far ? 0 : 1 - (d - near) / (far - near));

const cost = new Float32Array(CW * CH).fill(Infinity); // Infinity: no track here
const dry = new Uint8Array(CW * CH); // open ground, fit for stations and loops
for (let cy = 2; cy < CH - 2; cy++) for (let cx = 2; cx < CW - 2; cx++) {
  let ok = true, wet = 0, rock = 0, street = 0, view = 0;
  for (let k = 0; k < 4; k++) {
    const i = (cy * 2 + (k >> 1)) * W + cx * 2 + (k & 1), t = w.tiles[i], o = KINDS[w.objKind[i]];
    if (t === T.DEEP || (w.ocean[i] && w.depth[i] > 3) || (o && BUILT.has(o))) { ok = false; break; }
    if (isWater(t)) wet++;
    else if (t === T.STONE) rock++;
    else if (t === T.DIRT) street++;
    // what a passenger sees: shores best, then peaks, flowers and farmland
    view += Math.max(ramp(toWater[i], 4, 12), 0.7 * ramp(toRock[i], 6, 16)) + (t === T.MEADOW ? 0.25 : t === T.FIELD ? 0.2 : 0);
  }
  if (!ok) continue;
  const c = cy * CW + cx;
  cost[c] = 1 + 2.6 * (1 - Math.min(1, view / 4)) + wet * 0.5 + rock * 0.9 + street * 0.6;
  dry[c] = !wet && !rock ? 1 : 0;
}

const used = new Map(); // cell -> axis of the line through it (0 NS, 1 EW, -1 no crossing)
const shut = new Uint8Array(CW * CH); // stations, industries and loops
const near = new Uint8Array(CW * CH); // beside another line
const free = (c) => cost[c] < Infinity && !used.has(c) && !shut[c];

// ---- where stations can stand ----
// The tiles a station takes up beside its rails (as in rail/stations.js).
function footprint(x, y, vertical, side) {
  const out = [];
  for (let a = -1; a <= 1; a++) {
    if (vertical) for (let b = 1; b <= 4; b++) out.push([x + side * b, y + a]);
    else for (let b = 1; b <= (side > 0 ? 3 : 2); b++) out.push([x + a, y + side * b]);
  }
  return out;
}
const cellOf = (x, y) => (y >> 1) * CW + (x >> 1);
const plot = (tiles) => tiles.every(([x, y]) => {
  if (!w.inside(x, y)) return false;
  const i = y * W + x, t = w.tiles[i], o = KINDS[w.objKind[i]], c = cellOf(x, y);
  return !isWater(t) && t !== T.STONE && !(o && BUILT.has(o)) && !used.has(c) && !shut[c];
});
function station(c, ew, sides = [-1, 1]) {
  const x = (c % CW) * 2, y = ((c / CW) | 0) * 2;
  for (const side of sides) {
    const s = ew ? { x, y: side < 0 ? y : y + 1, vertical: false, side } : { x: side < 0 ? x : x + 1, y, vertical: true, side };
    if (plot(footprint(s.x, s.y, s.vertical, side))) return s;
  }
  return null;
}

// Straight stretches by a town: [{ c: middle cell, ew, cost, st }].
function sites(town) {
  const out = [], tx = town.x >> 1, ty = town.y >> 1, R = (town.R >> 1) + 5;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) for (const ew of [0, 1]) {
    const c = (ty + dy) * CW + tx + dx, step = ew ? 1 : CW;
    if (tx + dx < 6 || ty + dy < 6 || tx + dx > CW - 7 || ty + dy > CH - 7) continue;
    let ok = true;
    for (let k = -2; k <= 2; k++) if (!free(c + k * step) || !dry[c + k * step]) ok = false;
    if (!ok) continue;
    const toward = ew ? (dy > 0 ? [-1, 1] : [1, -1]) : dx > 0 ? [-1, 1] : [1, -1];
    const st = station(c, ew, toward);
    if (!st) continue;
    out.push({ c, ew, st, cost: Math.hypot(dx, dy) * 2 + (st.side === toward[0] ? 0 : 8) });
  }
  return out.sort((a, b) => a.cost - b.cost).slice(0, 60);
}

// ---- finding the prettiest way ----
class Heap {
  constructor() { this.a = []; }
  push(k, v) { const a = this.a; let i = a.length; a.push([k, v]); while (i) { const p = (i - 1) >> 1; if (a[p][0] <= k) break; a[i] = a[p]; i = p; } a[i] = [k, v]; }
  pop() { const a = this.a, top = a[0], l = a.pop(); if (a.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[c][0] >= l[0]) break; a[i] = a[c]; i = c; } a[i] = l; } return top; }
}

// Cheapest way from cell `c0` heading `d0` into any goal state (cell * 4 + heading -> extra cost).
function route(c0, d0, goals) {
  const g = new Map([[c0 * 4 + d0, 0]]), from = new Map(), done = new Set(), heap = new Heap();
  heap.push(0, c0 * 4 + d0);
  let best = null;
  while (heap.a.length) {
    const [k, s] = heap.pop();
    if (best && k >= best.k) break;
    if (done.has(s)) continue;
    done.add(s);
    if (goals.has(s) && s >> 2 !== c0) { const kk = k + goals.get(s); if (!best || kk < best.k) best = { k: kk, s }; }
    if (done.size > 900000) break;
    const c = s >> 2, d = s & 3;
    for (let e = 0; e < 4; e++) {
      if (e === ((d + 2) & 3)) continue;
      if (e !== d && used.has(c) && c !== c0) continue; // straight over a crossing
      const n = c + DX[e] + DY[e] * CW;
      if (!(cost[n] < Infinity) || shut[n]) continue;
      let q = cost[n] + (e !== d ? TURN : 0) + (near[n] ? 4 : 0);
      if (used.has(n)) { if (used.get(n) !== ((e & 1) ^ 1)) continue; q += 14; }
      const ns = n * 4 + e, ng = k + q;
      if (ng < (g.get(ns) ?? Infinity)) { g.set(ns, ng); from.set(ns, s); heap.push(ng, ns); }
    }
  }
  if (!best) return null;
  const path = [];
  for (let s = best.s; s !== undefined; s = from.get(s)) path.push(s >> 2);
  path.reverse();
  if (new Set(path).size !== path.length) return null;
  return { path, s: best.s };
}

const entry = (site, d) => site.c - 2 * (DX[d] + DY[d] * CW);
const claim = (path) => {
  for (let k = 0; k < path.length; k++) {
    const c = path[k], a = path[k - 1], b = path[k + 1];
    const axis = (p) => (p === undefined ? null : Math.abs(p - c) === 1 ? 1 : 0);
    const x = axis(a), y = axis(b);
    used.set(c, used.has(c) || x === null || y === null || x !== y ? -1 : x);
    for (const o of [1, -1, CW, -CW, CW + 1, CW - 1, -CW + 1, -CW - 1]) near[c + o] = 1;
  }
};
const shutTiles = (tiles) => { for (const [x, y] of tiles) shut[cellOf(x, y)] = 1; };

// A turning loop past the end of a line: a neck, then a ring of 3 x 3 cells.
function balloon(c, d) {
  const fwd = DX[d] + DY[d] * CW, side = DX[(d + 1) & 3] + DY[(d + 1) & 3] * CW;
  for (let neck = 0; neck < 9; neck++) {
    const head = [];
    let ok = true;
    for (let k = 1; k <= neck; k++) { const n = c + fwd * k; if (!free(n)) ok = false; head.push(n); }
    if (!ok) return null;
    for (const off of [0, 1, -1]) {
      const ring = [];
      for (let a = 1; a <= 3; a++) for (let b = -1; b <= 1; b++) ring.push(c + fwd * (neck + a) + side * (b + off));
      if (ring.every((n) => free(n) && dry[n] && !head.includes(n))) return { head, ring };
    }
  }
  return null;
}

// ---- the tracks: the outline of a chain of cells ----
// Corners of a cell: 0 top left, 1 top right, 2 bottom right, 3 bottom left.
function outline(path, loops) {
  const cells = [], links = []; // node -> cell, node -> [N, E, S, W] neighbour nodes
  const add = (c) => { cells.push(c); links.push([-1, -1, -1, -1]); return cells.length - 1; };
  const link = (a, b) => { const o = cells[b] - cells[a], e = o === -CW ? 0 : o === 1 ? 1 : o === CW ? 2 : 3; links[a][e] = b; links[b][(e + 2) & 3] = a; };
  for (const c of path) { const n = add(c); if (n) link(n - 1, n); }
  for (const [end, ring] of loops) {
    const ids = new Map(ring.map((c) => [c, add(c)]));
    for (const [c, n] of ids) for (const o of [1, CW]) if (ids.has(c + o)) link(n, ids.get(c + o));
    const c = cells[end];
    for (const o of [1, -1, CW, -CW]) if (ids.has(c + o)) link(end, ids.get(c + o));
  }
  const tile = (q) => { const c = cells[q >> 2], k = q & 3; return (((c / CW) | 0) * 2 + (k > 1 ? 1 : 0)) * W + (c % CW) * 2 + (k === 1 || k === 2 ? 1 : 0); };
  const nexts = (q) => {
    const n = q >> 2, k = q & 3, L = links[n], out = [];
    // the two edges of this corner: vertical neighbour e1, horizontal e2
    const v = k < 2 ? 0 : 2, h = k === 1 || k === 2 ? 1 : 3;
    out.push(L[v] >= 0 ? L[v] * 4 + (3 - k) : n * 4 + [1, 0, 3, 2][k]); // through the edge, or along it
    out.push(L[h] >= 0 ? L[h] * 4 + [1, 0, 3, 2][k] : n * 4 + (3 - k));
    return out;
  };
  // keep left: heading along the path, take the left-hand corner
  const o = cells[1] - cells[0], d = o === -CW ? 0 : o === 1 ? 1 : o === CW ? 2 : 3;
  const first = [0, 1, 2, 3][d]; // left corner on the way out: N->0, E->1, S->2, W->3
  const start = 0 * 4 + first, circuit = [tile(start)];
  let prev = start, cur = nexts(start).find((q) => q >> 2 === 1);
  while (cur !== start) {
    circuit.push(tile(cur));
    const [a, b] = nexts(cur), n = a === prev ? b : a;
    prev = cur; cur = n;
    if (circuit.length > 9000) throw new Error('circuit never closes');
  }
  return circuit;
}

// ---- which towns to join: a tree over every landmass, cut into lines ----
const comp = new Int32Array(CW * CH).fill(-1);
let comps = 0;
for (const t of towns) {
  const s0 = sites(t)[0];
  if (!s0 || comp[s0.c] >= 0) { t.comp = s0 ? comp[s0.c] : -1; continue; }
  const q = [s0.c]; comp[s0.c] = comps;
  for (let k = 0; k < q.length; k++) for (const o of [1, -1, CW, -CW]) { const n = q[k] + o; if (cost[n] < Infinity && comp[n] < 0) { comp[n] = comps; q.push(n); } }
  t.comp = comps++;
}
const edges = [];
for (let a = 0; a < towns.length; a++) for (let b = a + 1; b < towns.length; b++) {
  const A = towns[a], B = towns[b];
  if (A.comp >= 0 && A.comp === B.comp) edges.push([Math.hypot(A.x - B.x, A.y - B.y), a, b]);
}
edges.sort((p, q) => p[0] - q[0]);
const root = towns.map((_, k) => k), find = (k) => (root[k] === k ? k : (root[k] = find(root[k])));
const adj = towns.map(() => new Map());
for (const [d, a, b] of edges) if (find(a) !== find(b)) { root[find(a)] = find(b); adj[a].set(b, d); adj[b].set(a, d); }

const chains = [];
for (;;) {
  // the longest way through what is left of the tree
  let best = null;
  for (let s = 0; s < towns.length; s++) {
    if (!adj[s].size) continue;
    const st = [[s, -1, 0, [s]]];
    while (st.length) {
      const [n, p, d, path] = st.pop();
      if (path.length > 1 && (!best || d > best.d)) best = { d, path };
      if (path.length < MAX_STOPS) for (const [m, l] of adj[n]) if (m !== p) st.push([m, n, d + l, [...path, m]]);
    }
  }
  if (!best) break;
  for (let k = 1; k < best.path.length; k++) { adj[best.path[k]].delete(best.path[k - 1]); adj[best.path[k - 1]].delete(best.path[k]); }
  chains.push(best.path.map((k) => towns[k]));
}

// ---- surveying the lines ----
const lines = [], missed = [];
function survey(chain) {
  // several ways to set out from the first town; the best whole first leg wins
  let path = null, stops = [], at = 0;
  const starts = sites(chain[0]);
  for (const s of starts.slice(0, 40)) {
    for (const d of s.ew ? [1, 3] : [0, 2]) {
      const back = (d + 2) & 3, tail = entry(s, d);
      const loop = balloon(tail, back);
      if (!loop) continue;
      const run = [];
      for (let k = 0; k < SITE; k++) run.push(tail + k * (DX[d] + DY[d] * CW));
      const p = [...loop.head.slice().reverse(), ...run];
      if (new Set([...p, ...loop.ring]).size !== p.length + loop.ring.length) continue;
      const taste = s.cost + ((chain[1].x - chain[0].x) * DX[d] + (chain[1].y - chain[0].y) * DY[d] > 0 ? 0 : 25);
      if (!path || taste < path.taste) path = { taste, p, d, loop, s };
    }
  }
  if (!path) return chain.slice(1);
  const loops = [path.loop.ring];
  let cells = path.p, d = path.d;
  claim(cells);
  const roll = { shut: [] };
  const close = (c) => { shut[c] = 1; roll.shut.push(c); };
  path.loop.ring.forEach(close);
  for (const [x, y] of footprint(path.s.st.x, path.s.st.y, path.s.st.vertical, path.s.st.side)) close(cellOf(x, y));
  stops.push({ town: chain[0].id, ...path.s.st });
  let end = null;
  for (at = 1; at < chain.length; at++) {
    const goals = new Map(), siteAt = new Map();
    for (const s of sites(chain[at])) for (const e of s.ew ? [1, 3] : [0, 2]) {
      const k = entry(s, e) * 4 + e;
      if (cells.includes(entry(s, e))) continue;
      const loop = balloon(s.c + 2 * (DX[e] + DY[e] * CW), e);
      if (!loop) continue; // any stop may turn out to be the last
      const extra = s.cost;
      if (extra < (goals.get(k) ?? Infinity)) { goals.set(k, extra); siteAt.set(k, s); }
    }
    let r = null;
    const c0 = cells[cells.length - 1];
    for (let tries = 0; tries < 12 && goals.size; tries++) {
      r = route(c0, d, goals);
      if (!r) break;
      const s = siteAt.get(r.s), e = r.s & 3;
      const run = [];
      for (let k = 1; k < SITE; k++) run.push((r.s >> 2) + k * (DX[e] + DY[e] * CW));
      const whole = [...r.path.slice(1), ...run], set = new Set(whole);
      const fp = footprint(s.st.x, s.st.y, s.st.vertical, s.st.side).map(([x, y]) => cellOf(x, y));
      const loop = balloon(run[run.length - 1], e);
      if (set.size === whole.length && !fp.some((c) => set.has(c)) && ![...loop.head, ...loop.ring].some((c) => set.has(c))) { r = { ...r, whole, s, e, fp, loop }; break; }
      goals.delete(r.s);
      r = null;
    }
    if (!r) break;
    claim([c0, ...r.whole]);
    used.set(c0, -1);
    cells = cells.concat(r.whole);
    r.fp.forEach(close);
    d = r.e;
    end = r.loop;
    stops.push({ town: chain[at].id, ...r.s.st });
  }
  if (stops.length < 2) { missed.push(`${chain[0].name} to ${chain[1].name}`); for (const c of cells) used.delete(c); for (const c of roll.shut) shut[c] = 0; return chain.slice(1); }
  claim([cells[cells.length - 1], ...end.head]);
  cells = cells.concat(end.head);
  end.ring.forEach(close);
  loops.push(end.ring);
  const circuit = outline(cells, [[0, loops[0]], [cells.length - 1, loops[1]]]);
  lines.push({ cells, circuit, stops });
  if (at < chain.length) { missed.push(`${chain[at - 1].name} to ${chain[at].name}`); return chain.slice(at); }
  return [];
}
const size = { city: 3, town: 2, village: 1 };
chains.sort((a, b) => b.reduce((s, t) => s + size[t.kind], 0) - a.reduce((s, t) => s + size[t.kind], 0));
for (let chain of chains) while (chain.length > 1) chain = survey(chain);

// ---- industries beside the line, each with a halt across the tracks ----
const kindOf = (x, y) => {
  const t = (r, f) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const i = (y + dy) * W + x + dx; if (f(w.tiles[i], i)) return true; } return false; };
  if (t(4, (q) => q === T.STONE)) return 'coal';
  if (t(7, (q, i) => isWater(q) && w.ocean[i])) return 'fish';
  if (t(7, (q) => q === T.FIELD)) return 'grain';
  if (t(2, (q) => q === T.FOREST)) return 'timber';
  return 'milk';
};
const industries = [], tally = {};
for (const L of lines) {
  const have = new Set(), all = [];
  for (let k = 4; k < L.cells.length - 4; k++) {
    const c = L.cells[k], ew = Math.abs(L.cells[k + 1] - c) === 1, step = L.cells[k + 1] - c;
    let ok = true;
    for (let q = -2; q <= 2; q++) if (L.cells[k + q] !== c + q * step || !dry[c + q * step] || (used.get(c + q * step) === -1 && Math.abs(q) < 2)) ok = false;
    if (!ok) continue;
    const x = (c % CW) * 2, y = ((c / CW) | 0) * 2;
    for (const side of [-1, 1]) {
      const q = ew ? { x, y: side < 0 ? y + 3 : y - 3 } : { x: side < 0 ? x + 4 : x - 3, y };
      const big = towns.some((t) => t.kind !== 'village' && Math.hypot(t.x - x, t.y - y) < t.R + 45);
      for (const type of new Set([kindOf(q.x, q.y), ...(big ? ['goods'] : [])])) all.push({ c, x, y, ew, side, q, type, r: hash2(c, side + 1, 3) });
    }
  }
  const want = Math.min(4, Math.max(2, Math.round(L.cells.length / 90)));
  while (have.size < want) {
    // the kind the continent has fewest of, wherever this line can offer it
    const fit = all.filter((p) => !have.has(p.type) && !lines.some((o) => o.stops.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 26)));
    if (!fit.length) break;
    const p = fit.reduce((a, b) => ((tally[a.type] || 0) + a.r < (tally[b.type] || 0) + b.r ? a : b));
    all.splice(all.indexOf(p), 1);
    const st = station(p.c, p.ew, [p.side]), land = [];
    for (let dy = 0; dy < 2; dy++) for (let dx = -1; dx <= 1; dx++) land.push([p.q.x + dx, p.q.y + dy]);
    if (!st || !plot(land)) continue;
    have.add(p.type);
    tally[p.type] = (tally[p.type] || 0) + 1;
    const town = w.towns.reduce((a, b) => (Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b));
    shutTiles(land); shutTiles(footprint(st.x, st.y, st.vertical, st.side));
    L.stops.push({ town: -1, industry: industries.length, ...st });
    industries.push([p.type, p.q.x, p.q.y, town.id]);
  }
}

// ---- names, from what the line is best at ----
const names = new Set();
for (const L of lines) {
  let sea = 0, lake = 0, rock = 0;
  for (const c of L.cells) { const i = ((c / CW) | 0) * 2 * W + (c % CW) * 2; if (w.seaDist[i] < 12) sea++; else if (toWater[i] < 8) lake++; if (toRock[i] < 14) rock++; }
  const n = L.cells.length, a = w.towns[L.stops[0].town], towned = L.stops.filter((s) => s.town >= 0), b = w.towns[towned[towned.length - 1].town];
  const big = size[a.kind] >= size[b.kind] ? a : b, what = sea / n > 0.4 ? 'Coast' : rock / n > 0.35 ? 'Mountain' : lake / n > 0.35 ? 'Riverside' : 'Valley';
  let name = `${big.name} ${what} Line`;
  if (names.has(name)) name = `${(big === a ? b : a).name} ${what} Line`;
  if (names.has(name)) name = `${a.name} & ${b.name} Line`;
  names.add(name);
  L.name = name;
}

// ---- checks: every circuit is closed, and no two share a tile except to cross ----
const seen = new Map();
let tiles = 0;
for (const L of lines) {
  const n = L.circuit.length;
  tiles += n;
  for (let k = 0; k < n; k++) {
    const i = L.circuit[k], p = L.circuit[(k + n - 1) % n], q = L.circuit[(k + 1) % n];
    if (![1, W].includes(Math.abs(q - i))) throw new Error(`${L.name}: broken at ${k}`);
    const t = w.tiles[i], o = KINDS[w.objKind[i]];
    if (t === T.DEEP || (o && BUILT.has(o))) throw new Error(`${L.name}: blocked at ${k}`);
    const axis = i - p === q - i ? (Math.abs(q - i) === 1 ? 'EW' : 'NS') : 'bend';
    if (seen.has(i) && (axis === 'bend' || seen.get(i) === 'bend' || seen.get(i) === axis)) throw new Error(`${L.name}: two tracks on one tile at ${i % W},${(i / W) | 0}`);
    seen.set(i, axis);
  }
  for (const s of L.stops) if (!L.circuit.includes(s.y * W + s.x)) throw new Error(`${L.name}: a station is off the line`);
}

// circuits as compass runs: "E12N3..."
const runs = (c) => { let out = '', last = '', n = 0; for (let k = 0; k < c.length; k++) { const o = c[(k + 1) % c.length] - c[k], d = o === 1 ? 'E' : o === -1 ? 'W' : o > 0 ? 'S' : 'N'; if (d === last) n++; else { if (n) out += last + n; last = d; n = 1; } } return out + last + n; };
const data = { lines: lines.map((L) => ({ name: L.name, start: L.circuit[0], runs: runs(L.circuit), stops: L.stops.map((s) => [s.x, s.y, s.side, s.town, s.industry ?? -1]) })), industries };
writeFileSync(new URL('../src/data/railway.json', import.meta.url), JSON.stringify(data) + '\n');

const served = new Set(lines.flatMap((L) => L.stops.map((s) => s.town)));
const share = (f) => Math.round((100 * [...seen.keys()].filter(f).length) / seen.size);
console.log(`${lines.length} lines, ${tiles} tiles, ${served.size - 1} of ${towns.length} towns, ${industries.length} industries`, tally);
console.log(`within 12 tiles of water ${share((i) => toWater[i] < 12)}%, bridges ${share((i) => isWater(w.tiles[i]))}%, tunnels ${share((i) => w.tiles[i] === T.STONE)}%`);
if (missed.length) console.log('not joined:', missed.join('; '));
