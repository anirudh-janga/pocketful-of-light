import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// Small, round animals. Each is a body and a head that can nod, facing +z and
// standing about one unit tall before scaling.
const tint = (g, c) => { const n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
const ball = (c, x, y, z, a, b = a, d = a, rx = 0, ry = 0, rz = 0) => { const m = Math.max(a, b, d), g = new THREE.SphereGeometry(1, m < 0.05 ? 7 : m < 0.13 ? 10 : 16, m < 0.05 ? 5 : m < 0.13 ? 8 : 12); g.scale(a, b, d); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return tint(g, c); };
const leg = (c, x, z, h, r) => { const g = new THREE.CylinderGeometry(r, r * 0.9, h, 10); g.translate(x, h / 2, z); return tint(g, c); };
const cone = (c, x, y, z, r, h, rx = 0) => { const g = new THREE.ConeGeometry(r, h, 10); g.rotateX(rx); g.translate(x, y, z); return tint(g, c); };
// one smooth fleece with soft curls, so no seams show between tufts
function fleece(c, x, y, z, a, b, d, curls = 46, deep = 0.13) {
  const g = new THREE.SphereGeometry(1, curls < 30 ? 22 : 46, curls < 30 ? 16 : 32), p = g.attributes.position, F = []; for (let i = 0; i < curls; i++) { const u = 1 - (2 * (i + 0.5)) / curls, r = Math.sqrt(1 - u * u), t = i * 2.39996; F.push([Math.cos(t) * r, u, Math.sin(t) * r]); }
  const w = Math.sqrt(4 * Math.PI / curls) * 0.62; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); let m = 9; for (const f of F) m = Math.min(m, Math.hypot(X - f[0], Y - f[1], Z - f[2])); const k = 1 - deep + deep * Math.sqrt(Math.max(0, 1 - (m / w) ** 2 * 0.8)); p.setXYZ(i, X * k * a + x, Y * k * b + y, Z * k * d + z); }
  g.computeVertexNormals(); return tint(g, c);
}
// how far out the skin of a ball is, r wide, at u and v of the way up and along it
export const onBall = (r, u, v) => r * Math.sqrt(Math.max(0, 1 - u * u - v * v)) - 0.01;
const eyes = (x, y, z, r) => [-1, 1].flatMap((s) => [ball('#2b2019', s * x, y, z, r * 0.8, r, r * 0.7), ball('#ffffff', s * x * 1.02, y + r * 0.4, z + r * 0.55, r * 0.3)]);
const cheeks = (x, y, z, r, c = '#f2a497') => [-1, 1].map((s) => ball(c, s * x, y, z, r, r * 0.65, r * 0.4));

// shapes that a place's own animals are made from (isle.animals)
export const MAKE = {
  sheep(wool = '#fffaf0', skin = '#5b463c') {
    const L = [-1, 1].flatMap((s) => [leg(skin, s * 0.16, 0.2, 0.3, 0.052), leg(skin, s * 0.16, -0.2, 0.3, 0.052)]);
    return { body: [...L, fleece(wool, 0, 0.52, 0, 0.39, 0.35, 0.47), fleece(wool, 0, 0.6, -0.46, 0.1, 0.1, 0.1, 14)], pivot: [0, 0.66, 0.36], head: [ball(skin, 0, 0, 0.13, 0.145, 0.165, 0.185, 0.35), fleece(wool, 0, 0.13, 0.05, 0.17, 0.12, 0.15, 20), ...[-1, 1].map((s) => ball(skin, s * 0.2, 0.03, 0.05, 0.1, 0.045, 0.06, 0, 0, s * -0.35)), ...eyes(0.085, 0.035, 0.272, 0.03), ball('#e9b3a4', 0, -0.065, 0.31, 0.035, 0.024, 0.02)] };
  },
  rabbit(fur = '#b98d63', pale = '#f6e6cf') {
    return { body: [ball(fur, 0, 0.3, -0.08, 0.27, 0.27, 0.34, -0.15), ball(pale, 0, 0.27, 0.13, 0.19, 0.2, 0.17), ball('#fffaf0', 0, 0.3, -0.43, 0.11), ...[-1, 1].flatMap((s) => [ball(fur, s * 0.2, 0.16, -0.12, 0.11, 0.16, 0.2), ball(pale, s * 0.19, 0.045, 0.02, 0.07, 0.05, 0.16), ball(pale, s * 0.09, 0.05, 0.24, 0.052, 0.055, 0.09)])], pivot: [0, 0.5, 0.16],
      head: [ball(fur, 0, 0.08, 0.05, 0.22, 0.2, 0.21), ball(pale, 0, 0.02, 0.19, 0.12, 0.09, 0.09), ball('#e58f86', 0, 0.065, 0.275, 0.028, 0.02, 0.018), ...eyes(0.135, 0.12, 0.2, 0.036), ...cheeks(0.155, 0.03, 0.18, 0.04), ...[-1, 1].flatMap((s) => [ball(fur, s * 0.095, 0.4, -0.02, 0.062, 0.22, 0.042, -0.12, 0, s * -0.16), ball('#f0b9a8', s * 0.095, 0.4, 0.014, 0.036, 0.165, 0.026, -0.12, 0, s * -0.16)])] };
  },
  duck(feather = '#fffaf0', wing = '#f1e6d2') {
    return { body: [ball(feather, 0, 0.33, -0.04, 0.26, 0.22, 0.36, -0.12), ball(feather, 0, 0.44, -0.37, 0.09, 0.07, 0.15, 0.6), ...[-1, 1].flatMap((s) => [ball(wing, s * 0.235, 0.37, -0.07, 0.05, 0.13, 0.25, -0.12), leg('#e8923a', s * 0.1, 0, 0.16, 0.024), ball('#e8923a', s * 0.1, 0.02, 0.06, 0.07, 0.02, 0.1)]), ball(feather, 0, 0.52, 0.2, 0.115, 0.2, 0.12, 0.2)], pivot: [0, 0.68, 0.23],
      head: [ball(feather, 0, 0.08, 0.02, 0.16, 0.155, 0.165), ball('#f0a23c', 0, 0.05, 0.2, 0.085, 0.034, 0.12), ...eyes(0.105, 0.115, 0.125, 0.028), ...cheeks(0.125, 0.04, 0.115, 0.032)] };
  },
  hen(feather = '#c9793f', wing = '#a85f30') {
    return { body: [ball(feather, 0, 0.42, 0, 0.29, 0.28, 0.33, -0.25), ball(feather, 0, 0.58, 0.18, 0.17, 0.24, 0.16, 0.15), ...[-0.35, 0, 0.35].map((a) => ball('#7d4526', a * 0.22, 0.66, -0.34, 0.055, 0.2, 0.1, -0.55, 0, -a)), ...[-1, 1].flatMap((s) => [ball(wing, s * 0.27, 0.45, -0.03, 0.05, 0.15, 0.21, -0.2), leg('#e8a33a', s * 0.1, 0.02, 0.2, 0.022), ball('#e8a33a', s * 0.1, 0.015, 0.07, 0.05, 0.016, 0.08)])], pivot: [0, 0.78, 0.2],
      head: [ball(feather, 0, 0.05, 0.01, 0.14, 0.145, 0.14), cone('#f0b03c', 0, 0.045, 0.18, 0.045, 0.12, Math.PI / 2), ...[-0.06, 0.01, 0.075].map((z, i) => ball('#d6443a', 0, 0.2 + (i === 1 ? 0.025 : 0), z, 0.026, 0.055, 0.042)), ball('#d6443a', 0, -0.05, 0.135, 0.032, 0.05, 0.028), ...eyes(0.095, 0.085, 0.095, 0.025)] };
  },
  chick(fluff = '#f9d65c') {
    return { body: [ball(fluff, 0, 0.36, 0, 0.32, 0.29, 0.33), ...[-1, 1].flatMap((s) => [ball('#efc343', s * 0.3, 0.38, -0.03, 0.05, 0.12, 0.17), leg('#e8923a', s * 0.11, 0, 0.12, 0.03), ball('#e8923a', s * 0.11, 0.02, 0.05, 0.06, 0.02, 0.09)])], pivot: [0, 0.6, 0.06], head: [ball(fluff, 0, 0.12, 0.02, 0.24, 0.23, 0.23), cone('#f0923a', 0, 0.1, 0.28, 0.05, 0.12, Math.PI / 2), ...eyes(0.13, 0.15, 0.185, 0.036), ...cheeks(0.17, 0.06, 0.16, 0.04)] };
  },
};
Object.assign(MAKE, {
  deer(coat = '#b57a4a', pale = '#f3e0c4', horns = 1, spots = 0) {
    const bits = []; if (horns) for (const s of [-1, 1]) for (const [x, y, z, l, r] of [[0.1, 0.3, -0.03, 0.17, -0.5], [0.17, 0.42, -0.022, 0.1, 0.25], [0.13, 0.33, -0.012, 0.08, 0.35]]) bits.push(ball('#8a6a4a', s * x, y, z, 0.016, l, 0.016, 0, 0, s * r));
    const dots = []; if (spots) for (const s of [-1, 1]) for (let k = 0; k < 7; k++) dots.push(ball('#fff3df', s * onBall(0.2, (0.08 + (k % 2) * 0.06) / 0.2, (k * 0.065 - 0.22) / 0.36), 0.68 + (k % 2) * 0.06, -0.24 + k * 0.065, 0.03, 0.02, 0.02));
    return { body: [ball(coat, 0, 0.6, -0.02, 0.2, 0.2, 0.36), ball(pale, 0, 0.51, 0, 0.15, 0.13, 0.28), ball(coat, 0, 0.77, 0.29, 0.1, 0.22, 0.11, 0.42), ball(pale, 0, 0.68, -0.37, 0.05, 0.08, 0.05, -0.4), ...dots, ...[-1, 1].flatMap((s) => [-0.2, 0.2].flatMap((z) => [leg(coat, s * 0.1, z, 0.5, 0.036), leg('#4f3626', s * 0.1, z, 0.07, 0.042)]))], pivot: [0, 0.9, 0.34],
      head: [ball(coat, 0, 0.09, 0.05, 0.13, 0.13, 0.15), ball(pale, 0, 0.03, 0.18, 0.075, 0.065, 0.1), ball('#3a2a20', 0, 0.06, 0.275, 0.028, 0.02, 0.018), ...eyes(0.098, 0.105, 0.125, 0.029), ...cheeks(0.1, 0.045, 0.13, 0.025), ...[-1, 1].flatMap((s) => [ball(coat, s * 0.17, 0.17, -0.02, 0.1, 0.052, 0.03, 0, 0, s * 0.45), ball('#f0c3ac', s * 0.172, 0.172, 0.008, 0.065, 0.03, 0.02, 0, 0, s * 0.45)]), ...bits] };
  },
  fox(coat = '#d9722f', pale = '#fff4e2') {
    return { body: [ball(coat, 0, 0.34, -0.02, 0.19, 0.19, 0.32), ball(pale, 0, 0.37, 0.22, 0.13, 0.16, 0.12), ball(coat, 0, 0.36, -0.5, 0.125, 0.13, 0.29, 0.35), ball(pale, 0, 0.46, -0.74, 0.09, 0.085, 0.13, 0.35), ...[-1, 1].flatMap((s) => [leg('#4a3027', s * 0.1, 0.17, 0.26, 0.04), leg('#4a3027', s * 0.1, -0.2, 0.26, 0.04)])], pivot: [0, 0.54, 0.24],
      head: [ball(coat, 0, 0.08, 0.05, 0.19, 0.155, 0.17), ball(pale, 0, 0.025, 0.17, 0.12, 0.075, 0.1), ball(coat, 0, 0.065, 0.24, 0.05, 0.04, 0.09), ball('#2b2019', 0, 0.07, 0.33, 0.027, 0.022, 0.02), ...eyes(0.11, 0.115, 0.18, 0.026), ...[-1, 1].flatMap((s) => [cone(coat, s * 0.12, 0.26, 0.0, 0.075, 0.19), cone('#4a3027', s * 0.12, 0.3, 0.0, 0.044, 0.115)])] };
  },
  hedgehog() {
    return { body: [fleece('#7a5a42', 0, 0.36, -0.06, 0.36, 0.32, 0.42, 110, 0.2), ball('#e8cda9', 0, 0.2, 0.1, 0.25, 0.16, 0.3), ...[-1, 1].flatMap((s) => [ball('#c99f78', s * 0.14, 0.04, 0.2, 0.05, 0.04, 0.08), ball('#c99f78', s * 0.14, 0.04, -0.16, 0.05, 0.04, 0.08)])], pivot: [0, 0.28, 0.3], head: [ball('#f0d8b6', 0, 0, 0.04, 0.17, 0.15, 0.17), ball('#f0d8b6', 0, -0.02, 0.2, 0.07, 0.06, 0.1), ball('#2b2019', 0, 0, 0.3, 0.035), ...eyes(0.095, 0.05, 0.165, 0.03), ...cheeks(0.12, -0.03, 0.145, 0.035), ...[-1, 1].map((s) => ball('#c99f78', s * 0.13, 0.13, 0, 0.05, 0.05, 0.03))] };
  },
  bird(back = '#5b8fc0', breast = '#f0a35c') { return { body: [ball(back, 0, 0.36, 0, 0.27, 0.27, 0.33, -0.2), ball(breast, 0, 0.33, 0.1, 0.22, 0.23, 0.25), ball(back, 0, 0.4, -0.4, 0.09, 0.035, 0.2, 0.25), ...[-1, 1].map((s) => leg('#8a6a4a', s * 0.08, 0.03, 0.12, 0.016))], pivot: [0, 0.6, 0.12], head: [ball(back, 0, 0.04, 0, 0.2, 0.19, 0.19), ball(breast, 0, -0.02, 0.08, 0.14, 0.12, 0.13), cone('#e8a33a', 0, 0.02, 0.23, 0.035, 0.11, Math.PI / 2), ...eyes(0.115, 0.07, 0.135, 0.032)] }; },
});
// a bent tube through a few points: necks and tails
const tube = (c, pts, r) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 12, r, 8); return tint(g, c); };
Object.assign(MAKE, {
  cow(coat = '#fff8ea', patch = '#a5683c') {
    return { body: [ball(coat, 0, 0.62, 0, 0.29, 0.29, 0.5), ball(patch, 0.13, 0.7, 0.14, 0.19, 0.23, 0.2), ball(patch, -0.12, 0.68, -0.22, 0.2, 0.24, 0.22), ball(coat, 0, 0.74, 0.42, 0.16, 0.2, 0.19, 0.5), ball('#f0b3a6', 0, 0.36, -0.2, 0.12, 0.09, 0.13), tube(coat, [[0, 0.78, -0.48], [0, 0.72, -0.57], [0, 0.42, -0.57]], 0.018), ball(patch, 0, 0.38, -0.57, 0.04, 0.08, 0.04), ...[-1, 1].flatMap((s) => [-0.3, 0.3].flatMap((z) => [leg(coat, s * 0.17, z, 0.45, 0.06), leg('#5b463c', s * 0.17, z, 0.08, 0.067)]))], pivot: [0, 0.86, 0.52],
      head: [ball(patch, 0, 0.04, 0.09, 0.16, 0.17, 0.17), ball(coat, 0, 0.07, 0.17, 0.06, 0.13, 0.12), ball('#f2bfae', 0, -0.05, 0.25, 0.125, 0.09, 0.1), ...[-1, 1].flatMap((s) => [ball('#8a5a50', s * 0.05, -0.035, 0.34, 0.018), ball(patch, s * 0.24, 0.08, 0.02, 0.11, 0.05, 0.04, 0, 0, s * -0.25), tube('#efe3c4', [[s * 0.1, 0.17, 0.03], [s * 0.19, 0.22, 0.04], [s * 0.2, 0.31, 0.05]], 0.026)]), ...eyes(0.125, 0.08, 0.2, 0.03), tube('#a8442f', [[-0.14, -0.1, 0.02], [0, -0.2, 0.05], [0.14, -0.1, 0.02]], 0.02), ball('#e0ac3a', 0, -0.25, 0.07, 0.055, 0.06, 0.055)] };
  },
  goat(coat = '#fffaf0', dark = '#7a5a44') {
    return { body: [ball(coat, 0, 0.52, 0, 0.2, 0.2, 0.34), ball(dark, 0, 0.6, -0.12, 0.185, 0.15, 0.2), ball(coat, 0, 0.64, 0.28, 0.11, 0.18, 0.12, 0.45), ball(dark, 0, 0.7, -0.34, 0.04, 0.1, 0.05, -0.5), ...[-1, 1].flatMap((s) => [-0.19, 0.19].flatMap((z) => [leg(coat, s * 0.11, z, 0.42, 0.038), leg(dark, s * 0.11, z, 0.07, 0.044)]))], pivot: [0, 0.78, 0.34],
      head: [ball(coat, 0, 0.05, 0.05, 0.115, 0.12, 0.14), ball(coat, 0, 0, 0.17, 0.075, 0.065, 0.1), ball('#c98f80', 0, 0.02, 0.265, 0.03, 0.02, 0.02), cone(coat, 0, -0.1, 0.17, 0.04, 0.16, Math.PI), ...eyes(0.09, 0.075, 0.125, 0.025), ...[-1, 1].flatMap((s) => [ball(dark, s * 0.16, 0.03, 0.0, 0.085, 0.035, 0.035, 0, 0, s * -0.5), tube('#a08a6a', [[s * 0.05, 0.14, 0.03], [s * 0.075, 0.27, -0.02], [s * 0.1, 0.3, -0.13]], 0.022)])] };
  },
  swan(feather = '#fffdf7', beak = '#e8803a', young = 0) {
    return { body: [ball(feather, 0, 0.16, 0, 0.27, 0.19, 0.42), ball(feather, 0, 0.28, -0.36, 0.13, 0.1, 0.2, 0.7), ...[-1, 1].map((s) => ball(young ? '#c9c0b2' : '#f6f1e6', s * 0.17, 0.28, -0.08, 0.11, 0.17, 0.32, 0.18, 0, s * 0.3))], pivot: [0, 0.22, 0.32],
      head: [tube(feather, young ? [[0, 0, 0], [0, 0.12, 0.05], [0, 0.24, 0.02]] : [[0, -0.02, -0.02], [0, 0.16, 0.12], [0, 0.36, 0.06], [0, 0.55, 0.03], [0, 0.64, 0.1]], young ? 0.075 : 0.065), ...[ball(feather, 0, young ? 0.3 : 0.65, 0.13, 0.095, 0.09, 0.115), cone(beak, 0, young ? 0.28 : 0.625, 0.29, 0.045, 0.16, Math.PI / 2 + 0.15), ball('#2b2019', 0, young ? 0.32 : 0.665, 0.225, 0.04, 0.035, 0.03)], ...eyes(0.075, young ? 0.33 : 0.68, 0.185, 0.02)] };
  },
  squirrel(fur = '#b9562c', pale = '#fbe8cf') {
    return { body: [ball(fur, 0, 0.3, 0, 0.19, 0.25, 0.2, 0.15), ball(pale, 0, 0.3, 0.1, 0.13, 0.19, 0.12), ...[ball(fur, 0, 0.3, -0.24, 0.12, 0.22, 0.13, -0.2), ball(fur, 0, 0.58, -0.3, 0.145, 0.2, 0.15, 0.2), ball(fur, 0, 0.76, -0.2, 0.12, 0.1, 0.13)], ...[-1, 1].flatMap((s) => [ball(fur, s * 0.15, 0.13, 0.04, 0.09, 0.12, 0.14), ball(fur, s * 0.12, 0.038, 0.14, 0.05, 0.04, 0.1), ball(fur, s * 0.1, 0.33, 0.17, 0.04, 0.045, 0.09)]), ball('#8a5a32', 0, 0.34, 0.25, 0.055, 0.065, 0.055)], pivot: [0, 0.52, 0.06],
      head: [ball(fur, 0, 0.08, 0.03, 0.155, 0.14, 0.16), ball(pale, 0, 0.03, 0.13, 0.08, 0.06, 0.07), ball('#3a2a20', 0, 0.06, 0.2, 0.02), ...eyes(0.095, 0.1, 0.13, 0.032), ...[-1, 1].map((s) => cone(fur, s * 0.09, 0.26, 0, 0.045, 0.17))] };
  },
  marmot(fur = '#9a7650', pale = '#e2c79c') {
    return { body: [ball(fur, 0, 0.36, 0, 0.23, 0.34, 0.22), ball(pale, 0, 0.36, 0.1, 0.16, 0.26, 0.14), ball('#5b4230', 0, 0.1, -0.24, 0.07, 0.06, 0.2), ...[-1, 1].flatMap((s) => [ball(fur, s * 0.14, 0.06, 0.1, 0.08, 0.06, 0.14), ball(fur, s * 0.15, 0.42, 0.17, 0.05, 0.1, 0.06, -0.5)])], pivot: [0, 0.66, 0.02],
      head: [ball(fur, 0, 0.07, 0.03, 0.17, 0.155, 0.17), ball(pale, 0, 0.01, 0.14, 0.095, 0.07, 0.08), ball('#3a2a20', 0, 0.05, 0.22, 0.028, 0.02, 0.018), ...eyes(0.1, 0.1, 0.15, 0.028), ...cheeks(0.125, 0.015, 0.13, 0.03), ...[-1, 1].map((s) => ball(fur, s * 0.13, 0.19, 0, 0.045, 0.045, 0.03))] };
  },
  cat(fur = '#e39a4c', pale = '#fff4e0') {
    return { body: [ball(fur, 0, 0.27, -0.05, 0.19, 0.27, 0.22, -0.25), ball(pale, 0, 0.32, 0.09, 0.12, 0.19, 0.1), tube(fur, [[0.05, 0.07, -0.22], [0.24, 0.06, -0.16], [0.28, 0.06, 0.05], [0.18, 0.06, 0.2]], 0.045), ...[-1, 1].flatMap((s) => [leg(pale, s * 0.075, 0.12, 0.26, 0.042), ball(pale, s * 0.075, 0.03, 0.16, 0.05, 0.035, 0.07), ball(fur, s * 0.14, 0.11, -0.05, 0.09, 0.11, 0.15)])], pivot: [0, 0.53, 0.06],
      head: [ball(fur, 0, 0.07, 0.02, 0.17, 0.145, 0.145), ball(pale, 0, 0.02, 0.12, 0.085, 0.06, 0.06), ball('#e58f86', 0, 0.05, 0.175, 0.02, 0.015, 0.015), ...eyes(0.08, 0.09, 0.125, 0.03), ...[-1, 1].map((s) => cone(fur, s * 0.105, 0.225, 0, 0.06, 0.13))] };
  },
  eagle(brown = '#6a4a30', pale = '#f4e6c8') { return { body: [ball(brown, 0, 0, 0, 0.13, 0.12, 0.36), ball(brown, 0, 0, -0.42, 0.14, 0.02, 0.18)], pivot: [0, 0.03, 0.34], head: [ball(pale, 0, 0, 0.03, 0.09, 0.085, 0.12), cone('#e8a33a', 0, -0.01, 0.18, 0.035, 0.1, Math.PI / 2 + 0.3), ...eyes(0.065, 0.025, 0.09, 0.016)] }; },
});
export const shapes = { ball, leg, cone, fleece, eyes, cheeks, tube, tint, onBall };
export const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); const cache = new Map();
export function animal(kind, size, ...colours) {
  const key = kind + colours; if (!cache.has(key)) { const m = MAKE[kind](...colours); cache.set(key, { body: mergeGeometries(m.body), head: mergeGeometries(m.head), pivot: m.pivot }); }
  const c = cache.get(key), g = new THREE.Group(); g.add(new THREE.Mesh(c.body, mat), new THREE.Mesh(c.head, mat)); g.children[1].position.fromArray(c.pivot); g.children.forEach((o) => { o.castShadow = o.receiveShadow = true; }); g.scale.setScalar(size * 0.8); return g;
}
// a wing or petal of cloth-thin colour, hinged at x = 0
export const flap = (c, w, d, n) => { const s = new THREE.Shape(); s.moveTo(0, -d / 2); s.quadraticCurveTo(w * 0.7, -d * 0.6, w, d * n); s.quadraticCurveTo(w * 0.5, d * 0.65, 0, d / 2); const g = new THREE.ShapeGeometry(s, 8); g.rotateX(-Math.PI / 2); return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })); };
export const thorax = () => new THREE.Mesh(ball('#4a3027', 0, 0, 0, 0.007, 0.007, 0.05), mat);
