import { hAt, quietAt, footing, field, dRail, RAILS, X0, Z0, W, D } from './land.js';
import { railAt } from './track.js';
import { HOMES, STATION } from './village.js';
import './gangway.js';
import { all } from './woods.js';
import { JETTY } from './boats.js';
import { clamp, ss } from './util.js';
// Where you can go on foot, and how you get there. Only numbers here: camera.js
// looks through these eyes, and light.js carries the footsteps to the grass.
export const EYE = 0.62, STROLL = 1.5, HURRY = 3.4; // 1.86 m up; a real stroll is 0.47 a second, but the valley is wide
// how high a step you can take up: a grassy slope, or up on to something built
const CLIMB = 1.05, KERB = 0.62, AHEAD = 0.3;

// ---- the station platform, which follows the curve of the rails
const EDGE = [0.72, 2.3], P0 = STATION - 13, P1 = STATION + 0.8, slab = [];
for (let s = P0; s <= P1; s += 0.3) { const a = railAt(s - 0.25, {}), b = railAt(s + 0.25, {}), p = railAt(s, {}), l = Math.hypot(b.x - a.x, b.z - a.z); slab.push({ x: p.x, y: p.y + 0.23, z: p.z, nx: -(b.z - a.z) / l, nz: (b.x - a.x) / l }); }
export function platformAt(s = STATION - 5, off = 1.55) { const p = slab[clamp(Math.round((s - P0) / 0.3), 0, slab.length - 1)]; return { x: p.x + p.nx * off, y: p.y, z: p.z + p.nz * off, to: Math.atan2(-p.nx, -p.nz) }; }
export function onPlatform(x, z) { let y = null, m = 0.3; for (const p of slab) { const dx = x - p.x, dz = z - p.z, off = dx * p.nx + dz * p.nz, along = Math.abs(dx * p.nz - dz * p.nx); if (off > EDGE[0] && off < EDGE[1] && along < m) { m = along; y = p.y; } } return y; }
function onJetty(x, z) { if (!JETTY) return null; const dx = x - JETTY.x, dz = z - JETTY.z, t = dx * JETTY.dx + dz * JETTY.dz, o = Math.abs(dz * JETTY.dx - dx * JETTY.dz); return t > -1.4 && t < JETTY.len && o < 0.56 ? JETTY.y + 0.03 : null; }
// between the rails you tread on the sleepers
function onSleepers(x, z, g) { if (field(dRail, x, z) > 0.9) return g; let m = 9, y = g; for (let i = 0; i < RAILS.length; i += 2) { const d = Math.hypot(RAILS[i].x - x, RAILS[i].z - z); if (d < m) { m = d; y = RAILS[i].y - 0.05; } } return y > g && y - g < 0.6 ? y : g; }

// what is under your feet: its height, and whether somebody built it. null is deep water
export function ground(x, z) { const p = onPlatform(x, z) ?? onJetty(x, z); if (p !== null) return { y: p, made: true }; { const q = quietAt(x, z); if (q.lake?.ice && q.e < 0.4) return { y: q.y + 0.01, made: true }; } const g = footing(x, z); if (g === null) return null; const h = hAt(x, z); return g > h + 0.02 ? { y: g, made: true } : { y: onSleepers(x, z, g), made: false }; }

// ---- walls and tree trunks
const CELL = 4, grid = new Map(), key = (i, j) => i * 9973 + j;
const wall = (x, z, r) => { for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) { const k = key(i, j); grid.has(k) ? grid.get(k).push([x, z, r]) : grid.set(k, [[x, z, r]]); } };
for (const h of HOMES) if (!h.over) wall(h.x, h.z, h.r * 0.82);
for (const t of all) if (t.kind !== 'tea') wall(t.x, t.z, t.kind === 'hazel' ? t.r * 0.55 : 0.12 + t.h * 0.03);
export const blocked = (x, z) => onPlatform(x, z) === null && (grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []).some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r);

// can you take a step from here to there?
export function step(x, z, nx, nz) {
  if (nx < X0 + 7 || nx > X0 + W - 7 || nz < Z0 + 7 || nz > Z0 + D - 7 || (blocked(nx, nz) && !blocked(x, z))) return null;
  const a = ground(x, z), b = ground(nx, nz); if (!b) return null; if (!a) return b; const up = b.y - a.y, far = Math.hypot(nx - x, nz - z);
  if (a.made || b.made) return up < KERB && up > -1.1 ? b : null;
  return up < CLIMB * far + 0.05 && up > -1.7 * far - 0.1 ? b : null;
}

const TURNS = [0, 0.45, -0.45, 0.95, -0.95, 1.35, -1.35];
export class Walker {
  constructor() { this.x = this.z = this.y = 0; this.yaw = 0; this.pitch = -0.04; this.pace = 0; this.stride = 0; this.prints = []; this.last = null; }
  put(x, z, yaw) { this.x = x; this.z = z; this.y = ground(x, z)?.y ?? hAt(x, z); if (yaw !== undefined) this.yaw = yaw; this.pace = 0; this.prints.length = 0; this.last = null; return this; }
  // get down from a train, on to the platform
  alight(s) { const p = platformAt(s); return this.put(p.x, p.z, p.to + 0.5); }
  turn(dx, dy) { this.yaw += dx; this.pitch = clamp(this.pitch + dy, -1.25, 1.25); }
  // sx: to the right, sy: forwards, both -1 to 1
  update(dt, sx, sy, cars = []) {
    const push = Math.min(1, Math.hypot(sx, sy)), want = push < 0.08 ? 0 : push < 0.75 ? STROLL * (push / 0.75) : STROLL + (HURRY - STROLL) * ((push - 0.75) / 0.25); this.pace += (want - this.pace) * (1 - Math.exp(-dt * (want ? 5 : 9)));
    if (push >= 0.08) this.way = this.yaw + Math.atan2(-sx, sy);
    if (this.pace > 0.02 && this.way !== undefined) { const far = this.pace * dt; for (const t of TURNS) { const a = this.way + t, k = far * Math.cos(t), nx = this.x + Math.sin(a) * k, nz = this.z + Math.cos(a) * k; if (!step(this.x, this.z, nx, nz)) continue; if (!step(this.x, this.z, this.x + Math.sin(a) * AHEAD, this.z + Math.cos(a) * AHEAD) && !blocked(this.x + Math.sin(a) * AHEAD, this.z + Math.cos(a) * AHEAD) && !blocked(this.x, this.z)) continue; this.x = nx; this.z = nz; this.stride += k; break; } }
    this.aside(cars); const g = ground(this.x, this.z)?.y ?? hAt(this.x, this.z); this.y += (g - this.y) * (1 - Math.exp(-dt * 9)); this.tread(dt); return this;
  }
  // a train coming through moves you gently off the line
  aside(cars) { for (const c of cars) { if (!c.group.visible) continue; const p = c.group.position, a = c.group.rotation.y, dx = this.x - p.x, dz = this.z - p.z, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a); if (Math.abs(u) > c.spec.length / 2 + 0.5 || Math.abs(v) > 0.92 || Math.abs(this.y - p.y) > 1.5) continue; const k = (v < 0 ? -0.93 : 0.93) - v; this.x += Math.sin(a) * k; this.z += Math.cos(a) * k; } }
  // the grass you have just walked through, slowly standing up again
  tread(dt) { if (!this.last || Math.hypot(this.x - this.last[0], this.z - this.last[1]) > 0.32) { this.last = [this.x, this.z]; this.prints.unshift({ x: this.x, z: this.z, a: 0 }); this.prints.length = Math.min(this.prints.length, 7); } for (const p of this.prints) p.a += dt; }
  // for the grass: your own place first, then your trail, as x, z, how strongly, how wide
  feet(out) { out[0].set(this.x, this.z, 1, 0.62); for (let i = 1; i < out.length; i++) { const p = this.prints[i - 1]; if (!p) { out[i].set(0, 0, 0, 1); continue; } const k = ss(7.5, 0.6, p.a); out[i].set(p.x, p.z, k * (0.85 + 0.15 * Math.cos(p.a * 5) * Math.exp(-p.a)), 0.42); } }
  bob() { return Math.sin(this.stride * 5.2) * 0.011 * Math.min(1, this.pace / STROLL); }
}
