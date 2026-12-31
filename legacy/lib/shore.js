import * as THREE from 'three';
import { M, BOX, CYL, CONE, BALL } from '../solid.js';
// Things that stand at the edge of the water, or float on it: a jetty, water
// lilies, and what the tide leaves on the sand. Each draws one thing where it is told.
const PLANK = ['#b08a5f', '#a57f55', '#bb946a'];
const PAD = ['#5f9a52', '#6fa85a', '#538a4c'];

// J: where it leaves the shore (x, z), which way it runs (dx, dz), its length, and the height of its boards
export function jetty(S, J, { pick, rr }) {
  const turn = -Math.atan2(J.dz, J.dx);
  const at = (d, s) => [J.x + J.dx * d - J.dz * s, J.z + J.dz * d + J.dx * s];
  for (let k = -6; k < J.len / 0.22; k++) {
    const [x, z] = at(k * 0.22, 0);
    S.put(BOX, pick(PLANK), M(x, J.y + rr(-0.008, 0.008), z, turn, 0.205, 0.055, 1.25));
  }
  for (const s of [-0.45, 0.45]) { // two beams carry the boards
    const [x, z] = at((J.len - 1.32) / 2, s);
    S.put(BOX, '#7a5a40', M(x, J.y - 0.054, z, turn, J.len + 1.32, 0.07, 0.07));
  }
  for (let k = 0; k < 5; k++) {
    for (const s of [-0.58, 0.58]) {
      const [x, z] = at(0.4 + k * 1.4, s);
      S.put(CYL, '#7a5a40', M(x, J.y - 0.75, z, 0, 0.075, 2.1, 0.075));
      S.put(CYL, '#e9dfc6', M(x, J.y + 0.31, z, 0, 0.08, 0.03, 0.08));
    }
  }
  const [x, z] = at(J.len - 0.3, 0.45);
  S.put(CYL, '#3f5b48', M(x, J.y + 0.7, z, 0, 0.03, 1.4, 0.03));
  S.put(BOX, '#88a', M(x, J.y + 1.45, z, turn, 0.15, 0.21, 0.15), true);
  S.put(CONE, '#3f5b48', M(x, J.y + 1.62, z, 0, 0.15, 0.13, 0.15));
}

export function lilyPad(S, x, y, z, size, turn, pick) {
  S.put(new THREE.CylinderGeometry(1, 0.94, 1, 14, 1, false, turn, 5.7), pick(PAD), M(x, y, z, 0, size, 0.018, size));
}
export function whiteLily(S, x, y, z) {
  for (let j = 0; j < 7; j++) {
    const a = j * 0.9;
    S.put(BALL, '#fff6f2', M(x + Math.cos(a) * 0.05, y - 0.012, z + Math.sin(a) * 0.05, -a, 0.05, 0.016, 0.026, 0, 0.5));
  }
}
export function pinkLily(S, x, z, colour) {
  for (let j = 0; j < 11; j++) {
    const outer = j < 6;
    const a = j * 0.571 * (outer ? 1.833 : 1), t = outer ? 0.75 : 0.35;
    const px = x + Math.cos(a) * 0.05 * (1 + t), pz = z + Math.sin(a) * 0.05 * (1 + t);
    S.put(BALL, colour, M(px, 0.062, pz, -a, 0.05, 0.016, 0.026, 0, 0.9 - t));
  }
  S.put(BALL, '#f2c230', M(x, 0.05, z, 0, 0.042));
}

export const STAR = ['#e86f5a', '#f4a261', '#d8604a'], SHELL = ['#fdf3e2', '#f4b6c2', '#e3c89f'];
export function starfish(S, x, y, z, turn, colour) {
  for (let j = 0; j < 5; j++) {
    const a = turn + j * 1.257;
    S.put(BALL, colour, M(x + Math.cos(a) * 0.07, y + 0.02, z + Math.sin(a) * 0.07, -a, 0.08, 0.022, 0.03));
  }
}
export const shell = (S, x, y, z, turn, colour) => S.put(BALL, colour, M(x, y + 0.03, z, turn, 0.08, 0.045, 0.065));
export const driftwood = (S, x, y, z, turn, long) =>
  S.put(CYL, '#b9a58a', M(x, y + 0.06, z, turn, 0.06, long, 0.06, 0, 1.52));
