import * as THREE from 'three';
import { Solid, M, CYL } from './solid.js';
import { rnd, rr, WARM, GAY, PAPER, dots, hang, boatLights } from './bulbs.js';
import { isle } from './isles/here.js';
import { HOMES, STATION, front } from './village.js';
import { hAt, field, dRail, dHome, dWater, PATHS, bridges, lakeEdge, darkEdge } from './land.js';
import { railAt, LOOP } from './track.js';
import { JETTY, FLEET } from './boats.js';
import { HAUNTS } from './haunts.js';
import { C, mix, noise } from './util.js';
// The evening: where strings of bulbs hang about the valley, and where the
// fireflies gather over the meadows. How they are drawn is bulbs.js.
export const STRINGS = []; // the middle of each string, for the camera to notice
const hung = isle.strings || {};
function strings() {
  const S = new Solid(), D = [], post = (x, z, h) => { const y = hAt(x, z); S.put(CYL, '#7a5338', M(x, y + h / 2 - 0.1, z, 0, 0.032, h + 0.2, 0.032)); return [x, y + h, z]; };
  const line = (a, b, o) => { hang(S, D, a, b, o); STRINGS.push(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.1, (a[2] + b[2]) / 2)); };
  // over the gardens, from the eaves to a post at each corner and across the gate
  HOMES.forEach((h, i) => { if (!hung.homes?.[h.type]) return; const tea = hung.paper?.includes(h.type), o = { cols: tea ? PAPER : i % 3 === 0 ? GAY : WARM, size: tea ? 0.055 : 0.034, step: tea ? 0.5 : 0.34 }, d = h.r + 1.75, w = h.r + 0.75, e = hung.homes[h.type], c = [-1, 1].map((s) => { const [x, z] = front(h, d, s * w); return field(dRail, x, z) > 2.4 && field(dWater, x, z) > 0.4 ? post(x, z, 1.55) : null; });
    [-1, 1].forEach((s, k) => { const [x, z] = front(h, h.r * 0.8, s * h.r * 0.66); if (c[k]) line([x, h.y + e, z], c[k], o); }); if (c[0] && c[1]) line(c[0], c[1], o); });
  // zigzag down the village lanes
  for (const [p, off] of hung.lanes || []) { let last = null; const L = PATHS[p].line; for (let i = 6, s = 1; i < L.length - 3; i += 9, s = -s) { const a = L[i], b = L[i + 2], l = Math.hypot(b.x - a.x, b.z - a.z), x = a.x - ((b.z - a.z) / l) * s * off, z = a.z + ((b.x - a.x) / l) * s * off; if (field(dRail, a.x, a.z) < 4.5 || field(dWater, x, z) < 0.5 || field(dHome, x, z) < 0.3) { last = null; continue; } const t = post(x, z, 1.7); if (last) line(last, t, { cols: GAY, sag: 0.07 }); last = t; } }
  // along the platform, from lamp to lamp
  { const p = {}, q = {}; let last = null; for (let s = STATION - 13; s < STATION + 0.6; s += 0.5) { if (Math.round(s * 2) % 10) continue; railAt(s, p); railAt(s + 0.5, q); const a = -Math.atan2(q.z - p.z, q.x - p.x), t = [p.x + Math.sin(a) * 2, p.y + 1.74, p.z + Math.cos(a) * 2]; if (last) line(last, t, { sag: 0.06 }); last = t; } }
  // both sides of the jetty, and the footbridges
  if (JETTY) { const J = JETTY, at = (d, s) => [J.x + J.dx * d - J.dz * s, J.y + 1.25, J.z + J.dz * d + J.dx * s]; for (const s of [-0.58, 0.58]) { let last = null; for (const d of [0.4, 3.2, 6]) { const t = at(d, s); S.put(CYL, '#7a5a40', M(t[0], J.y + 0.62, t[2], 0, 0.03, 1.28, 0.03)); if (last) line(last, t); last = t; } } line(at(6, -0.58), at(6, 0.58), { sag: 0.12 }); }
  for (const b of bridges) { const dx = b.b[0] - b.a[0], dz = b.b[2] - b.a[2], L = Math.hypot(dx, dz), P = (t, s) => [mix(b.a[0], b.b[0], t) - (dz / L) * 0.6 * s, mix(b.a[1], b.b[1], t) + Math.sin(t * Math.PI) * b.rise + 0.6, mix(b.a[2], b.b[2], t) + (dx / L) * 0.6 * s]; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) line(P(k / 4, s), P((k + 1) / 4, s), { sag: 0.07, step: 0.26 }); }
  return [S.mesh(), dots(D)];
}

// where the fireflies gather: damp, open meadow in sight of the line, and round every haunt
export const SWARMS = HAUNTS.filter((h) => isle.insects !== false && !['cat', 'swan', 'marmot'].includes(h.kind) && !isle.animals?.[h.kind]?.wet && darkEdge(h.x, h.z) > 12).map((h) => ({ x: h.x, z: h.z, r: 2.6 }));
{ const p = {}; if (isle.insects !== false) for (let k = 0; k < 6000 && SWARMS.length < 130; k++) { railAt(rnd() * LOOP, p); const a = rnd() * 6.3, d = 2.5 + rnd() ** 1.7 * 28, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, y = hAt(x, z); if (y < 0.3 || y > 18 || lakeEdge(x, z) < 1 || darkEdge(x, z) < 14 || field(dWater, x, z) < 0.8 || field(dRail, x, z) < 2.4 || field(dHome, x, z) < 1.5 || noise(x / 9, z / 9) < 0.42 || SWARMS.some((s) => Math.hypot(s.x - x, s.z - z) < 6)) continue; SWARMS.push({ x, z, r: rr(2.4, 4.2) }); } }
function fireflies() {
  const D = [], cs = ['#ffe45a', '#f2ee62', '#cdf06a'].map(C); for (const s of SWARMS) for (let k = 0; k < 46; k++) { const a = rnd() * 6.3, d = Math.sqrt(rnd()) * s.r, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; if (field(dHome, x, z) < 0.6 || field(dRail, x, z) < 1.6) continue; const c = cs[k % 3]; D.push(x, Math.max(0, hAt(x, z)) + 0.42 + rnd() * rnd() * 1.1, z, 0.022, c.r, c.g, c.b, rnd() * 20); }
  return dots(D, true);
}
export function buildLights(scene, boats) {
  const [wires, bulbs] = strings(), flies = fireflies(); scene.add(wires, bulbs, flies);
  boats.models.forEach((m, i) => { const kind = FLEET[i].kind; if (kind === 'steamer' || kind === 'sail') m.add(boatLights(kind)); });
  return { wires, bulbs, flies };
}
