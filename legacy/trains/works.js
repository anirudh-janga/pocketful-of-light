import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../kit.js';
import { paintwork } from '../mats.js';
// The works, where all five trains are made. Forwards is +x, up is +y, and y = 0
// is the top of the rails.
export const BRASS = '#d0a443', COPPER = '#c0703a', STEEL = '#b9b6ae', IRON = '#3a393f', BLACK = '#2b2a2f', RED = '#b8322a', CREAM = '#f2e8d0';
const V = (x, y, z) => new THREE.Vector3(x, y, z), shapeOf = (p, holes = []) => { const s = new THREE.Shape(p.map((q) => new THREE.Vector2(q[0], q[1]))); for (const h of holes) s.holes.push(new THREE.Path(h.map((q) => new THREE.Vector2(q[0], q[1])))); return s; };
export const arc = (cx, cy, r, a0, a1, n = 10, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * ry]; });
export const rect = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
// a rectangle with rounded corners
export const round = (x, y, w, h, r, n = 4) => { const P = Math.PI / 2; return [...arc(x + w / 2 - r, y - h / 2 + r, r, -P, 0, n), ...arc(x + w / 2 - r, y + h / 2 - r, r, 0, P, n), ...arc(x - w / 2 + r, y + h / 2 - r, r, P, 2 * P, n), ...arc(x - w / 2 + r, y - h / 2 + r, r, 2 * P, 3 * P, n)]; };
export class Works extends Kit {
  // a flat outline in x and y, cut out of a sheet d thick
  slab(p, d, color, z = 0, holes) { const g = new THREE.ExtrudeGeometry(shapeOf(p, holes), { depth: d, bevelEnabled: false }); this.add(g, color, 0, 0, z - d / 2); g.dispose(); return this; }
  // the same piece on both sides
  both(f) { f.call(this, 1); f.call(this, -1); return this; }
  // an outline in z and y, drawn out along x; smooth for roofs and rounded sides
  run(p, L, color, x = 0, smooth = true, caps = true) {
    let area = 0; p.forEach((q, i) => { const n = p[(i + 1) % p.length]; area += q[0] * n[1] - n[0] * q[1]; }); if (area < 0) p = [...p].reverse(); const N = p.length, face = p.map((q, i) => { const n = p[(i + 1) % N], l = Math.hypot(n[0] - q[0], n[1] - q[1]) || 1; return [(n[1] - q[1]) / l, -(n[0] - q[0]) / l]; });
    const at = (i, e) => { const A = face[(i + N) % N], B = face[(i + e + N) % N]; if (!smooth || A[0] * B[0] + A[1] * B[1] < 0.75) return A; const x = A[0] + B[0], y = A[1] + B[1], l = Math.hypot(x, y); return [x / l, y / l]; }; const P = [], M = [], put = (e, q, n) => { P.push(x + (e * L) / 2, q[1], q[0]); M.push(0, n[1], n[0]); };
    for (let i = 0; i < N; i++) { const a = p[i], b = p[(i + 1) % N], na = at(i, -1), nb = at(i, 1); put(-1, a, na); put(1, a, na); put(1, b, nb); put(-1, a, na); put(1, b, nb); put(-1, b, nb); }
    if (caps) for (const t of THREE.ShapeUtils.triangulateShape(p.map((q) => new THREE.Vector2(q[0], q[1])), [])) for (const e of [1, -1]) for (const i of e > 0 ? [t[0], t[2], t[1]] : t) { P.push(x + (e * L) / 2, p[i][1], p[i][0]); M.push(e, 0, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); return this.add(g, color);
  }
  // turned on a lathe: [distance along, radius] pairs, lying along x or standing on y
  turn(p, color, x, y, z, axis = 'y', seg = 20) { const g = new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(Math.max(q[1], 1e-4), q[0])), seg); this.add(g, color, x, y, z, 0, 0, axis === 'x' ? -Math.PI / 2 : 0); g.dispose(); return this; }
  // a bent pipe through points
  pipe(pts, r, color, seg = 6) { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'catmullrom', 0.12), g = new THREE.TubeGeometry(c, Math.max(2, (pts.length - 1) * 5), r, seg); this.add(g, color); g.dispose(); return this; }
  ring(r, t, color, x, y, z, axis = 'z', seg = 20) { const g = new THREE.TorusGeometry(r, t, 5, seg); this.add(g, color, x, y, z, 0, axis === 'x' ? Math.PI / 2 : 0, 0); g.dispose(); return this; }
  // a curved skin: at(u, v) gives a point; u runs forwards and v runs up one side and over
  skin(at, nu, nv, color) { const E = 1e-3, P = [], M = [], I = [], a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv; P.push(...at(u, v)); const c = (x) => Math.min(1, Math.max(0, x)); a.set(...at(c(u + E), v)).sub(b.set(...at(c(u - E), v))); const q = V(...at(u, c(v + E))).sub(V(...at(u, c(v - E)))); a.cross(q); if (a.lengthSq() < 1e-14) a.set(0, 1, 0); a.normalize(); M.push(a.x, a.y, a.z); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const k = i * (nv + 1) + j, l = k + nv + 1; I.push(k, l, l + 1, k, l + 1, k + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setIndex(I); return this.add(g, color); }
  // rows of rivets from one point to another
  rivets(a, b, n, color, r = 0.009) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; this.add(BEAD, color, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 0, 0, 0, r, r, r); } return this; }
  // a thin painted line round a panel, on a side at z
  line(x, y, w, h, color, z, t = 0.012) { for (const s of [-1, 1]) { this.box(w, t, 0.006, color, x, y + (s * h) / 2, z); this.box(t, h, 0.006, color, x + (s * w) / 2, y, z); } return this; }
  // a window in a frame, at the side; kind chooses the room behind it
  pane(x, y, w, h, z, frame, kind = 0) { const s = Math.sign(z); this.room = kind; this.glass(w, h, 0.012, x, y, z); if (frame) { for (const e of [-1, 1]) { this.box(0.022, h + 0.044, 0.02, frame, x + e * (w / 2 + 0.011), y, z + s * 0.004); this.box(w, 0.022, 0.02, frame, x, y + e * (h / 2 + 0.011), z + s * 0.004); } } return this; }
  // hand rail held off the side by little posts
  rail(x0, x1, y, z, color = BRASS, n = 4) { const s = Math.sign(z); this.cyl(0.011, x1 - x0, color, (x0 + x1) / 2, y, z + s * 0.03, 'x', 6); for (let i = 0; i < n; i++) this.cyl(0.009, 0.04, color, x0 + ((x1 - x0) * i) / (n - 1), y, z + s * 0.012, 'z', 5); return this; }
  // buffers, hook and brake hoses
  ends(x, e, beam = RED, trim = CREAM) { this.box(0.06, 0.19, 0.8, beam, x, 0.47, 0); this.box(0.064, 0.014, 0.8, trim, x, 0.565, 0); this.box(0.064, 0.014, 0.8, trim, x, 0.378, 0); for (const z of [-0.28, 0.28]) { this.box(0.02, 0.13, 0.13, BLACK, x + e * 0.035, 0.47, z); this.cyl(0.042, 0.12, IRON, x + e * 0.09, 0.47, z, 'x', 10); this.cyl(0.024, 0.08, STEEL, x + e * 0.17, 0.47, z, 'x', 8); this.turn([[0, 0], [0, 0.085], [0.012, 0.085], [0.03, 0.05], [0.032, 0]], STEEL, x + e * 0.2 - (e < 0 ? 0.03 : 0), 0.47, z, 'x', 14); for (const y of [-0.045, 0.045]) for (const q of [-0.045, 0.045]) this.add(BEAD, STEEL, x + e * 0.048, 0.47 + y, z + q, 0, 0, 0, 0.01, 0.01, 0.01); }
    this.box(0.1, 0.035, 0.03, STEEL, x + e * 0.07, 0.46, 0); this.ring(0.032, 0.01, STEEL, x + e * 0.13, 0.44, 0, 'z', 10); this.ring(0.032, 0.01, STEEL, x + e * 0.13, 0.385, 0, 'x', 10); this.pipe([[x + e * 0.03, 0.42, 0.13], [x + e * 0.09, 0.36, 0.13], [x + e * 0.1, 0.25, 0.12], [x + e * 0.05, 0.2, 0.11]], 0.016, BLACK); this.cyl(0.022, 0.03, BRASS, x + e * 0.045, 0.2, 0.11, 'x', 6); return this; }
  // a lamp with a case, handle and warm lens
  lantern(x, y, z, r = 0.05, body = BLACK, e = 1) { this.cyl(r * 1.15, r * 1.7, body, x - e * r * 0.6, y, z, 'x', 12); this.ring(r * 1.08, r * 0.16, BRASS, x + e * r * 0.26, y, z, 'x', 14); this.cyl(r * 0.5, r * 0.7, body, x - e * r * 0.6, y + r * 1.4, z, 'y', 8); this.ring(r * 0.45, r * 0.09, BRASS, x - e * r * 0.6, y + r * 1.9, z, 'z', 10); this.lamp(r * 0.92, x + e * r * 0.02, y, z); return this; }
  tail(x, y, z, r = 0.04, e = -1) { this.cyl(r * 1.2, r * 1.6 + 0.03, BLACK, x - e * (r * 0.7 + 0.015), y, z, 'x', 10); this.add(BALL, '#e8402c', x, y, z, 0, 0, 0, r, r, r, 'red'); return this; }
  // what holds an upright rail off the side: two short stays, between it and the wall
  stays(x, y, h, z, wall, color = BRASS) { for (const e of [-1, 1]) this.box(0.012, 0.012, Math.abs(z - wall) + 0.012, color, x, y + e * (h / 2 - 0.03), (z + wall) / 2); return this; }
  // an axle, long enough to lie in the boxes on both sides
  axle(x, r, w = 0.62) { return this.cyl(0.026, w, IRON, x, r, 0, 'z', 8); }
  build(own = []) { const g = super.build(); if (this.parts.red?.length) g.add(new THREE.Mesh(mergeGeometries(this.parts.red), redMat)); for (const o of own) g.add(o); return g; }
  constructor() { super(); this.parts.red = []; }
}
const BEAD = new THREE.IcosahedronGeometry(1, 0), BALL = new THREE.SphereGeometry(1, 12, 8), ROD = new THREE.BoxGeometry(1, 1, 1);
export const redMat = new THREE.MeshBasicMaterial({ color: '#e8452e' });
const vertexPaint = () => paintwork('#ffffff', { vertexColors: true });
// Wheels you can see through: rim, tyre, spokes, hub, crank pin and balance weight.
const wheels = new Map();
export function wheel(r, { spokes = 0, color = IRON, tyre = '#8b8a90', weight = false, crank = 0, gauge = 0.18, disc = '#4c4a50' } = {}) {
  const key = JSON.stringify([r, spokes, color, tyre, weight, crank, gauge, disc]); if (!wheels.has(key)) { const k = new Works();
    for (const s of [-1, 1]) { const z = s * gauge, turn = s < 0 ? Math.PI / 2 : 0, w = [Math.cos(turn), Math.sin(turn)]; k.slab(arc(0, 0, r, 0, Math.PI * 2, 32), 0.05, tyre, z, [arc(0, 0, r * 0.9, 0, Math.PI * 2, 32)]); k.slab(arc(0, 0, r * 1.06, 0, Math.PI * 2, 32), 0.012, tyre, z - s * 0.03, [arc(0, 0, r * 0.88, 0, Math.PI * 2, 32)]);
      if (spokes) { k.slab(arc(0, 0, r * 0.91, 0, Math.PI * 2, 32), 0.042, color, z + s * 0.004, [arc(0, 0, r * 0.8, 0, Math.PI * 2, 32)]); for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2; k.box(r * 0.66, r * 0.075, 0.026, color, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, z, 0, 0, a); } k.cyl(r * 0.2, 0.06, color, 0, 0, z + s * 0.008, 'z', 14); k.cyl(r * 0.1, 0.03, STEEL, 0, 0, z + s * 0.045, 'z', 10); }
      else { k.cyl(r * 0.9, 0.034, disc, 0, 0, z, 'z', 26); k.ring(r * 0.62, r * 0.05, color, 0, 0, z + s * 0.018); k.cyl(r * 0.26, 0.07, color, 0, 0, z + s * 0.014, 'z', 12); k.cyl(r * 0.12, 0.02, STEEL, 0, 0, z + s * 0.056, 'z', 8); }
      if (weight) { const p = turn + Math.PI; k.slab([...arc(0, 0, r * 0.84, p - 0.62, p + 0.62, 8), ...arc(0, 0, r * 0.52, p + 0.5, p - 0.5, 6)], 0.04, color, z + s * 0.012); }
      if (crank) { k.box(crank * 1.1, r * 0.2, 0.02, color, (w[0] * crank) / 2, (w[1] * crank) / 2, z + s * 0.03, 0, 0, turn); k.cyl(r * 0.09, 0.11, STEEL, w[0] * crank, w[1] * crank, z + s * 0.085, 'z', 10); } }
    k.cyl(0.03, gauge * 2, IRON, 0, 0, 0, 'z', 8); wheels.set(key, mergeGeometries(k.parts.solid)); }
  const m = new THREE.Mesh(wheels.get(key), vertexPaint()); m.castShadow = true; return m;
}
// A part that moves: made like anything else, then handed over on its own.
export function piece(make) { const k = new Works(); make(k); return k.build(); }
// Rods and valve gear, worked from the crank as the wheels turn.
export function motion(group, { R, drivers, main, crank, cylX, cylY, z = 0.3, L = 1, rod = STEEL, valve = true, inside = false }) {
  const rm = paintwork(rod), jm = paintwork('#8f8c86'), sides = [];
  const bar = (h, d, mat = rm) => { const m = new THREE.Mesh(ROD, mat); m.castShadow = true; m.scale.set(1, h, d); group.add(m); return (ax, ay, bx, by, z) => { m.position.set((ax + bx) / 2, (ay + by) / 2, z); m.scale.x = Math.hypot(bx - ax, by - ay) + h * 0.7; m.rotation.z = Math.atan2(by - ay, bx - ax); }; };
  for (const s of [-1, 1]) if (inside) sides.push({ s, side: bar(0.045, 0.02) }); else sides.push({ s, side: bar(0.045, 0.02), con: bar(0.05, 0.022), pis: bar(0.026, 0.026), head: bar(0.1, 0.04, jm), ret: bar(0.034, 0.016, jm), ecc: bar(0.024, 0.014), link: bar(0.05, 0.016, jm), rad: bar(0.022, 0.014), comb: bar(0.024, 0.014, jm), drop: bar(0.022, 0.014, jm) });
  return (run) => { for (const q of sides) { const s = q.s, th = -run / R + (s < 0 ? Math.PI / 2 : 0), cx = Math.cos(th) * crank, cy = Math.sin(th) * crank, z0 = s * (z + 0.0), px = drivers[main] + cx, py = R + cy, hx = px + Math.sqrt(L * L - (py - cylY) ** 2); q.side(drivers[0] + cx, py, drivers[drivers.length - 1] + cx, py, z0); if (inside) continue; q.con(px, py, hx, cylY, z0 + s * 0.028); q.pis(hx, cylY, cylX, cylY, z0 + s * 0.03); q.head(hx - 0.04, cylY, hx + 0.04, cylY, z0 + s * 0.032);
    if (!valve) { for (const k of ['ret', 'ecc', 'link', 'rad', 'comb', 'drop']) q[k](0, 0.5, 0.001, 0.5, 0); continue; }
    const rx = px - Math.sin(th) * crank * 0.75 - cx * 0.55, ry = py + Math.cos(th) * crank * 0.75 - cy * 0.55, lx = drivers[main] + L * 0.52, ly = cylY + 0.2, sw = Math.sin(th + 0.1) * 0.3, bx = lx + Math.sin(sw) * 0.17, by = ly - Math.cos(sw) * 0.17; q.ret(px, py, rx, ry, z0 + s * 0.05); q.ecc(rx, ry, bx, by, z0 + s * 0.056); q.link(lx - Math.sin(sw) * 0.1, ly + Math.cos(sw) * 0.1, bx, by, z0 + s * 0.05); const vx = cylX - 0.02 + Math.sin(sw) * 0.09; q.rad(lx, ly, vx, cylY + 0.19, z0 + s * 0.044); q.comb(vx, cylY + 0.2, hx + 0.02, cylY - 0.1, z0 + s * 0.052); q.drop(hx, cylY, hx + 0.02, cylY - 0.1, z0 + s * 0.045); } };
}
// Painted lettering on a small plate.
const plates = new Map();
export function plate(text, w, h, x, y, z, { ink = '#f3d27a', ground = '#7a1f1f', edge = ink, font = 'Georgia, serif', turn = 0, bold = 600, shade = null } = {}) {
  const key = [text, w, h, ink, ground, shade].join(); if (!plates.has(key)) { const c = document.createElement('canvas'), H = 64, W = (c.width = Math.round((H * w) / h)); c.height = H; const g = c.getContext('2d'); if (ground) { g.fillStyle = ground; g.fillRect(0, 0, W, H); g.strokeStyle = edge; g.lineWidth = 5; g.strokeRect(4, 4, W - 8, H - 8); } g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = 42; do g.font = `${bold} ${f}px ${font}`; while (g.measureText(text).width > W - 26 && --f > 8); if (shade) { g.fillStyle = shade; for (const o of [1, 2, 3, 4]) g.fillText(text, W / 2 - o, H / 2 + 2 + o); g.fillStyle = ink; } g.fillText(text, W / 2, H / 2 + 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; plates.set(key, paintwork('#ffffff', { map: t, transparent: !ground, alphaTest: ground ? 0 : 0.4, polygonOffset: !ground, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); }
  // a plate has some thickness behind it; bare letters are painted on, so they lie on the paint
  const m = new THREE.Mesh(ground ? new THREE.BoxGeometry(w, h, 0.016).translate(0, 0, -0.008) : new THREE.PlaneGeometry(w, h), plates.get(key)); m.position.set(x, y, z); m.rotation.y = turn || (z < 0 ? Math.PI : 0); return m;
}
// Two axles in a sprung frame, for carriages.
export function bogie(k, wheels, x, { r = 0.15, base = 0.62, frame = IRON, spring = '#5d5b62', wheelOf = {} } = {}) {
  k.box(0.14, 0.07, 0.62, frame, x, r + 0.08, 0); k.cyl(0.07, 0.27, frame, x, r + 0.225, 0, 'y', 12); k.both((s) => { const z = s * 0.265, a = base / 2; k.slab([[x - a - 0.13, r - 0.03], [x - a + 0.1, r - 0.03], [x - a + 0.16, r + 0.02], [x + a - 0.16, r + 0.02], [x + a - 0.1, r - 0.03], [x + a + 0.13, r - 0.03], [x + a + 0.13, r + 0.07], [x - a - 0.13, r + 0.07]], 0.042, frame, z); for (const e of [-a, a]) { k.box(0.1, 0.1, 0.05, spring, x + e, r, z + s * 0.022); k.cyl(0.03, 0.02, STEEL, x + e, r, z + s * 0.055, 'z', 8); } for (let i = 0; i < 4; i++) k.box(0.34 - i * 0.07, 0.022, 0.045, spring, x, r + 0.005 - i * 0.02, z + s * 0.03); for (const e of [-0.13, 0.13]) k.cyl(0.02, 0.09, STEEL, x + e, r + 0.055, z + s * 0.03, 'y', 6); });
  for (const e of [-1, 1]) { const m = wheel(r, wheelOf); m.position.set(x + (e * base) / 2, r, 0); wheels.push({ mesh: m, r }); }
}
export const finish = (k, wheels, extra = {}, own = []) => { const group = k.build([...own, ...wheels.map((w) => w.mesh)]); return { group, wheels, ...extra }; };
