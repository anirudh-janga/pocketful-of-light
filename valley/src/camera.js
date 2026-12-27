import * as THREE from 'three';
import { hAt, field, dWater, lakeEdge, RAILS } from './land.js';
import { railAt, inTunnel, gapAt, MOUTHS, LOOP } from './track.js';
import { clamp, ss, mix, hash } from './util.js';
// The camera looks after itself. You choose how to follow; dragging turns it
// and pinching brings it closer.
export const WAYS = [
  { id: 'side', name: 'Alongside', yaw: 0.95, pitch: 0.14, dist: 8.5, near: 3.4, far: 40, lead: 0.32 },
  { id: 'front', name: 'Ahead', yaw: 0.36, pitch: 0.06, dist: 6.5, near: 3, far: 30, lead: 0 },
  { id: 'window', name: 'Window', fov: 58 },
  { id: 'line', name: 'By the line', fov: 40 },
  { id: 'sky', name: 'From above', yaw: 2.5, pitch: 0.52, dist: 34, near: 10, far: 85, lead: 0.5 },
];
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), eye = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const floor = (x, z) => Math.max(hAt(x, z), field(dWater, x, z) < 0.3 ? (lakeEdge(x, z) < 1 ? 0 : -9) : -9);
// While a train is under the hill the camera goes on ahead and waits outside.
const IN = (MOUTHS[0] / RAILS.length) * LOOP, OUT = (MOUTHS[1] / RAILS.length) * LOOP;
export const under = (s) => { const q = ((s % LOOP) + LOOP) % LOOP; return q > IN - 5 && q < OUT + 6; };
const EXIT = (() => { let best = null; for (let k = 0; k < 40; k++) { railAt(OUT + 10 + (k >> 1) * 0.5, a); railAt(OUT + 10.5 + (k >> 1) * 0.5, b); c.subVectors(b, a).normalize(); const side = k % 2 ? 1 : -1, x = a.x - c.z * 3.4 * side, z = a.z + c.x * 3.4 * side, g = hAt(x, z), y = Math.max(g + 0.6, a.y + 0.6), m = railAt(OUT + 1, {}); let clear = 0; for (let f = 0.05; f < 1; f += 0.05) clear = Math.max(clear, hAt(mix(x, m.x, f), mix(z, m.z, f)) - mix(y, m.y + 1, f)); const score = -clear * 3 - Math.abs(g - a.y); if (!best || score > best.score) best = { x, y, z, score }; } return best; })();
export class Rider {
  constructor(cam) { this.cam = cam; this.fov = 46; this.lift = 0; this.spot = null; this.heading = null; this.turnX = this.turnY = 0; this.tilt = 0; this.block = () => 0; this.go('side'); }
  go(id) { const w = (this.way = WAYS.find((q) => q.id === id)); this.yaw = w.yaw || 0; this.pitch = w.pitch || 0; this.dist = w.dist || 0; this.fov = w.fov || 46; this.turnX = this.turnY = 0; this.spot = null; this.heading = null; this.lift = 0; this.fresh = true; this.rise = 0; this.lean = 0; this.lens = 1; }
  drag(dx, dy) { const w = this.way; if (w.dist && !this.away) { this.yaw -= dx * 0.005; this.pitch = clamp(this.pitch + dy * 0.004, -0.12, 1.25); } else { const k = this.fov * 0.00012 * 0.35; this.turnX += dx * k * 1.2; this.turnY = clamp(this.turnY + dy * k, -0.7, 0.7); if (w.id === 'window') this.turnX = clamp(this.turnX, -1.15, 1.15); } }
  zoom(k) { const w = this.way; if (w.dist) { const d = clamp(this.dist * k, w.near, w.far); if (d === this.dist) this.fov = clamp(this.fov * k, 14, 60); else this.dist = d; if (this.fov < 46 && k > 1) this.fov = Math.min(46, this.fov * k); } else this.fov = clamp(this.fov * k, 12, 64); }
  // a good place to wait: near the line, a little to one side, with a clear view
  wait(t) { let best = null; for (let k = 0; k < 26; k++) { const s = t.s + 15 + hash(k, Math.round(t.s)) * 14; if (inTunnel(s) || inTunnel(s - 9)) continue; railAt(s, a); railAt(s + 0.5, b); c.subVectors(b, a).normalize(); const side = k % 2 ? 1 : -1, off = 2.7 + hash(k, 5) * 4.5, x = a.x - c.z * off * side, z = a.z + c.x * off * side, g = hAt(x, z); if (field(dWater, x, z) < 0.6) continue; if (this.block(x, z)) continue; const y = Math.max(g + 0.75, a.y + 0.45), score = -Math.abs(g + 0.8 - a.y) * 0.9 - (g > a.y + 1.6 ? 9 : 0) + ss(2, 6, gapAt(s - 6)) * 0.8 + hash(k, 9) * 0.9; if (!best || score > best.score) best = { x, y, z, s, score }; }
    if (best) this.spot = best; else if (!this.spot) { railAt(t.s + 20, a); this.spot = { x: a.x + 3, y: Math.max(a.y + 1, hAt(a.x + 3, a.z) + 1), z: a.z, s: t.s + 20 }; } this.turnX = this.turnY = 0; }
  update(t, dt) {
    const w = this.way, cam = this.cam; let fov = this.fov;
    const lead = w.dist ? Math.min(t.length * w.lead, w.id === 'side' ? 3.2 : 99) : 0, away = w.id !== 'line' && under(t.s - (w.id === 'window' ? t.length * 0.5 : lead)); if (away !== !!this.away) { this.away = away; this.fresh = true; this.heading = null; this.turnX = this.turnY = 0; this.cut?.(); }
    if (away) {
      eye.set(EXIT.x, EXIT.y + this.rise, EXIT.z); railAt(OUT, a); a.y += 0.95; const q = ((t.s % LOOP) + LOOP) % LOOP; if (q > OUT && q < OUT + 40) { railAt(t.s - 1.5, b); b.y += 0.95; a.lerp(b, ss(0, 7, q - OUT) * 0.75); } a.sub(eye); const y = Math.atan2(a.x, a.z) + this.turnX, p = clamp(Math.asin(a.y / a.length()) + 0.04 + this.turnY, -1.2, 1.2); fov = Math.min(fov, 46); cam.position.copy(eye); cam.lookAt(eye.x + Math.sin(y) * Math.cos(p), eye.y + Math.sin(p), eye.z + Math.cos(y) * Math.cos(p));
    } else if (w.dist) {
      const s = t.s - lead; railAt(s, a); railAt(s - 3, b); railAt(s + 3, c); const h = Math.atan2(c.x - b.x, c.z - b.z); if (this.heading === null) this.heading = h; const d = Math.atan2(Math.sin(h - this.heading), Math.cos(h - this.heading)); this.heading += d * (1 - Math.exp(-dt * 1.2)); a.y += 0.85 + this.tilt;
      const Y = this.heading + this.yaw, put = (p) => { const q = Math.cos(p); eye.set(a.x + Math.sin(Y) * q * this.dist, a.y + Math.sin(p) * this.dist, a.z + Math.cos(Y) * q * this.dist); };
      // rise just enough to see over hills, roofs and treetops
      let need = 0; for (; need < 1.2; need += 0.05) { put(this.pitch + need); let clear = eye.y > floor(eye.x, eye.z) + 0.45 && !this.block(eye.x, eye.z, eye.y); for (let k = 0.3; clear && k < 1; k += 0.17) { const x = mix(a.x, eye.x, k), y = mix(a.y, eye.y, k), z = mix(a.z, eye.z, k); if (y < hAt(x, z) + 0.05) clear = inTunnel(s); } if (clear) break; }
      this.lift = this.fresh ? need : this.lift + (need - this.lift) * (1 - Math.exp(-dt * (need > this.lift ? 4 : 0.9))); this.fresh = false; put(this.pitch + this.lift); eye.y = Math.max(eye.y, floor(eye.x, eye.z) + 0.45) + this.rise; cam.position.copy(eye); cam.lookAt(a);
    } else if (w.id === 'window') {
      const i = t.cars.findIndex((v) => /coach|railcar|dining/.test(v.id)), v = t.cars[i < 0 ? t.cars.length - 1 : i], L = v.spec.length; v.group.updateMatrixWorld(); const m = v.group.matrixWorld, side = this.side || -1; eye.set(L * 0.1, 1.12, 0.66 * side).applyMatrix4(m); eye.y += 0.01; const y = v.group.rotation.y + (side > 0 ? 0 : Math.PI) + 0.55 * side + this.turnX, p = -0.02 + this.turnY; cam.position.copy(eye); cam.lookAt(eye.x + Math.sin(y) * Math.cos(p), eye.y + Math.sin(p), eye.z + Math.cos(y) * Math.cos(p));
    } else {
      const to = this.spot ? t.s - this.spot.s : 99; if (!this.spot || to > t.length + 7 || to < -40) this.wait(t); const q = this.spot; eye.set(q.x, q.y + this.rise, q.z); a.copy(t.head); a.y += 0.75; if (t.s > q.s) a.lerp(t.mid, ss(0, t.length, t.s - q.s)); a.sub(eye); const y = Math.atan2(a.x, a.z) + this.turnX, p = clamp(Math.asin(a.y / a.length()) + 0.05 + this.turnY, -1.2, 1.2); cam.position.copy(eye); cam.lookAt(eye.x + Math.sin(y) * Math.cos(p), eye.y + Math.sin(p), eye.z + Math.cos(y) * Math.cos(p));
    }
    fov *= cam.aspect < 1 ? 1.22 : 1; cam.fov = (Math.atan(Math.tan((fov * Math.PI) / 360) / this.lens) * 360) / Math.PI; if (this.lean) cam.rotateX(this.lean); cam.up.copy(UP); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
}
