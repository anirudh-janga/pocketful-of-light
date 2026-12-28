import { Cards } from '../cards.js';
import { dice } from '../util.js';
// Steam from an engine's chimney: puffs that rise, spread and fade.
const MOST = 420, LIFE = 9; // puffs at once, and seconds each one lasts
export class Steam {
  constructor() {
    Object.assign(this, dice(17));
    this.puffs = [];
    this.cards = new Cards(2, true, MOST);
    this.mesh = this.cards.build();
  }
  // one puff from p. `pulling` engines throw it higher; `drift` is wind along x besides the breeze
  puff(p, pulling, drift = 0) {
    const { rr, rnd } = this;
    const v = [0.4 + rr(-0.1, 0.1) + drift, pulling ? 1.5 : 0.7, 0.17 + rr(-0.12, 0.12)];
    this.puffs.push({ p, v, a: 0, r: rnd() * 6.3, n: [rr(-0.5, 0.5), rr(0.1, 1), rr(-0.5, 0.5)] });
  }
  update(dt) {
    const { puffs, cards } = this;
    for (const q of puffs) {
      q.a += dt;
      q.v[1] *= 1 - dt * 0.8;
      q.p.x += q.v[0] * dt;
      q.p.y += q.v[1] * dt;
      q.p.z += q.v[2] * dt;
    }
    while (puffs.length && (puffs[0].a > LIFE || puffs.length > 400)) puffs.shift();
    puffs.forEach((q, i) => {
      const fade = Math.pow(Math.max(0, 1 - q.a / LIFE), 1.2) * 0.85;
      cards.buf.array.set([q.p.x, q.p.y, q.p.z, 0.28 + q.a * 0.27, ...q.n, q.r + q.a * 0.1, 1, 0.98, 0.96, fade], i * 12);
    });
    this.mesh.geometry.instanceCount = puffs.length;
    cards.buf.needsUpdate = true;
  }
}
