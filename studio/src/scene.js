import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildVehicle } from './vehicles.js';
import { windowMat, lampMat } from './mats.js';

// Film-cel light: a clear edge between sunlit and shaded, never a slow grey fade.
{ const k = 'lights_lambert_pars_fragment', a = 'saturate( dot( geometryNormal, directLight.direction ) )'; if (!THREE.ShaderChunk[k].includes(a)) throw new Error('light chunk changed'); THREE.ShaderChunk[k] = THREE.ShaderChunk[k].replace(a, 'smoothstep( 0.02, 0.2, dot( geometryNormal, directLight.direction ) ) * 0.86'); }

// ---- helpers
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const rr = (a, b) => a + rnd() * (b - a);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const fbm = (x, y, n = 4) => { let s = 0, a = 0.5; for (let k = 0; k < n; k++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 5; a *= 0.5; } return s; };

// ---- the land: a cove crossed by a viaduct, the sea behind it
export const RAIL = 7.6;
export const railZ = (x) => 5 * Math.sin(x / 24);
const TUNNEL = 62;
export function land(x, z) {
  const half = z < 0 ? 19 - z * 0.35 : 19 * (1 - z / 60) + 1;
  const side = Math.abs(x - 3 * Math.sin(z / 17)) - half + (fbm(x / 9, z / 9) - 0.5) * 7;
  const end = x > 0 ? -58 - 10 * Math.sin(x / 13) : -30 - x * -0.25 - 8 * Math.sin(x / 11);
  const up = ss(-1, 7, side) * ss(end, end + 11, z + (fbm(x / 7 + 9, z / 7) - 0.5) * 8);
  const far = ss(26, 75, Math.abs(x));
  let top = 7 + (fbm(x / 26 + 3, z / 26) - 0.42) * 9 * (0.35 + far) + far * (x < 0 ? 17 : 9) + ss(16, 60, z) * 3;
  const band = Math.abs(z - railZ(x));
  if (Math.abs(x) < TUNNEL) top = mix(RAIL - 0.35, top, ss(2.2, 9, band));
  const floor = mix(-2.2, 2.6, ss(-6, 34, z)) + (fbm(x / 6, z / 6) - 0.5) * 0.9;
  return mix(floor, top, up);
}

const C = (h) => new THREE.Color(h);
const GRASS = [C('#74a045'), C('#86ae50'), C('#5f9044'), C('#a0b95c')], ROCK = [C('#b79f86'), C('#9a8576'), C('#c9b699')], SAND = C('#ecd9a8');

function ground() {
  const nx = 340, nz = 260, x0 = -120, z0 = -90, W = 240, D = 170;
  const g = new THREE.PlaneGeometry(W, D, nx, nz); g.rotateX(-Math.PI / 2); g.translate(x0 + W / 2, 0, z0 + D / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) p.setY(i, land(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = fbm(x / 8, z / 8), q = noise(x * 1.3, z * 1.3);
    c.copy(GRASS[0]).lerp(GRASS[1], ss(0.35, 0.6, f)).lerp(GRASS[2], ss(0.5, 0.8, fbm(x / 4 + 50, z / 4)) * 0.8).lerp(GRASS[3], q * 0.35);
    c.lerp(C('#d8c25e'), ss(0.52, 0.62, fbm(x / 13 + 80, z / 13)) * 0.45); // sunny meadow
    const steep = ss(0.86, 0.7, n.getY(i));
    const strata = noise(x / 5, y * 1.6 + fbm(x / 6, z / 6) * 3);
    c.lerp(ROCK[0].clone().multiplyScalar(0.72 + strata * 0.42).lerp(ROCK[1], ss(0.4, 0.6, noise(x / 2, y * 1.2))).lerp(ROCK[2], q * 0.4), steep);
    c.lerp(SAND, ss(1.5, 0.5, y + (q - 0.5) * 0.7));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // hand-painted patches of colour on the land
  mat.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`).replace('#include <color_fragment>', `#include <color_fragment>
 vec2 wp=vec2(vW.x+vW.z*.35,vW.y*1.3+vW.z*.8); float pa=smoothstep(.42,.58,nn(wp*.9)+(nn(wp*4.)-.5)*.5),pb=smoothstep(.52,.62,nn(wp*2.3+7.)+(nn(wp*9.)-.5)*.35); diffuseColor.rgb*=mix(.86,1.08,pa)*mix(1.,.9,pb);`); };
  const m = new THREE.Mesh(g, mat); m.receiveShadow = m.castShadow = true;
  return m;
}

function mountains() {
  const out = [];
  for (const [cx, cz, w, h, col, s] of [[-150, -210, 150, 62, '#3f6a78', 1], [-40, -290, 190, 48, '#476f8c', 2], [170, -250, 150, 40, '#456f7e', 3], [-215, -90, 110, 60, '#668a62', 4]]) {
    const g = new THREE.PlaneGeometry(w * 2, w * 1.2, 90, 40); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, c = new Float32Array(p.count * 3), a = C(col), b = C('#f4f1ea'), t = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x / w, z / (w * 0.6));
      const ridge = 1 - Math.abs(fbm(x / 34 + s * 9, z / 34, 5) * 2 - 1);
      const y = h * Math.pow(clamp(1 - r), 1.1) * (0.35 + ridge * 0.95) - 3; p.setY(i, y);
      t.copy(a).lerp(b, h > 45 ? ss(0.62, 0.72, y / h + (noise(x / 5, z / 5) - 0.5) * 0.2) : 0); c.set([t.r, t.g, t.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); g.translate(cx, 0, cz);
    out.push(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
  }
  return out;
}

// ---- solid things, gathered into one coloured mesh
class Solid {
  constructor() { this.g = []; this.lit = []; }
  put(geo, color, m, lit) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); g.deleteAttribute('uv');
    const n = g.attributes.position.count, c = C(color), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); (lit ? this.lit : this.g).push(g);
  }
  mesh() {
    const grp = new THREE.Group(), m = new THREE.Mesh(mergeGeometries(this.g), new THREE.MeshLambertMaterial({ vertexColors: true })); m.castShadow = m.receiveShadow = true; grp.add(m);
    if (this.lit.length) grp.add(new THREE.Mesh(mergeGeometries(this.lit), windowMat));
    return grp;
  }
}
const M = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sx, sy, sz));
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 14), CONE = new THREE.ConeGeometry(1, 1, 14);
const ROOF = (() => { const s = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 0.5)]); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g; })();

function track(S) {
  for (let x = -TUNNEL - 6; x < TUNNEL + 6; x += 0.42) {
    const z = railZ(x), a = -Math.atan2(railZ(x + 0.1) - z, 0.1), at = (o, y) => M(x - Math.sin(-a) * o, y, z + Math.cos(a) * o, a);
    const mm = (o, y, sx, sy, sz) => at(o, y).multiply(M(0, 0, 0, 0, sx, sy, sz));
    S.put(BOX, '#b9aa95', mm(0, RAIL - 0.2, 0.46, 0.2, 1.5));
    S.put(BOX, pick(['#6d4a35', '#7b563c', '#5f4231']), mm(0, RAIL - 0.08, 0.17, 0.09, 0.86));
    for (const o of [-0.18, 0.18]) S.put(BOX, '#a7a29c', mm(o, RAIL - 0.02, 0.46, 0.06, 0.05));
  }
}

function viaduct(S) {
  const pitch = 3.6, stone = ['#c9b598', '#bda588', '#d4c2a4', '#b39c84'];
  const s = new THREE.Shape(); s.moveTo(-pitch / 2, 0); s.lineTo(pitch / 2, 0); s.lineTo(pitch / 2, -2.1); s.lineTo(pitch / 2 - 0.42, -2.1);
  s.absarc(0, -2.1, pitch / 2 - 0.42, 0, Math.PI, false); s.lineTo(-pitch / 2, -2.1); s.closePath();
  const arch = new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: false, curveSegments: 14 }); arch.translate(0, 0, -0.85);
  for (let k = -9; k <= 9; k++) {
    const x = k * pitch, z = railZ(x), a = -Math.atan2(railZ(x + 0.1) - z, 0.1), top = RAIL - 0.3;
    if (Math.min(land(x, z + 1), land(x, z - 1), land(x, z)) > RAIL - 0.9 && land(x + pitch, railZ(x + pitch)) > RAIL - 0.9) continue;
    S.put(arch, stone[(k + 9) % 4], M(x, top, z, a));
    const px = x + pitch / 2, pz = railZ(px), h = land(px, pz);
    if (h < top - 2) { const H = top - 2.1 - h + 1; S.put(BOX, stone[(k + 10) % 4], M(px, top - 2.1 - H / 2, pz, a, 0.84, H, 1.75)); S.put(BOX, '#a8937c', M(px, Math.max(h, 0) + 0.2, pz, a, 1.25, 1, 2.2)); S.put(BOX, '#dccbb0', M(px, top - 2.1, pz, a, 1.05, 0.16, 1.95)); }
    for (const o of [-0.92, 0.92]) { S.put(BOX, '#d9c8ac', M(x, top + 0.18, z, a).multiply(M(0, 0, o, 0, pitch * 1.01, 0.46, 0.16))); S.put(BOX, '#e6d8bf', M(x, top + 0.43, z, a).multiply(M(0, 0, o, 0, pitch * 1.01, 0.07, 0.24))); }
  }
}

function house(S, x, z, ry, w, d, h, wall, roof) {
  const y = Math.min(land(x - w / 2, z), land(x + w / 2, z), land(x, z + d / 2), land(x, z - d / 2)) - 0.1, b = M(x, y, z, ry), at = (m) => b.clone().multiply(m);
  S.put(BOX, '#9c8b7a', at(M(0, 0.1, 0, 0, w + 0.1, 0.5, d + 0.1))); S.put(BOX, wall, at(M(0, h / 2, 0, 0, w, h, d)));
  S.put(ROOF, roof, at(M(0, h - 0.02, 0, 0, w + 0.35, w * 1.15, d + 0.3))); S.put(ROOF, wall, at(M(0, h, 0, 0, w, w, d + 0.02)));
  S.put(BOX, '#a5644c', at(M(w * 0.22, h + w * 0.45, d * 0.25, 0, 0.24, 0.7, 0.24)));
  for (const s of [-1, 1]) {
    for (let k = -1; k <= 1; k++) if (d > 1.7 || k) { const m = (dx, wd, ht, dp) => at(M(s * (w / 2 + dx), h * 0.55, k * d * 0.29, 0, dp, ht, wd)); S.put(BOX, '#f6efe0', m(0.005, 0.42, 0.54, 0.05)); S.put(BOX, '#88a', m(0.02, 0.3, 0.42, 0.05), true); }
    S.put(BOX, '#f6efe0', at(M(0, h * 1.02, s * (d / 2 + 0.01), 0, 0.4, 0.5, 0.05))); S.put(BOX, '#88a', at(M(0, h * 1.02, s * (d / 2 + 0.025), 0, 0.28, 0.38, 0.05)), true);
  }
  S.put(BOX, pick(['#3f6f7a', '#8a4a3a', '#5a7a4a']), at(M(0.0, 0.42, d / 2 + 0.03, 0, 0.36, 0.72, 0.05)));
}

const taken = [];
const free = (x, z, r) => taken.every(([a, b, q]) => Math.hypot(a - x, b - z) > q + r);

function village(S) {
  const walls = ['#f3e6cf', '#e9d2b4', '#f0dfd0', '#dfe3da', '#edc9a6'], roofs = ['#c0573c', '#b04a38', '#cf7048', '#8a5a4c', '#5f7480'];
  for (let k = 0, n = 0; k < 900 && n < 38; k++) {
    const x = rr(-52, -23), z = rr(-22, 26), y = land(x, z), b = Math.abs(z - railZ(x));
    if (b < 3.6 || y < 5.4 || !free(x, z, 1.55) || VIEWS.some((v) => Math.hypot(v.at[0] - x, v.at[2] - z) < 13) || Math.abs(land(x + 1.4, z) - land(x - 1.4, z)) + Math.abs(land(x, z + 1.4) - land(x, z - 1.4)) > 1.9) continue;
    const w = rr(1.5, 1.9), d = rr(1.8, 2.7); house(S, x, z, pick([0, 1.57]) + rr(-0.2, 0.2), w, d, rr(1.35, 2.1), pick(walls), pick(roofs)); taken.push([x, z, 1.5]); n++;
  }
  // station: a long platform with a canopy
  const sx = -34;
  for (let x = sx - 7; x < sx + 7; x += 0.5) { const z = railZ(x), a = -Math.atan2(railZ(x + 0.1) - z, 0.1); S.put(BOX, '#cdbfa9', M(x, RAIL - 0.05, z, a).multiply(M(0, 0, 1.12, 0, 0.54, 0.62, 1.1))); S.put(BOX, '#f1e8d4', M(x, RAIL + 0.27, z, a).multiply(M(0, 0, 0.64, 0, 0.54, 0.03, 0.14))); }
  for (let x = sx - 5; x <= sx + 5; x += 2) { const z = railZ(x) + 1.25, a = -Math.atan2(railZ(x + 0.1) - railZ(x), 0.1); S.put(BOX, '#2f6b63', M(x, RAIL + 1.0, z, a, 0.09, 1.5, 0.09)); S.put(ROOF, '#3f7d73', M(x, RAIL + 1.7, z, a, 2.02, 1, 1.5).multiply(M(0, 0, 0, Math.PI / 2, 1, 0.5, 1))); }
  house(S, sx, railZ(sx) + 3.1, 1.57, 1.9, 5, 1.8, '#c9764f', '#5f7480'); taken.push([sx, railZ(sx) + 3, 3.4], [sx - 3, railZ(sx) + 2, 2], [sx + 3, railZ(sx) + 2, 2]);
  // people
  for (let k = 0; k < 13; k++) { const x = sx + rr(-6, 6), z = railZ(x) + rr(0.75, 1.5), y = RAIL + 0.27, c = pick(['#b5483c', '#3f6d8f', '#e0b24a', '#5c7a4e', '#eee3cf', '#7c5a86']); S.put(CONE, c, M(x, y + 0.24, z, 0, 0.11, 0.5, 0.11)); S.put(new THREE.SphereGeometry(0.075, 8, 6), '#e7b896', M(x, y + 0.53, z)); S.put(CYL, pick(['#6b4a35', '#d9c08a', '#3a3a44']), M(x, y + 0.6, z, 0, 0.1, 0.03, 0.1)); }
  // lighthouse on the right-hand head
  const lx = 41, lz = -40, ly = land(lx, lz); for (let k = 0; k < 6; k++) S.put(CYL, k % 2 ? '#c4473a' : '#f7f1e6', M(lx, ly + 0.6 + k * 1.3, lz, 0, 1.05 - k * 0.08, 1.32, 1.05 - k * 0.08));
  S.put(CYL, '#3d4a55', M(lx, ly + 8, lz, 0, 0.95, 0.15, 0.95)); S.put(CYL, '#fff', M(lx, ly + 8.5, lz, 0, 0.45, 0.9, 0.45), true); S.put(CONE, '#c4473a', M(lx, ly + 9.35, lz, 0, 0.75, 0.8, 0.75)); house(S, lx + 2.6, lz + 1, 0.4, 1.8, 2.6, 1.6, '#f3e6cf', '#c0573c'); taken.push([lx, lz, 3], [lx + 3, lz + 1, 2.5]);
  // tunnel mouths
  for (const s of [-1, 1]) { const x = s * TUNNEL, z = railZ(x), a = -Math.atan2(railZ(x + 0.1) - z, 0.1); S.put(BOX, '#b9a68c', M(x + s * 1.2, RAIL + 1.1, z, a, 2, 3.6, 5)); S.put(BOX, '#201d24', M(x + s * 0.3, RAIL + 0.85, z, a, 0.4, 2, 1.5)); S.put(BOX, '#d9c8ac', M(x + s * 1.1, RAIL + 3, z, a, 2.4, 0.3, 5.4)); }
  // boats in the cove
  for (const [x, z, a, c] of [[7, -22, 0.6, '#c4473a'], [-6, -34, -0.4, '#2f6f86'], [16, -48, 1.1, '#e7ddc8']]) { const H = new THREE.SphereGeometry(1, 12, 6, 0, 6.3, Math.PI / 2, Math.PI / 2); S.put(H, c, M(x, 0.35, z, a, 1.5, 0.6, 0.55)); S.put(CYL, '#6d4a35', M(x, 1.9, z, a, 0.05, 3.2, 0.05)); const t = new THREE.BufferGeometry().setFromPoints([[0.1, 0.9, 0], [1.3, 0.9, 0.15], [0.1, 3.4, 0], [0.1, 3.4, 0], [1.3, 0.9, 0.15], [0.1, 0.9, 0], [-0.1, 0.9, 0], [-0.1, 3, 0], [-1.2, 0.8, 0.1], [-1.2, 0.8, 0.1], [-0.1, 3, 0], [-0.1, 0.9, 0]].map((q) => new THREE.Vector3(...q))); t.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(36).map((_, i) => (i % 3 === 1 ? 0.6 : i % 3 === 2 ? 0.8 : 0)), 3)); t.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(24), 2)); S.put(t, '#fbf4e4', M(x, 0, z, a)); }
}

// ---- painted cards: leaves, grass, flowers, cloud and steam
function atlas() {
  const c = document.createElement('canvas'), T = 256; c.width = T * 4; c.height = T; const g = c.getContext('2d');
  const leaf = (x, y, l, w, a, v) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(0, 0, l, w, 0, 0, 7); g.fill(); g.restore(); };
  for (let k = 0; k < 150; k++) { const r = Math.sqrt(rnd()) * 88, a = rnd() * 6.3; leaf(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rr(12, 24), rr(5, 10), rnd() * 6.3, rr(185, 255) | 0); }
  for (let k = 0; k < 26; k++) { const x = T + rr(50, 206), t = x + rr(-45, 45), h = rr(120, 235), v = rr(180, 255) | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(x - 6, T); g.quadraticCurveTo(x - 3, T - h / 2, t, T - h); g.quadraticCurveTo(x + 7, T - h / 2, x + 7, T); g.fill(); }
  for (let k = 0; k < 46; k++) { const r = Math.sqrt(rnd()) * 66, a = rnd() * 6.3, R = rr(26, 58) * (1 - r / 130), x = 2 * T + 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(0.6, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
  for (let k = 0; k < 9; k++) { const x = 3 * T + rr(35, 221), y = rr(35, 200); for (let j = 0; j < 6; j++) leaf(x + Math.cos(j * 1.05) * 13, y + Math.sin(j * 1.05) * 13, 13, 9, j * 1.05, 250); leaf(x, y, 7, 7, 0, 200); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

export const light = { uSun: { value: new THREE.Vector3(0.5, 0.7, 0.4) }, uSunC: { value: C('#fff') }, uSky: { value: C('#88a') }, uGnd: { value: C('#665') }, uFog: { value: C('#cde') }, uFogD: { value: 0.0045 }, uTime: { value: 0 }, uLit: { value: C('#fff') }, uShade: { value: C('#9bd') } };
let ATLAS;
class Cards {
  constructor(tile, soft, max = 0) { this.d = []; this.tile = tile; this.soft = soft; this.max = max; }
  add(x, y, z, s, n, c, rot = rnd() * 6.3, a = 1) { this.d.push([x, y, z, s, n[0], n[1], n[2], rot, c.r, c.g, c.b, a]); }
  build() {
    ATLAS ||= atlas();
    const n = this.max || this.d.length, g = new THREE.InstancedBufferGeometry(); g.index = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 12), 12); this.d.forEach((r, i) => buf.array.set(r, i * 12)); this.buf = buf; g.instanceCount = this.d.length;
    ['iP', 'iN', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
    const m = new THREE.ShaderMaterial({ uniforms: { ...light, uTex: { value: ATLAS }, uTile: { value: this.tile } }, transparent: !!this.soft, depthWrite: !this.soft, defines: { [this.soft ? 'SOFT' : 'HARD']: 1, [this.tile === 1 ? 'GRASS' : 'BLOB']: 1 },
      vertexShader: `attribute vec4 iP,iN,iC; varying vec2 vUv,vQ; varying vec3 vN; varying vec4 vC; varying float vD; uniform float uTime,uTile;
      void main(){ vec2 q=position.xy; vC=iC; vN=normalize(iN.xyz); float s=iP.w;
      #ifdef GRASS
        vUv=vec2((q.x*.5+.5+uTile)*.25,q.y*.5+.5); vec4 mv=viewMatrix*vec4(iP.xyz+vec3(sin(uTime*1.3+iP.x)*.06*s*(q.y+1.),(q.y+1.)*s,0.),1.); mv.x+=q.x*s*1.2;
      #else
        float a=iN.w+(uTile<.5?sin(uTime*.9+iP.x*.7+iP.y)*.07:0.); q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; vUv=vec2((position.x*.5+.5+uTile)*.25,position.y*.5+.5); vec4 mv=viewMatrix*vec4(iP.xyz,1.); mv.xy+=q*s;
      #endif
        vQ=q; vD=length(mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D uTex; uniform vec3 uSun,uSunC,uSky,uGnd,uFog,uLit,uShade; uniform float uFogD; varying vec2 vUv,vQ; varying vec3 vN; varying vec4 vC; varying float vD;
      void main(){ vec4 t=texture2D(uTex,vUv); vec3 n=normalize(vN); float l=dot(n,uSun);
      #ifdef SOFT
        float a=smoothstep(.2,.62,t.a)*vC.a; if(a<.01)discard; vec2 q=vQ; vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        n=normalize(n*1.1+(rt*q.x+up*q.y)*.75+(t.r-.5)*.1); l=dot(n,uSun)*.7+n.y*.42; float hi=smoothstep(.12,.5,l); vec3 c=mix(uShade,uLit,hi); c=mix(c,uLit*1.06,smoothstep(.6,.95,l)); c*=vC.rgb;
        c=mix(uFog,c,exp(-pow(vD*uFogD*.4,2.))); gl_FragColor=vec4(c,a);
      #else
        if(t.a<.5)discard; float v=t.r; float d=smoothstep(.02,.3,l+(v-.86)*1.5); vec3 c=vC.rgb*(.72+.36*v)*(uSunC*d*.36+mix(uGnd,uSky,n.y*.5+.5)*vec3(.34,.31,.27)); c+=vC.rgb*uSunC*vec3(.1,.09,.0)*pow(max(0.,1.-abs(l)),3.);
        c=mix(uFog,c,exp(-pow(vD*uFogD,2.))); gl_FragColor=vec4(c,1.);
      #endif
      }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; if (this.soft) o.renderOrder = 5; return (this.mesh = o);
  }
}

function plants(scene) {
  const leaves = new Cards(0), grass = new Cards(1), flowers = new Cards(3), S = new Solid(), blobs = [];
  const puff = (x, y, z, r, n, cols, s) => { blobs.push(M(x, y, z, 0, r * 0.95)); for (let k = 0; k < n; k++) { const u = rr(-0.75, 1), a = rnd() * 6.3, q = Math.sqrt(1 - u * u), N = [q * Math.cos(a), u, q * Math.sin(a)], c = pick(cols).clone().multiplyScalar(rr(0.86, 1.1) * mix(0.72, 1.06, u * 0.5 + 0.5)); leaves.add(x + N[0] * r, y + u * r * 0.9, z + N[2] * r, s * rr(0.7, 1.15), N, c); } };
  const G = [['#5f8f35', '#76a53f', '#4f8234'], ['#7fae45', '#95bd52', '#6a9c3d'], ['#4d7d45', '#5e8f50', '#417040'], ['#f0b7c4', '#f7cfd6', '#e59fb3'], ['#c9a33f', '#d9b653', '#b38c36']].map((a) => a.map(C));
  const tree = (x, z, h, kind) => {
    const y = land(x, z), T = h * rr(0.32, 0.42);
    if (kind === 5) { S.put(CYL, '#6b4d3a', M(x, y + h * 0.4, z, 0, 0.1 * h / 4, h * 0.9, 0.1 * h / 4)); const lean = rr(-0.1, 0.1); for (let k = 0; k < 4; k++) puff(x + lean * k + rr(-0.5, 0.5) * h * 0.2, y + h * (0.62 + k * 0.13), z + rr(-0.4, 0.4) * h * 0.2, h * (0.25 - k * 0.035), 16, G[2], h * 0.12); return; }
    S.put(CYL, '#75563f', M(x, y + T / 2, z, 0, 0.055 * h, T * 1.5, 0.055 * h));
    puff(x, y + T + h * 0.3, z, h * 0.3, 40, G[kind], h * 0.14); for (let k = 0; k < 4; k++) { const a = k * 1.57 + rnd(), r = h * rr(0.2, 0.28); puff(x + Math.cos(a) * r, y + T + h * rr(0.12, 0.3), z + Math.sin(a) * r, h * rr(0.17, 0.23), 22, G[kind], h * 0.12); }
  };
  for (let k = 0, n = 0; k < 16000 && n < 720; k++) {
    const x = rr(-112, 112), z = rr(-80, 62), y = land(x, z), near = Math.abs(z - railZ(x));
    if (near < (z > railZ(x) && Math.abs(x) < 24 ? 5 : 2.9) || y < 2 || y > 28 || fbm(x / 15 + 30, z / 15) < (Math.abs(x) > 56 ? 0.36 : 0.43) || !free(x, z, 1.4)) continue;
    if (Math.abs(land(x + 1, z) - land(x - 1, z)) > 2.4 || VIEWS.some((v) => Math.hypot(v.at[0] - x, v.at[2] - z) < 6 || nearRay(v, x, z))) continue;
    tree(x, z, rr(2.6, 4.6), rnd() < 0.3 ? 5 : rnd() < 0.07 ? 3 : pick([0, 0, 1, 2])); taken.push([x, z, 0.6]); n++;
  }
  // bushes
  for (let k = 0; k < 900; k++) { const x = rr(-62, 62), z = rr(-45, 52), y = land(x, z); if (y < 1.6 || Math.abs(z - railZ(x)) < 1.9 || !free(x, z, 0.3) || VIEWS.some((v) => Math.hypot(v.at[0] - x, v.at[2] - z) < 2.5)) continue; const r = rr(0.25, 0.6); puff(x, y + r * 0.5, z, r, 14, G[pick([0, 1, 2, 1, 4])], r * 0.6); }
  // grass and flowers, thickest near the places you stand
  const FL = ['#f4efe2', '#e9576a', '#f2c33d', '#8f78c9', '#f08a4b', '#f3a9bd'].map(C);
  for (let k = 0; k < 60000; k++) {
    const v = VIEWS[k % VIEWS.length], R = Math.pow(rnd(), 1.4) * 34, a = rnd() * 6.3, x = v.at[0] + Math.cos(a) * R, z = v.at[2] + Math.sin(a) * R, y = land(x, z);
    if (y < 1.3 || Math.abs(z - railZ(x)) < 0.85 || !free(x, z, -0.4) || Math.hypot(x - v.at[0], z - v.at[2]) < 0.8 || (Math.abs(x + 34) < 7.5 && Math.abs(z - railZ(x) - 1.1) < 0.8)) continue;
    const c = pick(GRASS).clone().multiplyScalar(rr(0.85, 1.15)), sl = Math.abs(land(x + 0.5, z) - land(x - 0.5, z)) + Math.abs(land(x, z + 0.5) - land(x, z - 0.5)); if (sl > 1.2) continue;
    const s = rr(0.1, 0.24); grass.add(x, y - 0.05, z, s, [rr(-0.3, 0.3), 1, rr(-0.3, 0.3)], c, 0);
    const patch = fbm(x / 3.5 + 9, z / 3.5); if (patch > 0.52 && rnd() < 0.4) flowers.add(x, y + s * 1.7, z, rr(0.09, 0.17), [0, 1, 0.2], FL[Math.floor(clamp(noise(x / 5, z / 5 + 40) * 7.5 - 0.8, 0, 5.9))].clone().multiplyScalar(rr(0.9, 1.1)));
  }
  scene.add(leaves.build(), grass.build(), flowers.build(), S.mesh());
  const proxy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), blobs.length); blobs.forEach((m, i) => proxy.setMatrixAt(i, m)); proxy.castShadow = true; proxy.frustumCulled = false; scene.add(proxy);
}

function clouds(scene) {
  const c = new Cards(2, true), list = [], W = C('#fffaf2');
  const bank = (cx, cy, cz, w, h) => {
    const heaps = 7; for (let k = 0; k < heaps; k++) {
      const t = (k / (heaps - 1)) * 2 - 1, H = h * (1 - t * t * 0.8) * rr(0.65, 1.2), px = cx + t * w * 0.85, col = 1 + Math.round(H / (h * 0.3));
      for (let q = 0; q < col; q++) { const r = h * mix(0.42, 0.26, q / col), x = px + rr(-0.25, 0.25) * r, y = cy + (q / col) * H * 1.15;
        for (let j = 0; j < 9; j++) { const u = rr(-0.3, 1), a = rnd() * 6.3, e = Math.sqrt(1 - u * u); list.push([x + Math.cos(a) * e * r, Math.max(cy + r * 0.12, y + u * r), cz + Math.sin(a) * e * r * 0.6, r * rr(0.36, 0.6), [Math.cos(a) * e, u + 0.15, Math.sin(a) * e]]); } }
    }
  };
  for (const b of [[-105, 40, -330, 95, 92], [45, 34, -350, 85, 58], [165, 50, -330, 80, 80], [-210, 70, -260, 70, 34], [10, 105, -300, 50, 12], [-60, 125, -260, 55, 10], [230, 40, -170, 70, 44], [-290, 40, 60, 80, 50], [150, 60, 260, 100, 50], [-100, 60, 280, 100, 50]]) bank(...b);
  list.sort((a, b) => Math.hypot(b[0], b[2]) - Math.hypot(a[0], a[2])); for (const l of list) c.add(l[0], l[1], l[2], l[3] * 1.5, l[4], W, rnd() * 6.3, 1);
  const m = c.build(); m.renderOrder = 1; scene.add(m);
}

function sea() {
  const N = 256, d = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = land(-120 + (240 * i) / N, -90 + (170 * j) / N); d[(j * N + i) * 4] = clamp((h + 3) / 4) * 255; d[(j * N + i) * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  const g = new THREE.PlaneGeometry(1600, 1600); g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...light, uH: { value: t }, uDeep: { value: C('#2f7f9e') }, uShal: { value: C('#6cc3bd') } }, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uH; uniform vec3 uSun,uSunC,uSky,uFog,uDeep,uShal; uniform float uFogD,uTime; varying vec3 vP;
    float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    void main(){ vec2 u=(vP.xz-vec2(-120.,-90.))/vec2(240.,170.); float h=(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)?texture2D(uH,u).r:0.; float w=ns(vP.xz*vec2(.35,1.1)+uTime*.25)*.6+ns(vP.xz*vec2(.9,2.6)-uTime*.3)*.4;
      vec3 V=cameraPosition-vP; float D=length(V); V/=D; vec3 c=mix(uDeep,uShal,smoothstep(.0,.72,h+(w-.5)*.12))*(uSunC*.2+uSky*.62); float fr=pow(1.-max(V.y,0.),4.); c=mix(c,uFog*.92,fr*.6); c*=.88+.24*w;
      vec3 n=normalize(vec3((w-.5)*.35,1.,(ns(vP.xz*.8+9.)-.5)*.5)); float g=pow(max(dot(reflect(-V,n),uSun),0.),60.); c+=uSunC*g*.7*step(.45,w);
      float f=smoothstep(.62,.7,h+sin(uTime*.7+vP.x*.3)*.02)*step(.35,ns(vP.xz*2.4+uTime*.2)); float f2=smoothstep(.02,0.,abs(h-.5-.05*sin(uTime*.5+vP.x*.12)))*step(.5,ns(vP.xz*1.4)); c=mix(c,(uSunC*.36+uSky*.6)*1.02,max(f,f2*.75)*.9);
      c=mix(uFog,c,exp(-pow(D*uFogD*.9,1.6))); gl_FragColor=vec4(c,1.); }` }));
}

function sky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...light, uZen: { value: C('#48c') }, uHor: { value: C('#cde') }, uStar: { value: 0 } }, vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 uZen,uHor,uSun,uSunC; uniform float uStar; varying vec3 vP; float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    void main(){ vec3 d=normalize(vP); float t=pow(clamp(d.y,0.,1.),.55); vec3 c=mix(uHor,uZen,t); float s=max(dot(d,uSun),0.); c+=uSunC*(pow(s,8.)*.09+smoothstep(.9988,.9993,s)*.7); vec3 g=floor(d*110.); float r=h3(g); c+=uStar*step(.9925,r)*smoothstep(.45,.1,length(fract(d*110.)-.5))*vec3(1.,.95,.8); gl_FragColor=vec4(c,1.); }` }));
  m.renderOrder = -1; return m;
}

// where the photographer can stand; `look` is a point, or an offset from the engine
export const VIEWS = [
  { name: 'The viaduct', at: [24, 0, 31], up: 2.3, look: [-3, 8.2, -4], fov: 42, train: 8 },
  { name: 'Beside the line', at: [39.6, 0, railZ(39.6) + 1.75], up: 1.15, look: [31, RAIL + 1.15, railZ(31) - 0.3], fov: 50, train: 25 },
  { name: 'The harbour village', at: [-55, 0, 25], up: 4.6, look: [-28, 8.6, -6], fov: 42, train: -20 },
  { name: 'From the headland', at: [33, 0, -27], up: 2.2, look: [-6, 7.2, 2], fov: 40, train: 3 },
];
function nearRay(v, x, z) { const dx = v.look[0] - v.at[0], dz = v.look[2] - v.at[2], L = Math.hypot(dx, dz), t = ((x - v.at[0]) * dx + (z - v.at[2]) * dz) / L; if (t < 0 || t > L * 0.95) return false; return Math.abs((x - v.at[0]) * dz - (z - v.at[2]) * dx) / L < t * 0.42 + 1.2 && land(x, z) + 4.5 > mix(land(v.at[0], v.at[2]) + v.up, v.look[1], t / L) - 0.12 * t; }

export const TIMES = {
  Day: { dir: [0.62, 0.6, 0.4], sun: '#fff0cf', si: 3.0, lit: '#fffdf6', shade: '#8fb9de', sky: '#9cc4f0', gnd: '#8c8f66', amb: 1.1, zen: '#0f5fc0', hor: '#93d2f0', fog: '#94c9ea', fd: 0.0032, lamp: 0, star: 0 },
  'Golden hour': { dir: [0.74, 0.27, 0.36], lit: '#ffe0b0', shade: '#c48fae', sun: '#ffab5c', si: 3.9, sky: '#b6a6dc', gnd: '#b08562', amb: 1.2, zen: '#3f66bd', hor: '#ffbe7c', fog: '#e8a98c', fd: 0.0042, lamp: 0.8, star: 0 },
  Night: { dir: [0.45, 0.55, -0.5], lit: '#7f9fe0', shade: '#2c4488', sun: '#9fbcff', si: 0.95, sky: '#4c65ad', gnd: '#2f3a5c', amb: 0.95, zen: '#0f1c4a', hor: '#46609f', fog: '#33498a', fd: 0.0042, lamp: 2.2, star: 1 },
};

export function buildScene() {
  const scene = new THREE.Scene(), S = new Solid();
  track(S); viaduct(S); village(S); plants(scene); clouds(scene);
  const SEA = sea(), SKY = sky(); scene.add(ground(), ...mountains(), SEA, SKY, S.mesh());
  const sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; scene.add(sun, sun.target, hemi); scene.fog = new THREE.FogExp2('#fff', 0.004);
  // the train
  const ids = ['pacific', 'tender', 'coach', 'coach', 'coach', 'dining', 'coach'], cars = ids.map((id) => { const v = buildVehicle(id, 'crimson'); scene.add(v.group); return v; });
  const table = [0]; const X0 = -100, DX = 0.1; for (let k = 1; k < 2000; k++) table.push(table[k - 1] + Math.hypot(DX, railZ(X0 + k * DX) - railZ(X0 + (k - 1) * DX)));
  const xAt = (s) => { let a = 0, b = table.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (table[m] < s) a = m; else b = m; } return X0 + (a + clamp((s - table[a]) / (table[b] - table[a]))) * DX; }, sAt = (x) => table[clamp(Math.round((x - X0) / DX), 0, table.length - 1)];
  const smoke = new Cards(2, true, 90); scene.add(smoke.build()); const puffs = []; let due = 0;
  const world = { scene, s: 0, speed: 2.6,
    place(x) { this.s = sAt(x); puffs.length = 0; for (let k = 0; k < 220; k++) { this.s -= this.speed / 30; } for (let k = 0; k < 220; k++) this.update(1 / 30, 0); },
    engine: new THREE.Vector3(), tail: new THREE.Vector3(),
    update(dt, t) {
      light.uTime.value = t; this.s += this.speed * dt; if (this.s > sAt(98)) this.s = sAt(-70);
      let s = this.s; cars.forEach((v, i) => { const L = v.spec.length, mid = s - L / 2, a = xAt(mid - L * 0.3), b = xAt(mid + L * 0.3), za = railZ(a), zb = railZ(b); v.group.position.set((a + b) / 2, RAIL + 0.01, (za + zb) / 2); v.group.rotation.y = -Math.atan2(zb - za, b - a); v.group.visible = Math.abs((a + b) / 2) < TUNNEL + 3; for (const w of v.wheels || []) if (w.mesh) w.mesh.rotation.z = -this.s / (w.r || 0.2); s -= L + 0.22; if (!i) this.engine.copy(v.group.position); else this.tail.copy(v.group.position); });
      due -= dt; if (due <= 0 && cars[0].group.visible) { due = 0.16; const e = cars[0].group; e.updateMatrixWorld(); const p = new THREE.Vector3(1.45, 1.65, 0).applyMatrix4(e.matrixWorld); puffs.push({ p, v: [rr(-0.1, 0.1) + 0.5, 1.5, rr(-0.35, -0.1)], a: 0, r: rnd() * 6.3, n: [rr(-0.5, 0.5), rr(0.1, 1), rr(-0.5, 0.5)] }); if (puffs.length > 88) puffs.shift(); }
      puffs.forEach((q) => { q.a += dt; q.v[1] *= 1 - dt * 0.8; q.v[0] -= dt * 0.12; q.p.x += q.v[0] * dt; q.p.y += q.v[1] * dt; q.p.z += q.v[2] * dt; });
      let n = 0; for (const q of puffs) { if (q.a > 11) continue; smoke.buf.array.set([q.p.x, q.p.y, q.p.z, 0.3 + q.a * 0.26, ...q.n, q.r + q.a * 0.1, 1, 0.98, 0.96, Math.pow(1 - q.a / 11, 1.2) * 0.85], n++ * 12); } smoke.mesh.geometry.instanceCount = n; smoke.buf.needsUpdate = true;
    },
    light(name, cam) {
      const T = TIMES[name], d = new THREE.Vector3(...T.dir).normalize(); light.uSun.value.copy(d); light.uSunC.value.set(T.sun).multiplyScalar(T.si); light.uLit.value.set(T.lit).multiplyScalar(1.12); light.uShade.value.set(T.shade).multiplyScalar(0.92); light.uSky.value.set(T.sky).multiplyScalar(T.amb * 1.05); light.uGnd.value.set(T.gnd).multiplyScalar(T.amb * 0.8); light.uFog.value.set(T.fog); light.uFogD.value = T.fd;
      scene.fog.color.set(T.fog); scene.fog.density = T.fd * 0.95; sun.color.set(T.sun); sun.intensity = T.si; hemi.color.set(T.sky); hemi.groundColor.set(T.gnd); hemi.intensity = T.amb * 1.25; SKY.material.uniforms.uZen.value.set(T.zen); SKY.material.uniforms.uHor.value.set(T.hor); SKY.material.uniforms.uStar.value = T.star;
      windowMat.emissiveIntensity = T.lamp; lampMat.color.set(T.lamp > 1 ? '#ffe0a0' : '#efe6c8'); const c = cam, R = 46; sun.target.position.copy(c); sun.position.copy(c).addScaledVector(d, 110); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 260 }); sun.shadow.camera.updateProjectionMatrix();
    } };
  return world;
}
