import { TILE, W, T, KINDS, BUILT } from '../world/world.js';
import { opp } from './track.js';
import { dress } from './scenery.js';
import data from '../data/railway.json';

// The railway, ready made: scenic lines between the towns, surveyed once by
// scripts/survey.js. Every line is a closed circuit (out on one track, back
// on the other, a turning loop at each end), so trains always run the same
// way round and never meet head on.

// Edge midpoints of a tile, by edge (0 N, 1 E, 2 S, 3 W). Straights are
// 16 px, curves are quarter circles of radius 8 (about 12.6 px).
const MID = [[8, 0], [16, 8], [8, 16], [0, 8]];
const CURVE = Math.PI * 4;
const STEP = { N: -W, E: 1, S: W, W: -1 };

const edge = (from, to) => { const o = to - from; return o === 1 ? 1 : o === -1 ? 3 : o > 0 ? 2 : 0; };
const mod = (a, n) => ((a % n) + n) % n;

export class Line {
  constructor(id, d) {
    this.id = id;
    this.name = d.name;
    this.tiles = [];
    let i = d.start;
    for (const [, c, n] of d.runs.matchAll(/([NESW])(\d+)/g)) for (let k = 0; k < +n; k++) { this.tiles.push(i); i += STEP[c]; }
    const n = this.tiles.length;
    this.from = new Uint8Array(n);
    this.to = new Uint8Array(n);
    this.start = new Float64Array(n + 1); // px from the start of the circuit
    for (let k = 0; k < n; k++) {
      this.from[k] = edge(this.tiles[k], this.tiles[(k + n - 1) % n]);
      this.to[k] = edge(this.tiles[k], this.tiles[(k + 1) % n]);
      this.start[k + 1] = this.start[k] + (opp(this.from[k]) === this.to[k] ? TILE : CURVE);
    }
    this.length = this.start[n];
    this.crossings = []; // { at, other: [{ line, at }] }: tiles shared with another track
    this.stops = []; // { st, at } in running order: at = px of the platform's middle
  }

  // Which tile of the circuit lies `px` along it.
  indexAt(px) {
    let lo = 0, hi = this.tiles.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.start[m] <= px) lo = m; else hi = m - 1; }
    return lo;
  }

  // Position, heading (radians, screen space) and tile `px` along the circuit.
  at(px, out) {
    px = mod(px, this.length);
    const k = this.indexAt(px), i = this.tiles[k], from = this.from[k], to = this.to[k];
    const tx = (i % W) * TILE, ty = ((i / W) | 0) * TILE, A = MID[from], B = MID[to];
    const f = (px - this.start[k]) / (this.start[k + 1] - this.start[k]);
    out.tile = i;
    if (opp(from) === to) {
      out.x = tx + A[0] + (B[0] - A[0]) * f;
      out.y = ty + A[1] + (B[1] - A[1]) * f;
      out.a = Math.atan2(B[1] - A[1], B[0] - A[0]);
      return out;
    }
    const cx = A[0] + B[0] - 8, cy = A[1] + B[1] - 8;
    const a0 = Math.atan2(A[1] - cy, A[0] - cx);
    let da = Math.atan2(B[1] - cy, B[0] - cx) - a0;
    if (da > Math.PI) da -= Math.PI * 2;
    if (da < -Math.PI) da += Math.PI * 2;
    const a = a0 + da * f;
    out.x = tx + cx + Math.cos(a) * 8;
    out.y = ty + cy + Math.sin(a) * 8;
    out.a = a + (Math.sign(da) * Math.PI) / 2;
    return out;
  }
}

export class Railway {
  constructor(game) {
    this.game = game;
    this.lines = data.lines.map((d, k) => new Line(k, d));
    // where tracks cross on the level
    const passes = new Map();
    for (const line of this.lines) line.tiles.forEach((i, k) => { const p = { line, at: line.start[k] + 8 }; if (passes.has(i)) passes.get(i).push(p); else passes.set(i, [p]); });
    for (const line of this.lines) {
      line.tiles.forEach((i, k) => {
        const all = passes.get(i), at = line.start[k] + 8;
        if (all.length > 1) line.crossings.push({ at, other: all.filter((p) => p.line !== line || p.at !== at) });
      });
    }
  }

  // Lay the track and clear the way for it (before stations are built).
  lay() {
    const { world: w, track } = this.game;
    const clear = (i) => { const k = KINDS[w.objKind[i]]; if (k && !BUILT.has(k)) w.objKind[i] = 0; };
    for (const L of this.lines) {
      const t = L.tiles;
      track.lay([...t, t[0], t[1]]);
      for (let k = 0; k < t.length; k++) {
        const i = t[k], tunnel = w.tiles[i] === T.STONE;
        if (tunnel) continue;
        w.objKind[i] = 0;
        // no tall trees just south of the rails: they would hide the trains
        for (const o of [W, 2 * W, 3 * W]) if (o < 3 * W || (i % W) % 3) clear(i + o);
      }
      for (let k = 0; k < t.length; k++) {
        const i = t[k], tunnel = w.tiles[i] === T.STONE;
        // a tunnel mouth stands in a little cutting, so it can be seen
        if (tunnel !== (w.tiles[t[(k + 1) % t.length]] === T.STONE)) for (const o of [0, 1, -1]) for (const q of [0, W, -W]) clear(i + o + q);
      }
    }
  }

  // Industries first (the survey numbered them), then stations, then the
  // flowers, hedges and signals beside the line.
  furnish() {
    const g = this.game;
    data.lines.forEach((d, n) => {
      const L = this.lines[n], where = new Map(L.tiles.map((i, k) => [i, k]));
      for (const [x, y, side, town, ind] of d.stops) {
        const st = g.stations.open(x, y, side, town, ind >= 0 ? g.cargo.list[ind] : null);
        if (!st) continue;
        // both tracks call here: the platform's own, and the one beside it
        const i = y * W + x;
        for (const j of [i, st.vertical ? i - side : i - side * W]) if (where.has(j)) L.stops.push({ st, at: L.start[where.get(j)] + 8 });
      }
      L.stops.sort((a, b) => a.at - b.at);
    });
    for (const L of this.lines) dress(g, L.tiles);
  }
}
