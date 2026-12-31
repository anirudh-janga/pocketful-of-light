import * as THREE from 'three';
import { smokes, ivy } from '../chalet.js';
import { M, BOX, CYL, BALL, STONE } from '../solid.js';
import { dice, mix } from '../util.js';
// The carpenter's tools: everything a building in any place is put together from.
export const { rnd, rr, pick, again } = dice(29), T = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => M(x, y, z, ry, sx, sy, sz, rx, rz), PI = Math.PI;
export const PLASTER = ['#f7efdc', '#f3e6cf', '#efe3d2', '#f6e3cf'], SHUT = ['#4f7d52', '#b5483c', '#4f7391', '#c98a35', '#7a5b8c'], PETAL = ['#d9402f', '#e4573f', '#f0b9c0', '#f4d35e', '#ffffff', '#c86aa8'], BEAM = '#6d4630', TRIM = '#fbf5e8';
// a builder with its own front door at +z
export class House {
  constructor(S, h) { this.S = S; this.b = M(h.x, h.y + 0.02, h.z, h.ry); }
  put(g, c, m, lit) { this.S.put(g, c, this.b.clone().multiply(m), lit); }
  box(c, x, y, z, sx, sy, sz, r = [0, 0, 0], lit) { this.put(BOX, c, T(x, y, z, ...r, sx, sy, sz), lit); }
  at(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.b); }
  stones(w, d, y, n = 26) { this.box('#a39584', 0, y / 2 + 0.025, 0, w - 0.004, y + 0.05, d - 0.004); for (let k = 0; k < n; k++) { const s = k % 4, u = rr(-0.5, 0.5), c = pick(['#b8aa97', '#9f9181', '#c9bca8']); this.put(STONE, c, s < 2 ? T(u * w, rr(0, y), (s ? 1 : -1) * (d / 2 + 0.04), 0, 0, 0, rr(0.09, 0.17), rr(0.05, 0.09), 0.05) : T((s > 2 ? 1 : -1) * (w / 2 + 0.04), rr(0, y), u * d, 0, 0, 0, 0.05, rr(0.05, 0.09), rr(0.09, 0.17))); } }
  // a window with panes, shutters and a box of flowers
  win(x, y, z, side = 0, w = 0.36, h = 0.42, shut, pots = true) { const m = T(x, y, z, 0, side, 0), p = (g, c, a, b, e, sx, sy, sz, lit) => this.put(g, c, m.clone().multiply(T(a, b, e, 0, 0, 0, sx, sy, sz)), lit); p(BOX, TRIM, 0, 0, 0, w + 0.1, h + 0.1, 0.1); p(BOX, '#88a', 0, 0, 0.035, w, h, 0.05, true); p(BOX, TRIM, 0, 0, 0.055, 0.028, h, 0.04); p(BOX, TRIM, 0, 0.02, 0.055, w, 0.028, 0.04); if (shut) for (const s of [-1, 1]) p(BOX, shut, s * (w / 2 + 0.14), 0, 0.045, 0.18, h + 0.08, 0.035); if (pots) { p(BOX, '#8a5832', 0, -h / 2 - 0.09, 0.105, w + 0.14, 0.1, 0.16); const c = pick(PETAL); for (let k = 0; k < 9; k++) p(BALL, k % 3 === 2 ? '#6f9c46' : c, (k / 8 - 0.5) * (w + 0.08), -h / 2 - 0.025 + rr(-0.02, 0.05) * 0.5, 0.13 + rr(-0.03, 0.05), 0.045, 0.045, 0.045); } }
  door(x, z, c, w = 0.44, h = 0.8, arch) { this.box('#5f3b22', x, h / 2, z - 0.01, w + 0.1, h + 0.08, 0.1); this.box(c, x, h / 2 - 0.02, z + 0.035, w, h - 0.04, 0.05); if (arch) this.put(CYL, c, T(x, h - 0.04, z + 0.035, PI / 2, 0, 0, w / 2, 0.05, w / 2)); this.box('#88a', x, h * 0.72, z + 0.055, w * 0.5, 0.16, 0.02, [0, 0, 0], true); this.put(BALL, '#d8a840', T(x + w * 0.36, h * 0.46, z + 0.08, 0, 0, 0, 0.022, 0.022, 0.022)); this.box('#b9ad9b', x, 0, z + 0.24, w + 0.26, 0.14, 0.36); this.box('#88a', x + w / 2 + 0.16, h * 0.9, z + 0.09, 0.07, 0.11, 0.07, [0, 0, 0], true); this.box('#5f3b22', x + w / 2 + 0.16, h * 0.9, z + 0.01, 0.04, 0.05, 0.1); }
  // rows of tiles, each lapping the one below
  roof(w, d, y, rise, tones, { over = 0.32, end = 0.28, step = 0.2, cols = 9, thick = 0.05, x = 0, z = 0, turn = 0 } = {}) { const th = Math.atan2(rise, w / 2), L = Math.hypot(rise, w / 2) + over, rows = Math.round(L / step), D = d + end * 2, m = T(x, 0, z, 0, turn, 0); for (const s of [-1, 1]) for (let r = 0; r < rows; r++) { const a = ((r + 0.5) / rows) * L; for (let c = 0; c < cols; c++) { const zz = ((c + 0.5) / cols - 0.5) * D; this.put(BOX, pick(tones), m.clone().multiply(T(s * Math.cos(th) * a, y + rise + 0.05 - Math.sin(th) * a - 0.04 * (1 - (2 * zz / D) ** 2), zz, 0, 0, -s * (th - 0.09), L / rows + 0.05, thick, D / cols))); } } this.put(BOX, tones[0], m.clone().multiply(T(0, y + rise + 0.07, 0, 0, 0, 0, 0.16, 0.07, D))); }
  gable(w, d, y, rise, c, x = 0, z = 0, turn = 0) { const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rise)]), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); this.put(g, c, T(x, y, z, 0, turn, 0)); }
  chimney(x, y, z, h = 0.8, c = '#efe4cf') { this.box(c, x, y + h / 2, z, 0.3, h, 0.3); this.box('#9c8b7a', x, y + h, z, 0.4, 0.07, 0.4); smokes.push(this.at(x, y + h + 0.15, z)); }
  climb(x0, x1, y1, z, n, flower) { for (let k = 0; k < n; k++) { const y = Math.pow(rnd(), 0.85) * y1; ivy.push([this.at(mix(x0, x1, Math.pow(rnd(), 1 + y)), y, z), new THREE.Vector3(0, 0.3, 1).transformDirection(this.b), rnd() < 0.3, flower]); } }
}
