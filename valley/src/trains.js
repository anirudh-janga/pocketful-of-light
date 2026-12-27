import * as THREE from 'three';
import { CARS as EXPRESS } from './trains/express.js';
import { CARS as LOCAL } from './trains/local.js';
import { CARS as GOODS } from './trains/goods.js';
import { CARS as RAILCAR } from './trains/railcar.js';
import { CARS as SLEEPER } from './trains/sleeper.js';
import { railAt, inTunnel, LOOP } from './track.js';
import { STATION } from './village.js';
import { Cards } from './cards.js';
import { dice, clamp } from './util.js';
const { rnd, rr } = dice(17), CARS = { ...EXPRESS, ...LOCAL, ...GOODS, ...RAILCAR, ...SLEEPER };
export const TRAINS = [
  { id: 'express', name: 'Lakeside Express', kind: 'passenger', livery: 'crimson', cars: ['express', 'expressTender', 'expressCoach', 'expressCoach', 'expressDining', 'expressCoach', 'expressTail'], speed: 3.7 },
  { id: 'local', name: 'Meadow Local', kind: 'passenger', livery: 'brunswick', cars: ['local', 'localLuggage', 'localCarriage', 'localMilk'], speed: 3.3 },
  { id: 'goods', name: 'Mountain Goods', kind: 'goods', livery: 'black', cars: ['goods', 'goodsTender', 'goodsLogs', 'goodsBarrels', 'goodsBoat', 'goodsHay', 'goodsStone', 'goodsVan'], speed: 3.1 },
  { id: 'railcar', name: 'Tea Garden Railcar', kind: 'passenger', livery: 'teal', cars: ['arrow', 'arrowTrailer'], speed: 3.5 },
  { id: 'sleeper', name: 'Moonlight Sleeper', kind: 'passenger', livery: 'moonlight', cars: ['sleeper', 'sleeperTender', 'sleeperCar', 'sleeperSaloon', 'sleeperLast'], speed: 3.4 },
];
const GAP = 0.2, SAFE = 16, STAND = 14; // STAND: seconds at the platform
export function buildTrains(scene) {
  const smoke = new Cards(2, true, 420); scene.add(smoke.build()); const puffs = [], a = new THREE.Vector3(), b = new THREE.Vector3();
  const list = TRAINS.map((T, k) => { const cars = T.cars.map((id) => { const c = CARS[id], v = { ...c.build(), id, spec: c }; scene.add(v.group); return v; }), length = cars.reduce((l, v) => l + v.spec.length + GAP, 0); return { ...T, cars, length, s: 60 + (k * LOOP) / TRAINS.length, v: T.speed, wait: 0, due: 0, run: 0, head: new THREE.Vector3(), mid: new THREE.Vector3() }; });
  const place = (t) => { let s = t.s; for (const [i, v] of t.cars.entries()) { const L = v.spec.length, m = s - L / 2, w = v.spec.bogie / 2; railAt(m + w, a); railAt(m - w, b); v.group.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.01, (a.z + b.z) / 2); v.group.rotation.set(0, -Math.atan2(a.z - b.z, a.x - b.x), Math.atan2(a.y - b.y, Math.hypot(a.x - b.x, a.z - b.z)), 'YXZ'); v.group.visible = !inTunnel(m) && !v.hidden; for (const q of v.wheels || []) q.mesh.rotation.z = -t.run / (q.r || 0.2); if (!i) t.head.copy(v.group.position); s -= L + GAP; } railAt(t.s - t.length / 2, t.mid); };
  const api = { list, puffs,
    update(dt) {
      for (const t of list) { // keep clear of the train in front, and call at the station
        let ahead = LOOP; for (const o of list) if (o !== t) ahead = Math.min(ahead, (((o.s - o.length - t.s) % LOOP) + LOOP) % LOOP); let want = Math.min(t.speed, Math.max(0, (ahead - SAFE) * 0.6));
        { const to = (((STATION - t.s) % LOOP) + LOOP) % LOOP; if (t.wait > 0) { if (!t.hold) t.wait -= dt; want = 0; } else if (to < 12) { want = Math.min(want, 0.12 + to * 0.42); if (to < 0.1) { t.wait = STAND; t.s += 0.12; } } }
        t.v += clamp(want - t.v, -dt * 1.6, dt * 0.5); t.s += t.v * dt; t.run += t.v * dt; place(t); for (const v of t.cars) v.animate?.(t.run, t, dt);
        const e = t.cars[0], st = e.steam && e.smoke; t.due -= dt; if (st && e.group.visible && t.due <= 0) { t.due = t.v > 0.4 ? 0.13 : 0.6; e.group.updateMatrixWorld(); const p = st[0].clone().applyMatrix4(e.group.matrixWorld); puffs.push({ p, v: [0.4 + rr(-0.1, 0.1), t.v > 0.4 ? 1.5 : 0.7, 0.17 + rr(-0.12, 0.12)], a: 0, r: rnd() * 6.3, n: [rr(-0.5, 0.5), rr(0.1, 1), rr(-0.5, 0.5)] }); }
      }
      for (const q of puffs) { q.a += dt; q.v[1] *= 1 - dt * 0.8; q.p.x += q.v[0] * dt; q.p.y += q.v[1] * dt; q.p.z += q.v[2] * dt; } while (puffs.length && (puffs[0].a > 9 || puffs.length > 400)) puffs.shift();
      let n = 0; for (const q of puffs) smoke.buf.array.set([q.p.x, q.p.y, q.p.z, 0.28 + q.a * 0.27, ...q.n, q.r + q.a * 0.1, 1, 0.98, 0.96, Math.pow(Math.max(0, 1 - q.a / 9), 1.2) * 0.85], n++ * 12); smoke.mesh.geometry.instanceCount = n; smoke.buf.needsUpdate = true;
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
