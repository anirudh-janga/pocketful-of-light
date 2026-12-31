import * as THREE from 'three';
import { BOX, CYL, CONE, BALL } from '../solid.js';
import { T, PI } from './house.js';
// Parts of buildings that more than one place needs: arches, balconies, domes,
// spires, steps. Each takes the House it belongs to (q) and draws one thing.
// `side` turns a part to face another wall: 0 is the front, PI/2 the right.
const on = (x, y, z, side) => T(x, y, z, 0, side, 0);
const lathe = (pts, n = 18) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), n);

// an arch let into a wall, its foot at y: a surround, and shade or light behind it
export function arch(q, x, y, z, w, h, { side = 0, rim = '#fbf5e8', fill = '#4a3a33', lit = false } = {}) {
  const m = on(x, y, z, side), r = w / 2; for (const [c, g, d, l] of [[rim, 0.055, 0.02, false], [lit ? '#88a' : fill, 0, 0.034, lit]]) { const s = new THREE.Shape(), R = r + g, H = h - r; s.moveTo(-R, 0); s.lineTo(-R, H); s.absarc(0, H, R, PI, 0, true); s.lineTo(R, 0); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }); q.put(e, c, m, l); }
}
// a small balcony with a railing, and pots if you like
export function balcony(q, x, y, z, w, { side = 0, deck = '#cbb698', rail = '#4a4440', deep = 0.32, pots } = {}) {
  const p = (g, c, a, b, e, ...s) => q.put(g, c, on(x, y, z, side).multiply(T(a, b, e, 0, 0, 0, ...s))); p(BOX, deck, 0, 0, deep / 2, w, 0.06, deep); p(BOX, rail, 0, 0.32, deep - 0.02, w, 0.025, 0.025); for (const s of [-1, 1]) p(BOX, rail, s * (w / 2 - 0.012), 0.32, deep / 2, 0.025, 0.025, deep);
  const n = Math.max(3, Math.round(w / 0.09)); for (let k = 0; k <= n; k++) p(BOX, rail, (k / n - 0.5) * (w - 0.02), 0.17, deep - 0.02, 0.014, 0.3, 0.014); if (pots) for (let k = 0; k < Math.round(w / 0.13); k++) p(BALL, k % 3 ? pots : '#6f9c46', (k + 0.5) * 0.13 - w / 2, 0.36, deep - 0.01, 0.06, 0.05, 0.05);
}
// steps going up along a wall: from (x, z) towards +x or -x
export function steps(q, x, y, z, w, h, n, dir, c = '#d9c9ad') { for (let k = 0; k < n; k++) q.box(c, x + dir * (k + 0.5) * 0.17, y + ((k + 1) / n) * h / 2, z, 0.18, ((k + 1) / n) * h, w); }
export function dome(q, c, x, y, z, r, h, { rib, ribs = 8, tip = '#e2b23f' } = {}) {
  const pts = Array.from({ length: 11 }, (_, k) => [r * Math.cos((k / 10) * PI / 2), h * Math.sin((k / 10) * PI / 2)]); q.put(lathe(pts, 20), c, T(x, y, z)); if (rib) for (let k = 0; k < ribs; k++) for (let j = 0; j < 8; j++) { const a = ((j + 0.5) / 8) * PI / 2, b = (k / ribs) * PI * 2; q.put(BOX, rib, T(x + Math.cos(b) * r * Math.cos(a), y + h * Math.sin(a), z + Math.sin(b) * r * Math.cos(a), 0, -b, 0).multiply(T(0, 0, 0, 0, 0, Math.atan2(r * Math.sin(a), h * Math.cos(a)), 0.035, (h + r) * 0.11, 0.05))); }
  if (tip) { q.put(BALL, tip, T(x, y + h + 0.05, z, 0, 0, 0, 0.06, 0.06, 0.06)); q.put(CONE, tip, T(x, y + h + 0.2, z, 0, 0, 0, 0.03, 0.26, 0.03)); }
}
// a pointed roof with n sides; n of 4 sits square to the walls
export function spire(q, c, x, y, z, r, h, { n = 8, tip = '#e2b23f', eave } = {}) { const g = new THREE.ConeGeometry(1, 1, n); if (n === 4) g.rotateY(PI / 4); q.put(g, c, T(x, y + h / 2, z, 0, 0, 0, r, h, r)); if (eave) { const e = new THREE.CylinderGeometry(1, 1.06, 1, n); if (n === 4) e.rotateY(PI / 4); q.put(e, eave, T(x, y, z, 0, 0, 0, r, 0.07, r)); } if (tip) { q.put(BALL, tip, T(x, y + h, z, 0, 0, 0, 0.05, 0.05, 0.05)); q.put(CONE, tip, T(x, y + h + 0.17, z, 0, 0, 0, 0.022, 0.3, 0.022)); } }
// teeth along the top of a wall, from one corner to another
export function battlement(q, c, x0, z0, x1, z1, y, { size = 0.2, thick = 0.16 } = {}) { const L = Math.hypot(x1 - x0, z1 - z0), a = -Math.atan2(z1 - z0, x1 - x0), n = Math.max(1, Math.round(L / size / 2)); for (let k = 0; k <= n; k++) q.put(BOX, c, T(x0 + ((x1 - x0) * k) / n, y + size * 0.55, z0 + ((z1 - z0) * k) / n, 0, a, 0, size, size * 1.1, thick)); }
export function clock(q, x, y, z, r, { side = 0, rim = '#4a4440', face = '#fdf8ea' } = {}) { const m = on(x, y, z, side), p = (g, c, ...a) => q.put(g, c, m.clone().multiply(T(...a))); p(CYL, rim, 0, 0, 0, PI / 2, 0, 0, r * 1.15, 0.05, r * 1.15); q.put(CYL, face === 'lit' ? '#88a' : face, m.clone().multiply(T(0, 0, 0.012, PI / 2, 0, 0, r, 0.05, r)), face === 'lit'); for (let k = 0; k < 12; k++) p(BOX, '#33302f', Math.sin(k * PI / 6) * r * 0.84, Math.cos(k * PI / 6) * r * 0.84, 0.04, 0, 0, -k * PI / 6, r * 0.05, r * 0.16, 0.01); p(BOX, '#33302f', 0, r * 0.32, 0.041, 0, 0, 0, r * 0.07, r * 0.66, 0.01); p(BOX, '#33302f', r * 0.2, r * 0.05, 0.0405, 0, 0, 0, r * 0.44, r * 0.09, 0.01); }
export function awning(q, x, y, z, w, [a, b], { side = 0, deep = 0.45 } = {}) { const n = Math.max(3, Math.round(w / 0.14)); for (let k = 0; k < n; k++) q.put(BOX, k % 2 ? b : a, on(x, y, z, side).multiply(T(((k + 0.5) / n - 0.5) * w, -0.09, deep / 2 - 0.03, 0.42, 0, 0, w / n, 0.03, deep))); }
// a rounded paper lantern that glows
export function lantern(q, x, y, z, s = 1, c = '#d8452f') { q.put(BALL, '#88a', T(x, y, z, 0, 0, 0, 0.085 * s, 0.1 * s, 0.085 * s), true); for (const k of [-1, 1]) q.put(CYL, '#3a2d28', T(x, y + k * 0.095 * s, z, 0, 0, 0, 0.045 * s, 0.025 * s, 0.045 * s)); for (let k = 0; k < 6; k++) q.put(BOX, c, T(x + Math.cos(k * 1.047) * 0.083 * s, y, z + Math.sin(k * 1.047) * 0.083 * s, 0, -k * 1.047, 0, 0.012 * s, 0.13 * s, 0.018 * s)); q.put(BOX, c, T(x, y - 0.17 * s, z, 0, 0, 0, 0.014 * s, 0.11 * s, 0.014 * s)); }
export const turned = lathe;
