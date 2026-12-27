import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// Small, round animals. Each is a body and a head that can nod, facing +z and
// standing about one unit tall before scaling.
const tint = (g, c) => { const n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
const ball = (c, x, y, z, a, b = a, d = a, rx = 0, ry = 0, rz = 0) => { const g = new THREE.SphereGeometry(1, 22, 16); g.scale(a, b, d); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return tint(g, c); };
const leg = (c, x, z, h, r) => { const g = new THREE.CylinderGeometry(r, r * 0.9, h, 10); g.translate(x, h / 2, z); return tint(g, c); };
const cone = (c, x, y, z, r, h, rx = 0) => { const g = new THREE.ConeGeometry(r, h, 10); g.rotateX(rx); g.translate(x, y, z); return tint(g, c); };
// one smooth fleece with soft curls, so no seams show between tufts
function fleece(c, x, y, z, a, b, d, curls = 46, deep = 0.13) {
  const g = new THREE.SphereGeometry(1, 72, 52), p = g.attributes.position, F = []; for (let i = 0; i < curls; i++) { const u = 1 - (2 * (i + 0.5)) / curls, r = Math.sqrt(1 - u * u), t = i * 2.39996; F.push([Math.cos(t) * r, u, Math.sin(t) * r]); }
  const w = Math.sqrt(4 * Math.PI / curls) * 0.62; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); let m = 9; for (const f of F) m = Math.min(m, Math.hypot(X - f[0], Y - f[1], Z - f[2])); const k = 1 - deep + deep * Math.sqrt(Math.max(0, 1 - (m / w) ** 2 * 0.8)); p.setXYZ(i, X * k * a + x, Y * k * b + y, Z * k * d + z); }
  g.computeVertexNormals(); return tint(g, c);
}
const eyes = (x, y, z, r) => [-1, 1].flatMap((s) => [ball('#2b2019', s * x, y, z, r * 0.8, r, r * 0.7), ball('#ffffff', s * x * 1.02, y + r * 0.4, z + r * 0.55, r * 0.3)]);
const cheeks = (x, y, z, r, c = '#f2a497') => [-1, 1].map((s) => ball(c, s * x, y, z, r, r * 0.65, r * 0.4));

const MAKE = {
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
    const bits = []; if (horns) for (const s of [-1, 1]) for (const [x, y, z, l, r] of [[0.1, 0.3, -0.03, 0.17, -0.5], [0.17, 0.42, 0.0, 0.1, 0.25], [0.13, 0.33, 0.03, 0.08, 0.35]]) bits.push(ball('#8a6a4a', s * x, y, z, 0.016, l, 0.016, 0, 0, s * r));
    const dots = []; if (spots) for (const s of [-1, 1]) for (let k = 0; k < 7; k++) dots.push(ball('#fff3df', s * 0.165, 0.68 + (k % 2) * 0.06, -0.24 + k * 0.065, 0.03, 0.02, 0.02));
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
const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), cache = new Map();
function animal(kind, size, ...colours) {
  const key = kind + colours; if (!cache.has(key)) { const m = MAKE[kind](...colours); cache.set(key, { body: mergeGeometries(m.body), head: mergeGeometries(m.head), pivot: m.pivot }); }
  const c = cache.get(key), g = new THREE.Group(); g.add(new THREE.Mesh(c.body, mat), new THREE.Mesh(c.head, mat)); g.children[1].position.fromArray(c.pivot); g.children.forEach((o) => { o.castShadow = o.receiveShadow = true; }); g.scale.setScalar(size * 0.8); return g;
}

// Who lives where. x, z, and for sheep the way they face.
const SHEEP = [[42.45, 20.15, 0.5, 0.62], [43.3, 21.75, -1.0, 0.62], [42.95, 19.7, -0.5, 0.4], [41.05, 21.3, -0.5, 0.42], [43.05, 22.5, -1.9, 0.4], [34.9, 6.9, 1.1, 0.62], [33.9, 7.5, 0.3, 0.6], [35.4, 7.7, 1.6, 0.4], [-51.6, 20.9, 0.2, 0.7], [-50.2, 20.3, -0.9, 0.7], [-50.9, 19.7, -0.3, 0.45], [-48.3, 18.8, 0.6, 0.7], [22.6, 27.7, 0.4, 0.62], [23.5, 27, -0.6, 0.62], [23.1, 27.9, 1.2, 0.4]];
const RABBITS = [[41.0, 21.95, 0], [41.75, 20.75, 1], [42.1, 23.0, 2], [37.9, 6.75, 1], [37.4, 7.4, 0], [-52.6, 21.7, 2], [24.2, 28.2, 1]];
const FUR = [['#b98d63', '#f6e6cf'], ['#fffaf0', '#ffffff'], ['#8f8279', '#eee5da']];
const DUCKS = { x: 42.95, z: 20.7, dx: 0.66, dz: -0.75, a: 0.95, b: 0.17 }, HENS = [[41.75, 21.95], [37.6, 6.7]];
// the grass is nibbled short wherever they wander
export const grazed = (x, z) => { let d = 9; for (const [a, b, , s] of SHEEP) d = Math.min(d, Math.hypot(a - x, b - z) / (s * 1.25)); for (const [a, b] of RABBITS) d = Math.min(d, Math.hypot(a - x, b - z) / 0.42); for (const [a, b] of HENS) d = Math.min(d, Math.hypot(a - x, b - z) / 0.5); return Math.min(1, 0.22 + Math.max(0, d - 0.8) * 1.1); };

export function animals(scene, hAt) {
  let train = null; const calm = (o, x = o.position.x, z = o.position.z) => { const d = train ? Math.hypot(train.x - x, train.z - z) : 99; return d < 21 ? 1 : 0; }; // 1 while the train is close
  const lookUp = (o, h, k) => { const g = Math.atan2(train.x - o.position.x, train.z - o.position.z) - o.rotation.y, a = Math.atan2(Math.sin(g), Math.cos(g)); h.rotation.x *= 1 - k; h.rotation.y += (Math.max(-1.1, Math.min(1.1, a)) - h.rotation.y) * k; };
  const run = [], put = (g, x, z, y = 0) => { g.position.set(x, hAt(x, z) + y, z); }, add = (g, f) => { scene.add(g); let k = 0, was = 0; run.push((t) => { f(g, g.children[1], t); const dt = Math.min(0.1, Math.max(0, t - was)); was = t; k += (calm(g) - k) * (1 - Math.exp(-dt * 2.5)); if (k > 0.01) lookUp(g, g.children[1], k); }); };
  const nod = (t, i, down) => { const k = Math.sin(t * 0.45 + i * 1.9); return k > -0.15 ? down * Math.min(1, (k + 0.15) * 4) + Math.sin(t * 5 + i) * 0.06 : Math.sin(t * 0.9 + i) * 0.08; }; // nibble, then look up
  SHEEP.forEach(([x, z, r, s], i) => { const g = animal('sheep', s, ...(i % 5 === 4 ? ['#d9c3a5', '#4f3d34'] : s < 0.5 ? ['#fffaf0', '#f2d3bd'] : [])); put(g, x, z); add(g, (o, h, t) => { o.rotation.y = r + Math.sin(t * 0.21 + i) * 0.16; h.rotation.set(nod(t, i, 0.85), Math.sin(t * 0.6 + i) * 0.2, 0); if (s < 0.5) { const j = (t * 0.32 + i * 0.37) % 1; put(o, x, z, j < 0.16 ? Math.abs(Math.sin((j / 0.16) * 6.283)) * 0.1 : 0); } }); });
  RABBITS.forEach(([x, z, f], i) => { const g = animal('rabbit', 0.33, ...FUR[f]); add(g, (o, h, t) => { const c = t * 0.42 + i * 0.7, n = Math.floor(c), u = Math.min(1, (c - n) * 3.2), a = (n + u) * 0.9 + i, R = 0.24; put(o, x + Math.cos(a) * R, z + Math.sin(a) * R, Math.sin(u * Math.PI) * 0.11); o.rotation.set(Math.sin(u * 6.283) * -0.22, -a, 0, 'YXZ'); h.rotation.set(u < 1 ? 0 : Math.sin(t * 9 + i) * 0.035, Math.sin(t * 0.7 + i) * 0.3, 0); }); });
  const walk = (g, i, lag) => add(g, (o, h, t) => { const D = DUCKS, a = t * 0.3 - lag, p = (q) => { const u = Math.cos(q) * D.a, v = Math.sin(q) * D.b; return [D.x + D.dx * u - D.dz * v, D.z + D.dz * u + D.dx * v]; }, [x, z] = p(a), [x2, z2] = p(a + 0.12); put(o, x, z, 0.035 + Math.abs(Math.sin(t * 7 + i)) * 0.012); o.rotation.set(0, Math.atan2(x2 - x, z2 - z), Math.sin(t * 7 + i) * 0.09, 'YXZ'); h.rotation.x = Math.sin(t * 7 + i) * 0.05; });
  walk(animal('duck', 0.36), 0, 0); for (let k = 0; k < 4; k++) walk(animal('duck', 0.19, '#fae07a', '#f0cf5a'), k + 1, 0.4 + k * 0.36);
  HENS.forEach(([x, z], n) => { const g = animal('hen', 0.36, ...(n ? ['#fffaf0', '#efe3cd'] : [])); put(g, x, z); add(g, (o, h, t) => { o.rotation.y = -0.4 + n * 1.4 + Math.sin(t * 0.3) * 0.5; h.rotation.x = Math.max(0, Math.sin(t * 1.1 + n)) ** 3 * 1.1; });
    for (let k = 0; k < 4; k++) add(animal('chick', 0.17), (o, h, t) => { const a = k * 1.7 + n + Math.sin(t * 0.33 + k * 2) * 0.7, R = 0.27 + (k % 2) * 0.09, go = Math.cos(t * 0.33 + k * 2); put(o, x + Math.cos(a) * R, z + Math.sin(a) * R, Math.abs(Math.sin(t * 9 + k)) * 0.018 * Math.abs(go)); o.rotation.y = -a + (go < 0 ? Math.PI : 0) * 0.5 + 0.4; h.rotation.x = Math.max(0, Math.sin(t * 2.1 + k * 2)) ** 4 * 0.8; }); });
  // deer and a fox at the edge of the wood, hedgehogs by the path
  [[40.7, 14.6, 1.0, 0.95, 1], [41.7, 14.1, -0.7, 0.88, 0], [41.2, 15.1, 0.5, 0.55, 2], [31.6, 7.0, 1.2, 0.95, 1], [32.3, 7.6, 0.6, 0.55, 2], [-46.5, 15.6, -0.8, 0.95, 0], [21.2, 25.6, 0.3, 0.9, 1]].forEach(([x, z, r, s, k], i) => { const g = animal('deer', s, k === 2 ? '#c98d5c' : '#b57a4a', '#f3e0c4', k === 1 ? 1 : 0, k === 2 ? 1 : 0); put(g, x, z); add(g, (o, h, t) => { o.rotation.y = r + Math.sin(t * 0.17 + i) * 0.12; h.rotation.set(Math.sin(t * 0.8 + i) * 0.1, Math.sin(t * 0.33 + i * 2) * 0.55 * (1 - calm(o)), 0); }); });
  [[43.9, 18.6, -1.4], [-53.6, 19.6, 1]].forEach(([x, z, r], i) => { const g = animal('fox', 0.55); add(g, (o, h, t) => { const u = Math.sin(t * 0.16 + i) * 0.55; put(o, x + Math.sin(r) * u, z + Math.cos(r) * u, Math.abs(Math.sin(t * 6)) * 0.012); o.rotation.y = r + Math.PI * (0.5 - 0.5 * Math.max(-1, Math.min(1, Math.cos(t * 0.16 + i) * 6))); h.rotation.set(0, Math.sin(t * 0.8) * 0.35, 0); }); });
  [[41.05, 23.4, -0.3], [38.7, 7.3, 0.6]].forEach(([x, z, r], i) => add(animal('hedgehog', 0.24), (o, h, t) => { const u = Math.sin(t * 0.12 + i) * 0.2; put(o, x + Math.cos(r) * u, z - Math.sin(r) * u, 0.02); o.rotation.set(0, r + 0.3, Math.sin(t * 8) * 0.03); h.rotation.x = Math.sin(t * 3) * 0.12; }));
  // birds: they peck about until the train comes, then the whole flock goes up
  const flap = (c, w, d, n) => { const s = new THREE.Shape(); s.moveTo(0, -d / 2); s.quadraticCurveTo(w * 0.7, -d * 0.6, w, d * n); s.quadraticCurveTo(w * 0.5, d * 0.65, 0, d / 2); const g = new THREE.ShapeGeometry(s, 8); g.rotateX(-Math.PI / 2); return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })); };
  [[42.0, 22.0], [37.3, 7.9], [-51, 22], [23.8, 27.6]].forEach(([cx, cz], f) => { for (let k = 0; k < 6; k++) { const [c1, c2] = [['#5b8fc0', '#f0a35c'], ['#8a6a4e', '#f6e3c6'], ['#d8a93a', '#fbe9a8']][k % 3], g = animal('bird', 0.17, c1, c2), W = [1, -1].map((s) => { const w = flap(c1, 0.62, 0.36, 0.2); w.scale.x = s; w.position.set(s * 0.2, 0.46, 0); g.add(w); return w; }); let up = 0, last = 0, ang = k; const x = cx + Math.cos(k * 2.4) * (0.35 + k * 0.1), z = cz + Math.sin(k * 2.4) * (0.35 + k * 0.1);
    add(g, (o, h, t) => { const dt = Math.min(0.1, Math.max(0, t - last)); last = t; up += ((calm(o, x, z) ? 1 : 0) - up) * (1 - Math.exp(-dt * (0.75 + k * 0.07))); const e = up * up * (3 - 2 * up); ang += dt * (0.55 + k * 0.03) * e; const R = 2.6 + k * 0.35, px = x + (Math.cos(ang) - Math.cos(k)) * R * e, pz = z + (Math.sin(ang) - Math.sin(k)) * R * e; o.position.set(px, hAt(x, z) * (1 - e) + (hAt(x, z) + 1.9 + k * 0.22 + Math.sin(t * 1.3 + k) * 0.2) * e, pz); const air = e > 0.03; o.rotation.set(0, air ? -ang : k * 1.3 + Math.sin(t * 0.4 + k) * 0.6, air ? -0.3 * e : 0, 'YXZ'); W.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (air ? Math.sin(t * 17 + k) * 0.85 : -1.25); w.scale.set((i ? -1 : 1) * (air ? 1 : 0.6), 1, 1); }); h.rotation.x = air ? 0 : Math.max(0, Math.sin(t * 2.6 + k * 1.7)) ** 6 * 1.1; }); } });
  // butterflies, flower to flower
  [[41.2, 22.0], [42.7, 21.0], [40.8, 21.2], [43.6, 22.4], [38.1, 7.0], [37.2, 6.6], [38.6, 7.6], [-52.5, 22.2], [-51, 21.4], [23.4, 28.4]].forEach(([x, z], k) => { const g = new THREE.Group(), c = ['#f6c945', '#ffffff', '#7fa8e0', '#f08a5a'][k % 4], W = [1, -1].flatMap((s) => [0, 1].map((q) => { const w = flap(c, q ? 0.042 : 0.056, q ? 0.046 : 0.058, q ? -0.3 : 0.4); w.position.z = q ? -0.03 : 0.02; w.userData = s; g.add(w); return w; })); g.add(new THREE.Mesh(ball('#4a3027', 0, 0, 0, 0.007, 0.007, 0.05), mat)); scene.add(g); run.push((t) => { const a = t * 0.35 + k * 2, px = x + Math.sin(a) * 0.55 + Math.sin(a * 2.7) * 0.2, pz = z + Math.cos(a * 1.3) * 0.5; g.position.set(px, hAt(px, pz) + 0.5 + Math.sin(t * 1.9 + k) * 0.1 + Math.sin(t * 5 + k) * 0.025, pz); g.rotation.y = a * 1.6; W.forEach((w) => { const s = w.userData, r = Math.sin(t * 15 + k) * 0.65 + 0.45; w.scale.x = s; w.rotation.z = s * r; }); }); });
  return (t, at) => { train = at; run.forEach((f) => f(t)); };
}
