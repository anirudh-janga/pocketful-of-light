import * as THREE from 'three';
import { BOX, CYL, BALL } from '../solid.js';
import { T } from './house.js';
// Roofs whose corners sweep upward, and the paper lanterns that hang from them.
// w and d are the walls below. `skirt` leaves a flat middle for another floor
// (how much of the slope is kept); `ridge` ends in a long ridge, `point` in a peak.
export function eaves(q, w, d, y, { over = 0.5, rise = 0.8, tones, skirt = 0, ridge = false, point = false, curl = 0.3, x = 0, z = 0 } = {}) {
  const W = w / 2 + over, D = d / 2 + over, inW = skirt ? w / 2 * 0.86 : point ? 0.06 : Math.max(0.1, W - D * 0.92), inD = skirt ? d / 2 * 0.86 : point ? 0.06 : 0.07, R = 5, C = 10;
  // t runs up the slope, u along the edge: sagging in the middle and rising to the corners
  const P = (s, t, u) => { const a = s % 2 ? D : W, b = s % 2 ? W : D, ia = s % 2 ? inD : inW, ib = s % 2 ? inW : inD, half = a + (ia - a) * t, out = b + (ib - b) * t, lift = Math.pow(Math.abs(u), 3.2) * curl * (1 - t) ** 2, X = u * half, Z = out + Math.pow(Math.abs(u), 4) * 0.1 * (1 - t), Y = rise * (t * 0.62 + t * t * 0.38) + lift; return s === 0 ? [X, Y, Z] : s === 1 ? [Z, Y, -X] : s === 2 ? [-X, Y, -Z] : [-Z, Y, X]; };
  for (let s = 0; s < 4; s++) for (let r = 0; r < R; r++) { const p = []; for (let c = 0; c < C; c++) { const u0 = (c / C) * 2 - 1, u1 = ((c + 1) / C) * 2 - 1, a = P(s, r / R, u0), b = P(s, r / R, u1), e = P(s, (r + 1) / R, u0), f = P(s, (r + 1) / R, u1); a[1] += 0.045; b[1] += 0.045; p.push(...a, ...b, ...f, ...a, ...f, ...e); if (r === 0) { const g = [a[0], a[1] - 0.12, a[2]], h = [b[0], b[1] - 0.12, b[2]]; p.push(...g, ...h, ...b, ...g, ...b, ...a); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); q.put(g, tones[r % tones.length], T(x, y, z)); }
  // the underside, so nobody sees through it
  { const p = []; for (let s = 0; s < 4; s++) for (let c = 0; c < C; c++) { const a = P(s, 0, (c / C) * 2 - 1), b = P(s, 0, ((c + 1) / C) * 2 - 1), e = [a[0] * 0.5, -0.03, a[2] * 0.5], f = [b[0] * 0.5, -0.03, b[2] * 0.5]; a[1] -= 0.06; b[1] -= 0.06; p.push(...a, ...f, ...b, ...a, ...e, ...f); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); q.put(g, '#6d4a38', T(x, y, z)); }
  const line = (a, b, c, r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B), m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()), new THREE.Vector3(r, l * 1.04, r)); q.put(CYL, c, T(x, y, z).multiply(m)); };
  for (let s = 0; s < 4; s++) { for (let r = 0; r < R; r++) line(P(s, r / R, 1).map((v, i) => v + (i === 1 ? 0.06 : 0)), P(s, (r + 1) / R, 1).map((v, i) => v + (i === 1 ? 0.06 : 0)), '#33454e', 0.05); const e = P(s, 0, 1); q.put(BALL, '#d8a840', T(x + e[0], y + e[1] + 0.1, z + e[2], 0, 0, 0, 0.065, 0.09, 0.065)); }
  if (ridge) { q.put(BOX, '#33454e', T(x, y + rise + 0.07, z, 0, 0, 0, inW * 2 + 0.2, 0.15, 0.15)); for (const e of [-1, 1]) q.put(BOX, '#d8a840', T(x + e * (inW + 0.12), y + rise + 0.2, z, 0, 0, e * -0.5, 0.1, 0.24, 0.12)); }
}
// a paper lantern: round, ribbed, with a tassel. It glows after dark
export function paper(q, x, y, z, r = 0.13, c = '#d8452f') { q.put(BALL, c, T(x, y, z, 0, 0, 0, r, r * 1.12, r), true); for (const s of [-1, 1]) q.put(CYL, '#d8a840', T(x, y + s * r * 1.02, z, 0, 0, 0, r * 0.5, r * 0.22, r * 0.5)); q.put(CYL, '#4a3a30', T(x, y + r * 1.5, z, 0, 0, 0, 0.008, r * 0.8, 0.008)); q.put(CYL, '#d8a840', T(x, y - r * 1.65, z, 0, 0, 0, 0.018, r * 0.9, 0.018)); }
