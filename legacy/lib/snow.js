import * as THREE from 'three';
import { BOX, CONE, BALL } from '../solid.js';
import { T, PI, rr } from './house.js';
// Deep snow on roofs, sills and rails, with icicles along the eaves.
const WHITE = '#fbfcff', SHADE = '#dfe9f6', ICE = '#cfe6f5';
// lies over House.roof(w, d, y, rise, ...): give it the same numbers
export function snowRoof(q, w, d, y, rise, { over = 0.32, end = 0.28, x = 0, z = 0, turn = 0, deep = 0.2, icicles = true } = {}) {
  const th = Math.atan2(rise, w / 2), L = Math.hypot(rise, w / 2) + over, D = d + end * 2, m = T(x, 0, z, 0, turn, 0), n = Math.max(3, Math.round(D / 0.45));
  for (const s of [-1, 1]) { for (let k = 0; k < n; k++) { const l = L * rr(0.94, 1.03), t = deep * rr(0.85, 1.15), zz = ((k + 0.5) / n - 0.5) * D; q.put(BOX, WHITE, m.clone().multiply(T(0, y + rise, zz, 0, 0, -s * th)).multiply(T(s * l / 2, t / 2 + 0.05, 0, 0, 0, 0, l, t, D / n + 0.03))); q.put(BALL, k % 2 ? WHITE : SHADE, m.clone().multiply(T(0, y + rise, zz, 0, 0, -s * th)).multiply(T(s * l, t / 2 + 0.05, 0, 0, 0, 0, t * 0.62, t * 0.62, D / n * 0.62))); if (icicles) for (let j = 0; j < 2; j++) if (rr(0, 1) < 0.7) { const h = rr(0.1, 0.34); q.put(CONE, ICE, m.clone().multiply(T(s * (Math.cos(th) * l * 0.97), y + rise - Math.sin(th) * l * 0.97 - h / 2 + 0.04, Math.max(0.03 - D / 2, Math.min(D / 2 - 0.03, zz + rr(-0.2, 0.2))), PI, 0, 0, 0.026, h, 0.026))); } } }
  for (let k = 0; k < n; k++) q.put(BALL, WHITE, m.clone().multiply(T(0, y + rise + deep * 0.75, ((k + 0.5) / n - 0.5) * D, 0, 0, 0, 0.2, deep * 0.62, D / n * 0.68)));
}
export const cap = (q, x, y, z, sx, sz, h = 0.09) => { q.box(WHITE, x, y + h / 2, z, sx, h, sz); q.put(BALL, WHITE, T(x, y + h, z, 0, 0, 0, sx * 0.48, h * 0.7, sz * 0.48)); };
// a bank of snow blown against a wall
export const bank = (q, x, z, a, b, h) => q.put(new THREE.SphereGeometry(1, 14, 8, 0, PI * 2, 0, PI / 2), WHITE, T(x, -0.05, z, 0, 0, 0, a, h, b));
// for a place's `leaf`: snow lies on whatever faces the sky
export const frosted = (deep = 0.85) => { const w = new THREE.Color(WHITE); return (kind, c, ny, y) => { const k = Math.min(1, Math.max(0, (ny - 0.12) * 1.7 + (y > 0.8 ? 0.2 : 0))) * deep; c.lerp(w, k); }; };
