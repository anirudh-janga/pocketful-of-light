import * as THREE from 'three';
import { TRAINS, CARS, GAP } from './roster.js';
import { railAt, inTunnel, LOOP } from './track.js';
import { STATION } from './village.js';
import { Steam } from './lib/steam.js';
import { clamp } from './util.js';
export { TRAINS };
const SAFE = 16, STAND = 14; // STAND: seconds at the platform
export function buildTrains(scene) {
  const steam = new Steam(), { puffs } = steam; scene.add(steam.mesh); const a = new THREE.Vector3(), b = new THREE.Vector3();
  const list = TRAINS.map((T, k) => { const cars = T.cars.map((id) => { const c = CARS[id], v = { ...c.build(), id, spec: c }; scene.add(v.group); return v; }), length = cars.reduce((l, v) => l + v.spec.length + GAP, 0); return { ...T, cars, length, s: 60 + (k * LOOP) / TRAINS.length, v: T.speed, wait: 0, due: 0, run: 0, head: new THREE.Vector3(), mid: new THREE.Vector3() }; });
  const place = (t) => { let s = t.s; for (const [i, v] of t.cars.entries()) { const L = v.spec.length, m = s - L / 2, w = v.spec.bogie / 2; railAt(m + w, a); railAt(m - w, b); v.group.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.01, (a.z + b.z) / 2); v.group.rotation.set(0, -Math.atan2(a.z - b.z, a.x - b.x), Math.atan2(a.y - b.y, Math.hypot(a.x - b.x, a.z - b.z)), 'YXZ'); v.group.visible = !inTunnel(m) && !v.hidden; for (const q of v.wheels || []) q.mesh.rotation.z = -t.run / (q.r || 0.2); if (!i) t.head.copy(v.group.position); s -= L + GAP; } railAt(t.s - t.length / 2, t.mid); };
  const api = { list, puffs,
    update(dt) {
      for (const t of list) { // keep clear of the train in front, and call at the station
        let ahead = LOOP; for (const o of list) if (o !== t) ahead = Math.min(ahead, (((o.s - o.length - t.s) % LOOP) + LOOP) % LOOP); let want = Math.min(t.speed, Math.max(0, (ahead - SAFE) * 0.6));
        { const to = (((STATION - t.s) % LOOP) + LOOP) % LOOP; if (t.wait > 0) { if (!t.hold) t.wait -= dt; want = 0; } else if (to < 12) { want = Math.min(want, 0.12 + to * 0.42); if (to < 0.1) { t.wait = STAND; t.s += 0.12; } } }
        t.v += clamp(want - t.v, -dt * 1.6, dt * 0.5); t.s += t.v * dt; t.run += t.v * dt; place(t); for (const v of t.cars) v.animate?.(t.run, t, dt);
        const e = t.cars[0], st = e.steam && e.smoke; t.due -= dt; if (st && e.group.visible && t.due <= 0) { t.due = t.v > 0.4 ? 0.13 : 0.6; e.group.updateMatrixWorld(); const p = st[0].clone().applyMatrix4(e.group.matrixWorld); steam.puff(p, t.v > 0.4); }
      }
      steam.update(dt);
    },
    // standing at the platform, with its doors open
    here: (t) => t.wait > 0.4,
    // how long until it next stands there, in seconds
    calls: (t) => (api.here(t) ? 0 : (((STATION - t.s) % LOOP) + LOOP) % LOOP / t.speed),
    // bring one train to a spot, with the others spread out behind it
    arrive(i, s) { list.forEach((t, k) => { t.s = s - (((i - k + list.length) % list.length) * LOOP) / list.length; t.v = t.speed; t.wait = 0; }); puffs.length = 0; this.update(0.001); },
    // jump everything forward together, keeping the steam looking natural
    skip(sec) { for (let k = 0; k < sec * 20; k++) this.update(0.05); } };
  api.update(0.001); return api;
}
