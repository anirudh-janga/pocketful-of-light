import * as THREE from 'three';
import { hAt, field, dWater, waterAt, RAILS } from './land.js';
import { Inside } from './inside.js';
import { light } from './light.js';
import { railAt, inTunnel, gapAt, MOUTHS, LOOP, tunnelLamp } from './track.js';
import { vehicleAt } from './hull.js';
import { Walker, EYE } from './walk.js';
import { clamp, ss, mix, hash } from './util.js';
// The camera looks after itself. You choose how to follow; dragging turns it
// and pinching brings it closer.
export const WAYS = [
  { id: 'side', name: 'Alongside', yaw: 0.95, pitch: 0.14, dist: 8.5, near: 3.4, far: 40, lead: 0.32 },
  { id: 'front', name: 'Ahead', yaw: 0.36, pitch: 0.06, dist: 6.5, near: 3, far: 30, lead: 0 },
  { id: 'window', name: 'Window', fov: 58 },
  { id: 'inside', name: 'Inside', fov: 60 },
  { id: 'line', name: 'By the line', fov: 40 },
  { id: 'walk', name: 'On foot', fov: 58 },
  { id: 'sky', name: 'From above', yaw: 2.5, pitch: 0.52, dist: 34, near: 10, far: 85, lead: 0.5 },
];
// the same choice from a boat
export const BOATWAYS = [
  { id: 'boat', name: 'On board', fov: 58 },
  { id: 'boatside', name: 'Alongside', yaw: 0.95, pitch: 0.16, dist: 7, near: 3, far: 32 },
  { id: 'boatsky', name: 'From above', yaw: 2.5, pitch: 0.5, dist: 26, near: 9, far: 75 },
];
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), eye = new THREE.Vector3(), hand = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const floor = (x, z) => Math.max(hAt(x, z), field(dWater, x, z) < 0.3 ? waterAt(x, z) : -9);
// an engine or an open wagon has no room to step into, so the view starts to climb over it sooner
const ROOMY = (vehicle) => (vehicle.spec.window ? 0.16 : 0.6);
// While a train is under the hill you sit inside it.
const IN = (MOUTHS[0] / RAILS.length) * LOOP, OUT = (MOUTHS[1] / RAILS.length) * LOOP;
export const under = (s) => { const q = ((s % LOOP) + LOOP) % LOOP; return q > IN - 5 && q < OUT + 6; };
const dim = (s) => { const q = ((s % LOOP) + LOOP) % LOOP; return ss(IN - 3, IN + 2, q) * ss(OUT + 3, OUT - 2, q); };
export class Rider {
  constructor(cam) { this.cam = cam; this.fov = 46; this.lift = 0; this.spot = null; this.heading = null; this.turnX = this.turnY = 0; this.tilt = 0; this.block = this.leafy = () => 0; this.cars = []; this.reaching = false; this.came = null; this.room = new Inside(); this.walker = new Walker(); this.push = [0, 0]; this.go('side'); }
  go(id) { if (id !== 'walk') this.leave?.(); this.came = null; this.reaching = false; const w = (this.way = WAYS.find((q) => q.id === id) || BOATWAYS.find((q) => q.id === id)); this.yaw = w.yaw || 0; this.pitch = w.pitch || 0; this.dist = w.dist || 0; this.fov = w.fov || 46; this.turnX = this.turnY = 0; this.spot = null; this.heading = null; this.lift = 0; this.fresh = true; this.rise = 0; this.lean = 0; this.lens = 1; this.peep = 60; }
  drag(dx, dy) { const w = this.way; if (w.dist && !this.indoors) { this.reaching = true; this.yaw -= dx * 0.005; this.pitch = clamp(this.pitch + dy * 0.004, -0.12, 1.25); } else if (w.id === 'walk') { const k = this.fov * 0.00006; this.walker.turn(dx * k, dy * k); } else { const k = (this.indoors ? 60 : this.fov) * 0.00012 * 0.35; this.turnX += dx * k * 1.2; this.turnY = clamp(this.turnY + dy * k, -0.8, 0.9); if (w.id === 'window') this.turnX = clamp(this.turnX, -1.15, 1.15); } }
  zoom(k) { const w = this.way; if (this.indoors) { if (this.came && this.peep >= 74 && k > 1) return this.stepOut(); this.peep = clamp(this.peep * k, 16, 74); return; } if (w.dist) { this.reaching = true; const d = clamp(this.dist * k, w.near, w.far); if (d === this.dist) this.fov = clamp(this.fov * k, 14, 60); else this.dist = d; if (this.fov < 46 && k > 1) this.fov = Math.min(46, this.fov * k); } else this.fov = clamp(this.fov * k, 12, 64); }
  // a good place to wait: near the line, a little to one side, with a clear view
  wait(t) { let best = null; for (let k = 0; k < 26; k++) { const s = t.s + 15 + hash(k, Math.round(t.s)) * 14; if (inTunnel(s) || inTunnel(s - 9)) continue; railAt(s, a); railAt(s + 0.5, b); c.subVectors(b, a).normalize(); const side = k % 2 ? 1 : -1, off = 2.7 + hash(k, 5) * 4.5, x = a.x - c.z * off * side, z = a.z + c.x * off * side, g = hAt(x, z); if (field(dWater, x, z) < 0.6) continue; if (this.block(x, z) || this.leafy(x, z)) continue; let shut = 0; for (const back of [0, 6, 12]) { railAt(s - back, b); for (let q = 0.12; q < 0.9; q += 0.13) if (this.block(x + (b.x - x) * q, z + (b.z - z) * q) || this.leafy(x + (b.x - x) * q, z + (b.z - z) * q)) { shut++; break; } } const y = Math.max(g + 0.75, a.y + 0.45), score = -Math.abs(g + 0.8 - a.y) * 0.9 - (g > a.y + 1.6 ? 9 : 0) + ss(2, 6, gapAt(s - 6)) * 0.8 + hash(k, 9) * 0.9 - shut * 3; if (!best || score > best.score) best = { x, y, z, s, score }; }
    if (best) this.spot = best; else if (!this.spot) { railAt(t.s + 20, a); this.spot = { x: a.x + 3, y: Math.max(a.y + 1, hAt(a.x + 3, a.z) + 1), z: a.z, s: t.s + 20 }; } this.turnX = this.turnY = 0; }
  // your own two feet: the world from eye height
  stroll(dt, scene) { const k = this.walker, cam = this.cam; if (this.away) this.away = false; this.indoors = false; this.room.enter(null, scene); cam.near = 0.05; k.update(dt, ...this.push, this.cars || []); k.feet(light.uFeet.value); eye.set(k.x, k.y + EYE + k.bob() + this.rise * 0.12, k.z); cam.position.copy(eye); const p = clamp(k.pitch + this.lean, -1.4, 1.4), q = Math.cos(p); cam.lookAt(eye.x + Math.sin(k.yaw) * q, eye.y + Math.sin(p), eye.z + Math.cos(k.yaw) * q); this.lensOn(this.fov); }
  // from a boat: your seat in it, or a view of it from outside
  sail(dt, scene) {
    const { model, seat, own } = this.vessel, w = this.way, cam = this.cam; this.indoors = this.away = false; this.room.enter(null, scene); model.updateMatrixWorld(); const h = model.rotation.y + Math.PI / 2;
    if (!w.dist) { cam.near = 0.05; eye.set(...seat).applyMatrix4(model.matrixWorld); eye.y += this.rise * 0.1; const y = (own ? 0 : h) + this.turnX, p = clamp(this.turnY + this.lean - 0.05, -1.4, 1.4), q = Math.cos(p); cam.position.copy(eye); cam.lookAt(eye.x + Math.sin(y) * q, eye.y + Math.sin(p), eye.z + Math.cos(y) * q); if (!this.lean) cam.rotateZ(model.rotation.x * 0.35); this.lensOn(this.fov); return; }
    cam.near = 0.12; if (this.heading === null) this.heading = h; this.heading += Math.atan2(Math.sin(h - this.heading), Math.cos(h - this.heading)) * (1 - Math.exp(-dt)); a.copy(model.position); a.y += (this.vessel.big ? 1.5 : 0.6) + this.tilt; const Y = this.heading + this.yaw;
    for (let p = Math.max(0.03, this.pitch); p < 1.4; p += 0.06) { const q = Math.cos(p); eye.set(a.x + Math.sin(Y) * q * this.dist, a.y + Math.sin(p) * this.dist, a.z + Math.cos(Y) * q * this.dist); let clear = eye.y > floor(eye.x, eye.z) + 0.6 && !this.block(eye.x, eye.z, eye.y); for (let k = 0.25; clear && k < 1; k += 0.15) { const x = mix(a.x, eye.x, k), z = mix(a.z, eye.z, k); clear = mix(a.y, eye.y, k) > hAt(x, z) + 0.45; } if (clear) break; } eye.y += this.rise; cam.position.copy(eye); cam.lookAt(a); if (this.lean) cam.rotateX(this.lean); this.lensOn(this.fov);
  }
  // You turned the view into a carriage: from here on you are in its room, still facing the same way
  stepIn(train) {
    const from = this.way.id, facing = this.cam.getWorldDirection(new THREE.Vector3());
    this.go('inside');
    this.came = from;
    const room = this.room.get(train.id), heading = this.room.car(train).group.rotation.y + Math.PI / 2 + room.o.yaw;
    const turn = Math.atan2(facing.x, facing.z) - heading;
    this.turnX = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.moved?.();
  }
  // and coming back as far as it goes takes you out again
  stepOut() {
    this.go(this.came);
    this.moved?.();
  }
  // looking somewhere else: the grass forgets you were there
  leave() { for (const f of light.uFeet.value) f.z = 0; this.push = [0, 0]; }
  update(t, dt, scene, time = 0) {
    const w = this.way, cam = this.cam; let fov = this.fov;
    if (w.id === 'walk') return this.stroll(dt, scene); if (this.vessel) return this.sail(dt, scene);
    const lead = w.dist ? Math.min(t.length * w.lead, w.id === 'side' ? 3.2 : 99) : 0, away = w.id !== 'line' && under(t.s - (w.id === 'window' ? t.length * 0.5 : lead)); if (away !== !!this.away) { this.away = away; this.fresh = true; this.heading = null; this.turnX = this.turnY = 0; this.cut?.(); }
    const indoors = (this.indoors = away || w.id === 'inside'); this.room.enter(indoors ? t : null, scene); cam.near = indoors ? 0.02 : 0.12;
    if (indoors) {
      const r = this.room, v = r.car(t), o = r.now.o, i = t.cars.indexOf(v), s = t.s - t.cars.slice(0, i).reduce((l, c) => l + c.spec.length + 0.2, 0) - v.spec.length / 2; r.update(time, dt, dim(s), tunnelLamp(s) + 3); r.walk(dt, ...this.push, o.yaw + this.turnX); r.seat(eye); eye.y += Math.min(this.rise * 0.05, 0.3) + Math.sin(time * 5.1) * 0.0012 * Math.min(1, t.v / 3);
      const y = v.group.rotation.y + Math.PI / 2 + o.yaw + this.turnX, p = clamp(o.pitch + this.turnY, -1.3, 1.3); fov = this.peep; cam.position.copy(eye); cam.lookAt(eye.x + Math.sin(y) * Math.cos(p), eye.y + Math.sin(p), eye.z + Math.cos(y) * Math.cos(p));
    } else if (w.dist) {
      const s = t.s - lead; railAt(s, a); railAt(s - 3, b); railAt(s + 3, c); const h = Math.atan2(c.x - b.x, c.z - b.z); if (this.heading === null) this.heading = h; const d = Math.atan2(Math.sin(h - this.heading), Math.cos(h - this.heading)); this.heading += d * (1 - Math.exp(-dt * 1.2)); a.y += 0.85 + this.tilt;
      const Y = this.heading + this.yaw, put = (p) => { const q = Math.cos(p); eye.set(a.x + Math.sin(Y) * q * this.dist, a.y + Math.sin(p) * this.dist, a.z + Math.cos(Y) * q * this.dist); };
      const touching = (margin) => { hand.copy(eye); hand.y += this.rise; return vehicleAt(this.cars, hand, margin); };
      if (this.reaching) {
        this.reaching = false;
        put(this.pitch + this.lift);
        const met = touching();
        if (met?.spec.window && t.cars.includes(met)) { this.stepIn(t); return this.update(t, 0, scene, time); }
      }
      // rise just enough to see over hills, roofs, treetops and the train itself
      let need = 0; for (; need < 1.2; need += 0.05) { put(this.pitch + need); let clear = eye.y > floor(eye.x, eye.z) + 0.45 && !this.block(eye.x, eye.z, eye.y) && !touching(ROOMY); for (let k = 0.3; clear && k < 1; k += 0.17) { const x = mix(a.x, eye.x, k), y = mix(a.y, eye.y, k), z = mix(a.z, eye.z, k); if (y < hAt(x, z) + 0.05) clear = inTunnel(s); } if (clear) break; }
      this.lift = this.fresh ? need : this.lift + (need - this.lift) * (1 - Math.exp(-dt * (need > this.lift ? 4 : 0.9))); this.fresh = false; put(this.pitch + this.lift); if (this.lift < need && touching()) put(this.pitch + (this.lift = need)); eye.y = Math.max(eye.y, floor(eye.x, eye.z) + 0.45) + this.rise; cam.position.copy(eye); cam.lookAt(a);
    } else if (w.id === 'window') {
      const i = t.cars.findIndex((v) => v.spec.window || /coach|railcar|dining/.test(v.id)), v = t.cars[i < 0 ? t.cars.length - 1 : i], L = v.spec.length; v.group.updateMatrixWorld(); const m = v.group.matrixWorld, side = this.side || -1; eye.set(L * 0.1, 1.12, 0.66 * side).applyMatrix4(m); eye.y += 0.01; const y = v.group.rotation.y + (side > 0 ? 0 : Math.PI) + 0.55 * side + this.turnX, p = -0.02 + this.turnY; cam.position.copy(eye); cam.lookAt(eye.x + Math.sin(y) * Math.cos(p), eye.y + Math.sin(p), eye.z + Math.cos(y) * Math.cos(p));
    } else {
      const to = this.spot ? t.s - this.spot.s : 99; if (!this.spot || to > t.length + 7 || to < -40) this.wait(t); const q = this.spot; eye.set(q.x, q.y + this.rise, q.z); a.copy(t.head); a.y += 0.75; if (t.s > q.s) a.lerp(t.mid, ss(0, t.length, t.s - q.s)); a.sub(eye); const y = Math.atan2(a.x, a.z) + this.turnX, p = clamp(Math.asin(a.y / a.length()) + 0.05 + this.turnY, -1.2, 1.2); cam.position.copy(eye); cam.lookAt(eye.x + Math.sin(y) * Math.cos(p), eye.y + Math.sin(p), eye.z + Math.cos(y) * Math.cos(p));
    }
    if (this.lean) cam.rotateX(this.lean); this.lensOn(fov);
  }
  lensOn(fov) { const cam = this.cam; fov *= cam.aspect < 1 ? 1.22 : 1; cam.fov = (Math.atan(Math.tan((fov * Math.PI) / 360) / this.lens) * 360) / Math.PI; cam.up.copy(UP); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
}
