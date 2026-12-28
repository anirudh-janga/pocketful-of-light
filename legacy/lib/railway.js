import * as THREE from 'three';
import { M, BOX } from '../solid.js';
// The pieces a railway is built from. Each is drawn in a `frame`: a place on the
// line, with x along the rails and y = 0 at the top of them. track.js decides
// which piece goes where. `any` holds the dice the colours are picked with.
const SLEEPER = ['#6d4a35', '#7b563c', '#5f4231'];
const GRAVEL = ['#a39b93', '#aaa29a', '#9c958e'];
const VOUSSOIR = ['#c4b498', '#b5a489', '#bdac91'];
export const STONE = ['#c9b79c', '#c5b297', '#ccba9f', '#c7b499']; // where a place names no stone of its own
export const PITCH = 3.6; // from one arch to the next
const RADIUS = PITCH / 2 - 0.42;
const on = (frame, ...a) => frame.clone().multiply(M(...a));
const laid = (S, geometry, colour, m) => S.put(geometry, colour, m, false, true);

// one sleeper and the length of rail over it
export function sleeper(S, frame, long, { pick, rr }) {
  S.put(BOX, pick(SLEEPER), on(frame, 0, -0.08, rr(-0.02, 0.02), 0, 0.17, 0.1, 0.86));
  for (const side of [-0.18, 0.18]) S.put(BOX, '#a7a29c', on(frame, 0, -0.02, side, 0, long, 0.06, 0.05));
}
// a bank of gravel in three steps, `gap` high, where a dip is too short for a bridge
export function bank(S, frame, long, gap, { pick }) {
  for (const [wide, y] of [[1.1, 0.12], [1.5, 0.34], [1.9, 0.56]]) {
    const high = gap + 0.3 - y;
    if (high > 0) S.put(BOX, pick(GRAVEL), on(frame, 0, -y - high / 2, 0, 0, long, high, wide));
  }
}
export const deck = (S, frame, long) => S.put(BOX, '#b9aa95', on(frame, 0, -0.2, 0, 0, long, 0.2, 1.5));

const ARCH = (() => {
  const half = PITCH / 2, shape = new THREE.Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(half, 0);
  shape.lineTo(half, -2.1);
  shape.lineTo(RADIUS, -2.1);
  shape.absarc(0, -2.1, RADIUS, 0, Math.PI, false);
  shape.lineTo(-half, -2.1);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: 1.7, bevelEnabled: false, curveSegments: 14 });
  g.translate(0, 0, -0.85);
  return g;
})();
// one arch of a viaduct, with its ring of cut stones and the walls above. k counts along the bridge
export function arch(S, frame, k, stone, wide = PITCH) {
  const stretch = wide / PITCH, r = RADIUS + 0.15;
  laid(S, ARCH, stone[k % 4], on(frame, 0, -0.3, 0, 0, stretch * 1.004, 1, 1));
  for (const side of [-0.86, 0.86]) {
    for (let j = 0; j < 13; j++) {
      const a = ((j + 0.5) / 13) * Math.PI, key = j === 6; // the keystone stands proud
      const x = Math.cos(a) * r * wide / PITCH, y = -2.4 + Math.sin(a) * r + (key ? 0.05 : 0);
      const size = [key ? 0.46 : 0.33, (Math.PI * (RADIUS + 0.29)) / 13, key ? 0.16 : 0.1 + (j % 2) * 0.012];
      S.put(BOX, VOUSSOIR[(j * 2 + k) % 3], on(frame, x, y, side, 0, ...size, 0, a), false, false);
    }
  }
  for (const side of [-0.92, 0.92]) {
    laid(S, BOX, '#d3c2a7', on(frame, 0, -0.12, side, 0, wide * 1.01, 0.46, 0.16));
    S.put(BOX, '#e6d8bf', on(frame, 0, 0.13, side, 0, wide * 1.01, 0.07, 0.24));
    S.put(BOX, '#b8a488', on(frame, 0, -0.42, side, 0, wide * 1.01, 0.12, 0.3));
  }
}
// the leg between two arches, standing on ground `gap` below the rails
export function pier(S, frame, colour, gap) {
  const high = gap - 1.4, e = frame.elements, turn = Math.atan2(-e[2], e[0]);
  const at = (y, wide, h, deep) => M(e[12], e[13] + y, e[14], turn, wide, h, deep);
  laid(S, BOX, colour, at(-2.4 - high / 2, 0.84, high, 1.75));
  S.put(BOX, '#dccbb0', at(-2.4, 1.05, 0.16, 1.95));
  if (high > 2) laid(S, BOX, '#b3a087', at(-gap + 0.15, 1.2, 0.9, 2.15));
}

const MOUTH = (() => {
  const face = new THREE.Shape(), hole = new THREE.Path();
  face.moveTo(-3.4, -0.6);
  face.lineTo(3.4, -0.6);
  face.lineTo(3.0, 2.7);
  face.lineTo(-3.0, 2.7);
  face.closePath();
  hole.moveTo(1.06, -0.6);
  hole.lineTo(1.06, 1.12);
  hole.absarc(0, 1.12, 1.06, 0, Math.PI, false);
  hole.lineTo(-1.06, -0.6);
  face.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(face, { depth: 4.4, bevelEnabled: false, curveSegments: 16 });
  g.translate(0, 0, -2.2);
  g.rotateY(Math.PI / 2);
  return g;
})();
// the stone front of a tunnel. `into` is 1 if the hill lies ahead along the line, -1 if behind
export function mouth(S, frame, into) {
  laid(S, MOUTH, '#c4b196', on(frame, 0, 0, 0));
  S.put(BOX, '#e0d0b4', on(frame, 0, 2.75, 0, 0, 4.7, 0.22, 6.5));
  for (let k = 0; k < 11; k++) {
    const a = (k / 10) * Math.PI, y = 1.12 + Math.sin(a) * 1.24, z = Math.cos(a) * 1.24;
    S.put(BOX, k % 2 ? '#d9c8ac' : '#b39c84', on(frame, -into * 2.22, y, z, 0, 0.12, 0.37, 0.33, -a));
  }
}

// a stretch of viaduct on its own: `n` arches over a valley that is `deep` in the middle
export function viaduct(S, n, deep, stone, any) {
  const at = (x) => M(x, 0, 0), long = 0.45;
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * PITCH;
    arch(S, at(x), k, stone);
    if (k) pier(S, at(x - PITCH / 2), stone[k % 4], 2.4 + (deep - 2.4) * Math.sin((k / n) * Math.PI));
  }
  for (let x = (-n * PITCH + long) / 2; x < (n * PITCH) / 2; x += long) {
    deck(S, at(x), long);
    sleeper(S, at(x), long, any);
  }
}
