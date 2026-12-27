import { rowboat, oar, pull } from './craft.js';
import { uBoats } from './boats.js';
import { MOORINGS } from './moorings.js';
// Draws the rowing boats that wait on the shore, and their oars.
const PAINT = ['#b5483c', '#4f7391', '#4f7d52', '#c9923a'];
export function buildRowing(scene) {
  const craft = MOORINGS.map((m, i) => { const g = rowboat(PAINT[i % 4], true), oars = [-1, 1].map((s) => oar(s)); g.add(...oars); scene.add(g); return { ...m, i, g, oars, out: false }; });
  return { craft, models: craft.map((c) => c.g),
    update(t, mine) { craft.forEach((c, i) => { const m = mine?.b === c ? mine : null; c.g.position.set(c.x, c.y + 0.06 + Math.sin(t * 1.3 + i * 2) * 0.018, c.z); c.g.rotation.set(Math.sin(t * 1.1 + i) * 0.03, c.ry, Math.sin(t * 0.9 + i) * 0.02, 'YXZ');
      // pulling: blades in the water going back, out of it coming forward. At rest they lie along the boat
      pull(c.oars, m?.stroke);
      if (m) uBoats.value[4].set(c.x, c.z, Math.sin(c.ry + Math.PI / 2) * Math.min(1, m.v), Math.cos(c.ry + Math.PI / 2) * Math.min(1, m.v)); }); if (!mine) uBoats.value[4].set(9e3, 9e3, 1, 0); } };
}
