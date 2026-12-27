import * as THREE from 'three';
import { FLEET, JETTY, BOATS } from './boats.js';
import { Rowing, ashore } from './moorings.js';
import { piers } from './track.js';
// Time on the water. Take a rowing boat out yourself, or go for a trip on one of
// the boats that sail their own rounds. camera.js looks out from `vessel`.
const NEAR = 3, SEATS = { steamer: [-1.5, 1.93, 0.45], sail: [-0.8, 0.98, -0.36], row: [-0.45, 0.72, 0] }; // where your eyes are aboard each kind
export class Voyage {
  constructor({ rider, world }) { this.rider = rider; this.world = world; this.row = new Rowing(); this.kind = null; this.from = null; this.p = new THREE.Vector3(); }
  get aboard() { return !!this.kind; }
  // what you could climb into from here
  offers(w) {
    const out = [], c = this.world.rowing.craft.find((q) => Math.hypot(q.x - w.x, q.z - w.z) < NEAR && Math.abs(q.y - w.y) < 1.4); if (c) out.push(['Take the rowing boat out', () => this.take(c)]);
    if (this.quay(w)) { const kinds = new Set(); FLEET.forEach((f, i) => { if (kinds.has(f.kind)) return; kinds.add(f.kind); out.push([`Take a trip: ${f.name || BOATS[f.kind]}`, () => this.join(i)]); }); } return out;
  }
  // trips leave from the jetty, or from a mooring by the sea if there is none
  quay(w) { if (!FLEET.length) return false; const q = JETTY ? { x: JETTY.x + JETTY.dx * 3, z: JETTY.z + JETTY.dz * 3, r: 5 } : (() => { const c = this.world.rowing.craft.filter((m) => m.y === 0)[0]; return c && { x: c.land[0], z: c.land[1], r: NEAR }; })(); return !!q && Math.hypot(q.x - w.x, q.z - w.z) < q.r; }
  take(c) { this.kind = 'row'; this.from = [this.rider.walker.x, this.rider.walker.z]; this.row.put(c); this.begin(c.g, SEATS.row, 'row'); this.rider.turnX = c.ry + Math.PI / 2; }
  join(i) { const f = FLEET[i], own = this.world.isle?.boats?.kinds?.[f.kind]; this.kind = f.kind; this.from = [this.rider.walker.x, this.rider.walker.z]; this.begin(this.world.boats.models[i], own?.seat || SEATS[f.kind] || [-0.3, 1, 0.3], f.kind); this.rider.turnX = 0.35; }
  begin(model, seat, kind) { this.model = model; this.rider.vessel = { model, seat, own: kind === 'row', big: kind === 'steamer' }; this.rider.go('boat'); }
  // a place to step ashore, or null out on open water. A trip always ends where it began
  shore() { if (!this.aboard) return null; if (this.kind !== 'row') return this.from; const b = this.row.b; return ashore(b.x, b.z, b.y); }
  land() { const s = this.shore(); if (!s) return false; const b = this.row.b, out = this.kind === 'row'; this.end(); this.rider.go('walk'); this.rider.walker.put(...s, out ? Math.atan2(b.x - s[0], b.z - s[1]) : undefined); return true; }
  end() { this.kind = null; this.rider.vessel = null; }
  update(dt, [sx, sy]) { if (this.kind === 'row') this.row.update(dt, sx, sy, this.rider.way.id === 'boat' ? this.rider.turnX : this.row.b.ry + Math.PI / 2, FLEET.map((f, i) => ({ x: this.world.boats.models[i].position.x, z: this.world.boats.models[i].position.z, r: f.r })), piers); this.world.rowing.update(this.world.t, this.kind === 'row' ? this.row : null); }
}
