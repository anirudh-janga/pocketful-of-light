import { TILE, W } from '../world/world.js';
import { carDef, carSprite, puffSprite, personSprite, DIRS } from '../art/trainart.js';
import { CARGO } from '../fun/cargo.js';
import { hash2 } from '../core/rng.js';

// Every train belongs to one line and runs round its circuit for ever,
// calling at stations. Passengers get on and off, freight trains load at the
// industries and unload in the towns.

const A = ['Silver', 'Morning', 'River', 'Little', 'Old', 'Meadow', 'Northern', 'Merry', 'Copper', 'Misty', 'Golden', 'Wandering', 'Bramble', 'Winter', 'Lucky', 'Evening'];
const B = ['Wren', 'Star', 'Heron', 'Fox', 'Clementine', 'Skylark', 'Juniper', 'Marigold', 'Kestrel', 'Bluebell', 'Honeybee', 'Pippin', 'Starling', 'Foxglove', 'Hazel', 'Puffin', 'Thistle', 'Otter', 'Rose', 'Magpie'];

const GAP = 2;
const ACCEL = 14, BRAKE = 22;
const TILES_PER_TRAIN = 90; // of circuit: how busy the lines are
const CLEAR = 24; // px kept behind the train in front
export const PLATFORM_CAP = { halt: 6, station: 12, grand: 20 };

// What runs on the lines. Kinds repeat in this order along each circuit.
const ROSTER = ['express', 'freight', 'local', 'freight', 'diesel', 'mail', 'freight', 'railcar', 'local'];
const MAKE = {
  express: () => ({ engine: 'express', cars: ['coach', 'coach', 'diner', 'coach', 'van'], paints: ['green', 'blue', 'maroon', 'red'] }),
  local: () => ({ engine: 'tank', cars: ['coach', 'coach', 'guard'], paints: ['green', 'red', 'teal', 'black'] }),
  diesel: () => ({ engine: 'diesel', cars: ['coach', 'coach', 'coach', 'coach'], paints: ['red', 'blue', 'cream', 'yellow'] }),
  mail: () => ({ engine: 'tank', cars: ['van', 'van', 'coach', 'van'], paints: ['red', 'maroon'] }),
  railcar: () => ({ engine: 'railcar', cars: ['coach'], paints: ['cream', 'teal', 'yellow'] }),
  freight: (haul, n) => ({
    engine: n % 3 === 1 ? 'diesel' : n % 3 === 2 ? 'express' : 'tank',
    cars: haul === 'milk' ? ['tanker', 'tanker', 'tanker', 'wagon', 'guard'] : ['wagon', 'wagon', 'wagon', 'wagon', 'wagon', 'guard'],
    paints: ['black', 'green', 'maroon', 'blue'],
  }),
};

const ZONE = 44; // px: crossings closer together than this are taken as one

const mod = (a, n) => ((a % n) + n) % n;

export class Trains {
  constructor(game) {
    this.game = game;
    this.track = game.track;
    this.list = [];
    this.puffs = [];
    this.tmp = { x: 0, y: 0, a: 0, tile: 0 };
    this.byLine = game.railway.lines.map((L) => this.staff(L));
  }

  // ---- the roster ----
  staff(L) {
    const hauls = [...new Set(L.stops.filter((s) => s.st.industry).map((s) => s.st.industry.type))];
    const n = Math.max(2, Math.round(L.tiles.length / TILES_PER_TRAIN));
    const shift = Math.random() * L.length, mine = [];
    let f = 0;
    for (let k = 0; k < n; k++) {
      let kind = ROSTER[(k + L.id * 4) % ROSTER.length];
      if (kind === 'freight' && !hauls.length) kind = 'mail';
      const haul = kind === 'freight' ? hauls[f++ % hauls.length] : null;
      const spec = MAKE[kind](haul, f + L.id), id = this.list.length;
      const t = {
        id, line: L, kind, haul, name: `${A[(id * 7) % A.length]} ${B[(id * 3 + ((id / 80) | 0)) % B.length]}`,
        engine: spec.engine, carTypes: spec.cars, pos: mod(shift + (k * L.length) / n, L.length),
        v: 0, state: 'run', dwell: 0, hold: 0, puffT: 0, beat: 0, load: haul && Math.random() < 0.6 ? haul : null, pax: 0, last: null,
      };
      this.paint(t, spec.paints[(id + L.id) % spec.paints.length]);
      t.seats = Math.round(t.cars.reduce((s, c) => s + (carDef(c.type).passengers || 0), 0) * 40);
      t.pax = Math.round(t.seats * (0.4 + Math.random() * 0.5));
      t.stops = L.stops.filter((s) => this.calls(t, s.st)).map((s) => ({ st: s.st, at: mod(s.at + t.length / 2, L.length) })).sort((a, b) => a.at - b.at);
      let near = Infinity;
      t.stops.forEach((s, q) => { const d = mod(s.at - t.pos, L.length); if (d < near) { near = d; t.next = q; } });
      mine.push(t);
      this.list.push(t);
    }
    mine.forEach((t, k) => { t.ahead = mine[(k + 1) % n]; t.space = L.length / n; });
    return mine;
  }

  paint(t, paint) {
    t.paint = paint;
    t.cars = [t.engine, ...(carDef(t.engine).tender ? ['tender'] : []), ...t.carTypes].map((type) => ({ type, paint }));
    let L = 0;
    for (const c of t.cars) { c.at = L; L += carDef(c.type).L + GAP; }
    t.length = L;
  }

  // Which stations a train stops at: expresses keep to the bigger places.
  calls(t, st) {
    if (st.industry) return t.haul === st.industry.type;
    const town = this.game.world.towns[st.townId];
    if (t.kind === 'express' || t.kind === 'freight') return town.kind !== 'village';
    return true;
  }

  // What a train is, in a few words.
  describe(t) {
    if (t.special) return 'rare train';
    if (t.kind === 'freight') return t.load ? `${CARGO[t.haul].name.toLowerCase()} train` : `empty ${CARGO[t.haul].name.toLowerCase()} train`;
    return { express: 'express', local: 'local train', diesel: 'diesel express', mail: 'mail train', railcar: 'railcar' }[t.kind];
  }

  // ---- running ----
  update(dt) {
    for (const s of this.game.stations.list) s.boarding = false;
    for (const t of this.list) this.step(t, dt);
    for (const p of this.puffs) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz *= 0.98; }
    if (this.puffs.length && this.puffs[0].life <= 0) this.puffs = this.puffs.filter((p) => p.life > 0);
    for (const s of this.game.stations.list) {
      if (s.industry) continue;
      s.waitT = (s.waitT || 0) + dt;
      if (s.waitT > 1.6 && s.waiting < PLATFORM_CAP[s.style] && !s.boarding) { s.waitT = 0; s.waiting++; }
    }
  }

  // Clear line ahead: to the tail of the next train round the circuit.
  gap(t) {
    return mod(t.ahead.pos - t.pos, t.line.length) - t.ahead.length;
  }

  // How far to the next crossing, if another train is in the way there. A
  // train waits before the whole crossing, and never for longer than a few
  // seconds, so lines can't lock each other up.
  crossing(t, dt) {
    const L = t.line, n = L.crossings.length;
    if (!n) return Infinity;
    let first = Infinity, behind = Infinity;
    for (const c of L.crossings) { const d = mod(c.at - t.pos, L.length); first = Math.min(first, d); behind = Math.min(behind, L.length - d); }
    if (first > 70 || behind < ZONE) { t.patience = 0; return Infinity; }
    if (t.patience > 12) return Infinity;
    for (const c of L.crossings) {
      if (mod(c.at - t.pos, L.length) > first + ZONE) continue;
      for (const o of c.other) for (const q of this.byLine[o.line.id]) {
        if (q === t) continue;
        const into = mod(q.pos - o.at + 30, o.line.length); // from 30 px short of it to the tail clear of it
        if (into > q.length + 42 || (into < 22 && q.id > t.id)) continue;
        if (t.v < 1) t.patience = (t.patience || 0) + dt;
        return Math.max(0, first - 18);
      }
    }
    return Infinity;
  }

  step(t, dt) {
    const def = carDef(t.engine), L = t.line;
    if (t.state === 'dwell') {
      const st = t.last;
      t.dwell -= dt;
      if (!st.industry) st.boarding = true;
      if (t.seats && st.waiting > 0 && (t.board = (t.board || 0) + dt) > 0.3) { t.board = 0; st.waiting--; t.pax = Math.min(t.seats, t.pax + 6); }
      if (t.dwell > 0) return;
      // let the train in front draw well clear, so they don't bunch up
      if (this.gap(t) < t.space * 0.35 && (t.hold += dt) < 20) return;
      t.hold = 0;
      t.state = 'run';
      if (t.stops.length) t.next = (t.next + 1) % t.stops.length;
      this.whistle?.(t);
      return;
    }
    const stop = t.stops[t.next];
    const toStop = stop ? mod(stop.at - t.pos, L.length) : Infinity;
    const dist = Math.max(0, Math.min(toStop, this.gap(t) - CLEAR, this.crossing(t, dt)));
    const want = Math.min(def.speed, Math.sqrt(2 * BRAKE * dist));
    t.v = t.v < want ? Math.min(want, t.v + ACCEL * dt) : Math.max(want, t.v - BRAKE * 1.6 * dt);
    const move = Math.min(t.v * dt, dist);
    t.pos = mod(t.pos + move, L.length);
    t.beat += move;
    if (toStop - move < 0.6) {
      t.v = 0;
      t.state = 'dwell';
      t.dwell = 6;
      t.last = stop.st;
      this.arrive(t, stop.st);
    }
    if (def.steam) {
      t.puffT -= dt * (t.v > 0.5 ? 0.6 + t.v / 18 : 0.4);
      if (t.puffT <= 0) { t.puffT = 0.55; this.puff(t); }
    }
  }

  arrive(t, st) {
    if (st.industry) {
      t.load = t.haul;
      st.industry.stock = Math.max(0, st.industry.stock - 2);
    } else {
      if (t.haul) t.load = null;
      t.pax = Math.round(t.pax * (0.35 + Math.random() * 0.4));
    }
  }

  puff(t) {
    const v = this.game.view;
    if (!v || v.scale < 1 || this.puffs.length > 400) return;
    const P = this.carPose(t, 0);
    // only where somebody can see it
    if (this.track.isTunnel(P.tile) || Math.abs(P.x - v.cx) > v.w / v.scale || Math.abs(P.y - v.cy) > v.h / v.scale) return;
    const def = carDef(t.engine), idle = t.v < 0.5, life = idle ? 1.6 : 2.4;
    const x = P.x + Math.cos(P.a) * def.chimney, y = P.y + Math.sin(P.a) * def.chimney;
    this.puffs.push({ x, y, z: 11, vx: (this.game.wind || 4) + (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 2, vz: idle ? 4 : 9 + t.v * 0.1, life, max: life });
  }

  // Pose of car k: centre, heading and the tile under it.
  carPose(t, k) {
    const c = t.cars[k], f = t.line.at(t.pos - c.at - 1, {}), b = t.line.at(t.pos - c.at - carDef(c.type).L + 1, this.tmp);
    f.a = Math.atan2(f.y - b.y, f.x - b.x);
    f.x = (f.x + b.x) / 2;
    f.y = (f.y + b.y) / 2;
    f.tile = Math.floor(f.y / TILE) * W + Math.floor(f.x / TILE);
    return f;
  }

  // The point `d` px behind the front of the train.
  along(t, d, out) {
    return t.line.at(t.pos - d, out);
  }

  // ---- drawing ----
  // Trains with any part inside a box of world pixels.
  within(x0, y0, x1, y1) {
    return this.list.filter((t) => {
      const P = t.line.at(t.pos, this.tmp), m = t.length + 10;
      return P.x > x0 - m && P.x < x1 + m && P.y > y0 - m && P.y < y1 + m;
    });
  }

  collect(list, vis, season) {
    const x0 = vis.x0 * TILE - 40, x1 = (vis.x1 + 1) * TILE + 40, y0 = vis.y0 * TILE - 40, y1 = (vis.y1 + 1) * TILE + 40;
    for (const t of this.within(x0, y0, x1, y1)) {
      for (let k = 0; k < t.cars.length; k++) {
        const P = this.carPose(t, k);
        if (P.x < x0 || P.x > x1 || P.y < y0 || P.y > y1 || this.track.isTunnel(P.tile)) continue;
        const c = t.cars[k];
        const d = mod(Math.round((P.a / (Math.PI * 2)) * DIRS), DIRS);
        const spr = carSprite(c.type, c.paint, d, carDef(c.type).cargo ? (t.load ? CARGO[t.load].vis : 'empty') : '');
        const x = Math.round(P.x - spr.ox), y = Math.round(P.y - spr.oy);
        list.push({ y: P.y + 5, draw: (ctx) => ctx.drawImage(spr.canvas, x, y) });
      }
    }
    // people waiting on platforms
    for (const s of this.game.stations.list) {
      if (!s.waiting || s.x < vis.x0 - 3 || s.x > vis.x1 + 3 || s.y < vis.y0 - 3 || s.y > vis.y1 + 3) continue;
      for (let k = 0; k < s.waiting; k++) {
        const along = (hash2(s.id, k, 5) - 0.5) * 42, across = 1 + hash2(s.id, k, 6) * 5;
        let px, py;
        if (s.vertical) { px = (s.x + s.side) * TILE + 8 + (s.side > 0 ? -across + 1 : across - 1); py = s.y * TILE + 8 + along; }
        else { px = s.x * TILE + 8 + along; py = (s.y + s.side) * TILE + 8 + (s.side > 0 ? -across + 1 : across - 1); }
        const spr = personSprite(Math.floor(hash2(s.id, k, 7) * 64), season);
        list.push({ y: py + 1, draw: (ctx) => ctx.drawImage(spr, Math.round(px - 2), Math.round(py - 8)) });
      }
    }
    // steam floats above everything
    if (this.puffs.length) {
      list.push({ y: 1e9, draw: (ctx) => {
        for (const p of this.puffs) {
          const f = 1 - p.life / p.max;
          const spr = puffSprite(Math.min(4, Math.floor(f * 5)));
          ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.6) * 0.85;
          ctx.drawImage(spr, Math.round(p.x - spr.width / 2), Math.round(p.y - p.z - spr.height / 2));
        }
        ctx.globalAlpha = 1;
      } });
    }
  }

  drawMap(ctx, view) {
    const u = Math.max(24, (3 * view.dpr) / view.scale);
    for (const [col, r] of [['#2a1d1b', u], ['', u * 0.6]]) for (const t of this.list) {
      const P = t.line.at(t.pos, this.tmp);
      ctx.fillStyle = col || (t.special ? '#fff08a' : t.kind === 'freight' ? '#e2683a' : '#f7d04a');
      ctx.fillRect(P.x - r, P.y - r, r * 2, r * 2);
    }
  }

  // Which train (if any) is at a world point.
  trainAt(wx, wy) {
    for (const t of this.within(wx, wy, wx, wy)) {
      for (let k = 0; k < t.cars.length; k++) {
        const P = this.carPose(t, k);
        if (Math.hypot(P.x - wx, P.y - 4 - wy) < 13) return t;
      }
    }
    return null;
  }
}
