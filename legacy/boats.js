import * as THREE from 'three';
import { Solid, M, BOX, CYL, CONE, BALL } from './solid.js';
import { hull, sail, sailboat, steamer, rowboat, rock } from './craft.js';
import { jetty, lilyPad, whiteLily, pinkLily } from './lib/shore.js';
import { isle } from './isles/here.js';
import { lakeEdge, quietAt, QUIET, hAt } from './land.js';
import { Cards } from './cards.js';

import { dice, hash } from './util.js';
// The little fleet. Every boat keeps to its own loop, well clear of the shore
// and of the others. The water shader reads uBoats to draw their ripples.
const [MX, MZ] = isle.boats?.mid || [0, 0];
export const MID = { x: MX, z: MZ }, uBoats = { value: Array.from({ length: 5 }, () => new THREE.Vector4(9e3, 9e3, 1, 0)) };
const shore = (a, e) => { let lo = 3, hi = 80; for (let k = 0; k < 26; k++) { const m = (lo + hi) / 2; lakeEdge(MID.x + Math.cos(a) * m, MID.z + Math.sin(a) * m) < e ? (lo = m) : (hi = m); } return lo; };
const ring = () => { const n = 72, r = Array.from({ length: n }, (_, k) => shore((k / n) * Math.PI * 2, -8)), s = r.map((_, k) => { let m = 1e9; for (let q = -5; q <= 5; q++) m = Math.min(m, r[(k + q + n) % n]); return m; }), t = s.map((_, k) => { let m = 0; for (let q = -5; q <= 5; q++) m += s[(k + q + n) % n]; return m / 11; }); return new THREE.CatmullRomCurve3(t.map((q, k) => new THREE.Vector3(MID.x + Math.cos((k / n) * 6.2832) * q, 0, MID.z + Math.sin((k / n) * 6.2832) * q)), true); };
const oval = (x, z, a, b, dir = 1) => new THREE.CatmullRomCurve3(Array.from({ length: 16 }, (_, k) => new THREE.Vector3(x + Math.cos((k / 16) * 6.2832 * dir) * a, 0, z + Math.sin((k / 16) * 6.2832 * dir) * b)), true);
export const JETTY = isle.boats?.jetty && (() => { const [jx, jz] = isle.boats.jetty, a = Math.atan2(jz, jx), r = shore(a, 0), dx = -Math.cos(a), dz = -Math.sin(a), x = MID.x + Math.cos(a) * r, z = MID.z + Math.sin(a) * r; return { x, z, dx, dz, len: 6.2, y: 0.42 }; })();

export const FLEET = isle.boats ? isle.boats.fleet({ ring, oval }) : []; // way, speed in steps a second, radius of the hull
for (const f of FLEET) f.len = f.way.getLength();
export function where(f, t, out = {}) { const u = (((t * f.v) / f.len + 0.13) % 1 + 1) % 1, p = f.way.getPointAt(u), d = f.way.getTangentAt(u); return Object.assign(out, { x: p.x, z: p.z, dx: d.x, dz: d.z }); }
// a place may bring boats of its own: isle.boats.kinds = { id: { name, make(tools) } }
const OWN = isle.boats?.kinds || {}, MAKE = { steamer, sail: sailboat, row: rowboat, ...Object.fromEntries(Object.entries(OWN).map(([k, b]) => [k, (...a) => b.make({ hull, sail, Solid, M, BOX, CYL, CONE, BALL, THREE }, ...a)])) };
export const BOATS = { steamer: 'Lake steamer', sail: 'Sailing boat', row: 'Rowing boat', ...Object.fromEntries(Object.entries(OWN).map(([k, b]) => [k, b.name])) };
export function buildBoats(scene) {
  const { rnd, rr, pick } = dice(43), models = FLEET.map((f) => MAKE[f.kind](...(f.look || []))); if (models.length) scene.add(...models);
  const S = new Solid(), J = JETTY || { x: 0, z: 0, dx: 1, dz: 0, len: 0, y: 0 }, ry = -Math.atan2(J.dz, J.dx), at = (d, s) => [J.x + J.dx * d - J.dz * s, J.z + J.dz * d + J.dx * s]; if (JETTY) jetty(S, J, { pick, rr });
  // water lilies in the quiet shallows
  // lilies on the quiet lakes, near the shore
  QUIET.filter((l) => !l.lively).forEach((l) => { for (let k = 0, n = 0; k < 400 && n < 16; k++) { const x = l.x + rr(-1, 1) * l.rx, z = l.z + rr(-1, 1) * l.rz, e = quietAt(x, z).e; if (e > -0.9 || e < -3.2 || z > l.z + l.rz * 0.4) continue; n++; for (let q = 0; q < 6; q++) { const px = x + rr(-0.7, 0.7), pz = z + rr(-0.7, 0.7), s = rr(0.12, 0.24); if (quietAt(px, pz).e > -0.4) continue; lilyPad(S, px, l.y + 0.02, pz, s, rnd() * 6, pick); if (q < 2) whiteLily(S, px, l.y + 0.07, pz); } } });
  const pads = []; if (isle.waterfowl) for (let k = 0; k < 900 && pads.length < 130; k++) { const x = rr(-46, 48), z = rr(-6, 56), e = lakeEdge(x, z); if (e > -0.8 || e < -3.4 || hAt(x, z) > -0.25 || Math.sin(x * 0.4) + Math.cos(z * 0.33) < 0.9 || Math.hypot(x - J.x, z - J.z) < 9) continue; const n = 3 + Math.floor(rnd() * 5); for (let q = 0; q < n; q++) { const a = rnd() * 6.3, r = rr(0.1, 0.75), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, s = rr(0.12, 0.24); if (lakeEdge(px, pz) > -0.4) continue; pads.push(1); lilyPad(S, px, 0.025, pz, s, a, pick); if (q === 0) pinkLily(S, px, pz, pick(['#f6b8cc', '#fff6f2', '#ee9ab8'])); } }
  scene.add(S.mesh()); const rows = JETTY ? [rowboat('#b5483c'), rowboat('#4f7391'), rowboat('#4f7d52')] : [], steam = FLEET.findIndex((f) => f.kind === 'steamer'); rows.forEach((b, i) => { const [x, z] = at(2.3 + (i > 1 ? 0.6 : i * 2.5), i > 1 ? -1.15 : 1.15); b.position.set(x, 0.06, z); b.userData.ry = ry + rr(-0.1, 0.1) + (i % 2) * Math.PI; scene.add(b); });
  const smoke = new Cards(2, true, 40); scene.add(smoke.build()); smoke.mesh.geometry.instanceCount = 40; const puffs = Array.from({ length: 40 }, () => [0, -99, 0, 1e9]); let next = 0, due = 0, last = 0; const o = {}, fv = new THREE.Vector3();
  return { models, rows, uBoats,
    update(t) { const dt = Math.min(0.2, Math.max(0, t - last)); last = t; FLEET.forEach((f, i) => { where(f, t, o); const m = models[i], big = f.kind === 'steamer' || f.steady; m.position.set(o.x, 0, o.z); m.rotation.set(0, -Math.atan2(o.dz, o.dx), 0, 'YXZ'); rock(m, t, i, big); uBoats.value[i]?.set(o.x, o.z, o.dx, o.dz); });
      rows.forEach((b, i) => { b.position.y = 0.06 + Math.sin(t * 1.3 + i * 2) * 0.025; b.rotation.set(Math.sin(t * 1.1 + i) * 0.055, b.userData.ry + Math.sin(t * 0.4 + i) * 0.04, Math.sin(t * 0.9 + i * 1.7) * 0.03, 'YXZ'); });
      due -= dt; if (steam >= 0 && due <= 0) { due = 0.24; fv.copy(models[steam].userData.funnel).applyEuler(models[steam].rotation).add(models[steam].position); puffs[next] = [fv.x, fv.y, fv.z, 0]; next = (next + 1) % 40; } let n = 0; puffs.forEach((p, k) => { p[3] += dt; const a = p[3] / 9; smoke.buf.array.set([p[0] + a * 2.2, a < 1 ? p[1] + a * 2.6 : -99, p[2] + a, 0.16 + a * 0.75, hash(k, 1) - 0.5, 0.6, hash(1, k) - 0.5, k + a, 0.93, 0.92, 0.92, a < 1 ? (1 - a) * 0.6 : 0], n++ * 12); }); smoke.buf.needsUpdate = true; } };
}
