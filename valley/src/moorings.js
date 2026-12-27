import { hAt, standing, quietAt, field, dPath, dRail, X0, Z0, W, D } from './land.js';
import { ground, blocked } from './walk.js';
import { JETTY, FLEET } from './boats.js';
import { STATION } from './village.js';
import { railAt } from './track.js';
// Where a rowing boat can go, and where one waits for you. Only numbers here:
// rowing.js draws the boats and voyage.js takes you out in them.
const STEP = 2;
export const iced = (x, z) => { const q = quietAt(x, z); return q.e < 0.5 && !!q.lake?.ice; };
// deep enough to float, and how high the water is
export function afloat(x, z, deep = 0.2) { if (x < X0 + 9 || x > X0 + W - 9 || z < Z0 + 9 || z > Z0 + D - 9) return null; const s = standing(x, z); return s.e < -0.5 && hAt(x, z) < s.y - deep && !iced(x, z) ? s.y : null; }
// the nearest dry spot you could step on to from a boat
export function ashore(x, z, y, reach = 2.7) { for (let r = 0.7; r <= reach; r += 0.25) for (let k = 0; k < 20; k++) { const a = k * 0.314, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, g = ground(px, pz); if (g && g.y > y + 0.03 && g.y < y + 1 && !blocked(px, pz) && field(dRail, px, pz) > 1.6) return [px, pz]; } return null; }

export const MOORINGS = []; // x, z, y, ry (along the shore), land: where you stand to climb in
{
  const seen = new Set(), key = (i, j) => i * 9973 + j, home = railAt(STATION - 5, {});
  for (let x = X0 + 10; x < X0 + W - 9; x += STEP) for (let z = Z0 + 10; z < Z0 + D - 9; z += STEP) {
    const k0 = key(x, z); if (seen.has(k0)) continue; const y = afloat(x, z, 0.35); if (y === null) continue; const q = [[x, z]]; seen.add(k0); let best = null;
    for (let n = 0; n < q.length; n++) { const [a, b] = q[n]; for (const [i, j] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) { const k = key(a + i, b + j); if (!seen.has(k) && afloat(a + i, b + j, 0.35) === y) { seen.add(k); q.push([a + i, b + j]); } }
      const e = standing(a, b).e; if (e < -3.4 || FLEET.some((f) => { for (let u = 0; u < 1; u += 0.04) { const p = f.way.getPointAt(u); if (Math.hypot(p.x - a, p.z - b) < f.r + 1.8) return true; } return false; })) continue; const l = ashore(a, b, y, 2.4); if (!l) continue;
      const far = JETTY && y === 0 ? Math.hypot(a - JETTY.x, b - JETTY.z) * 3 : field(dPath, l[0], l[1]) * 5 + Math.hypot(a - home.x, b - home.z) * 0.12; if (!best || far < best.far) best = { far, x: a, z: b, y, land: l }; }
    if (!best || q.length < 40) continue; // too small to row on
    best.ry = -Math.atan2(best.land[1] - best.z, best.land[0] - best.x) + Math.PI / 2; best.size = q.length * STEP * STEP; MOORINGS.push(best);
  }
}

// your boat: the stick says which way to go, and the bow comes round to it
const PACE = 2.3, REACH = 0.95, POST = 1.15; // a rower makes about 1.5 metres a second; ours is quicker, like the walking
export class Rowing {
  constructor() { this.v = 0; this.stroke = 0; }
  put(b) { this.b = b; this.v = 0; return this; }
  update(dt, sx, sy, look, others = [], posts = []) {
    const b = this.b, push = Math.min(1, Math.hypot(sx, sy)); let turn = 0; const h = b.ry + Math.PI / 2; // which way the bow points
    if (push > 0.08) { const d = look + Math.atan2(-sx, sy) - h, off = Math.atan2(Math.sin(d), Math.cos(d)); turn = Math.max(-1, Math.min(1, off * 1.6)) * 0.95 * push; this.v += (PACE * push * Math.max(0.12, Math.cos(off)) - this.v) * (1 - Math.exp(-dt * 0.9)); this.stroke += dt * (1.9 + push); } else this.v *= Math.exp(-dt * 0.55);
    b.ry += turn * dt; const a = b.ry + Math.PI / 2, dx = Math.sin(a), dz = Math.cos(a), far = this.v * dt; let ok = false;
    for (const t of [0, 0.5, -0.5, 1, -1]) { const X = b.x + Math.sin(a + t) * far * Math.cos(t), Z = b.z + Math.cos(a + t) * far * Math.cos(t); if (afloat(X, Z) !== b.y || afloat(X + dx * REACH * 0.8, Z + dz * REACH * 0.8, 0.05) === null || posts.some((p) => Math.hypot(p.x - X, p.z - Z) < POST)) continue; b.x = X; b.z = Z; ok = true; break; }
    if (!ok) this.v *= Math.exp(-dt * 4);
    for (const o of others) { const ox = b.x - o.x, oz = b.z - o.z, l = Math.hypot(ox, oz) || 1, k = o.r + 1 - l; if (k > 0) { const X = b.x + (ox / l) * k, Z = b.z + (oz / l) * k; if (afloat(X, Z) === b.y) { b.x = X; b.z = Z; } } }
  }
}
