import { Solid, M, BOX, CYL } from './solid.js';
import { rowboat, uBoats } from './boats.js';
import { MOORINGS } from './moorings.js';
// Draws the rowing boats that wait on the shore, and their oars.
const PAINT = ['#b5483c', '#4f7391', '#4f7d52', '#c9923a'];
function oar(side) { const S = new Solid(1e6); S.put(CYL, '#c99a62', M(0, 0, side * 0.42, 0, 0.018, 1.55, 0.018, Math.PI / 2)); S.put(BOX, '#e2bd84', M(0, -0.005, side * 1.06, 0, 0.12, 0.02, 0.36)); S.put(BOX, '#b5483c', M(0, -0.005, side * 1.25, 0, 0.124, 0.024, 0.05)); S.put(CYL, '#6b3f24', M(0, 0, side * -0.28, 0, 0.024, 0.16, 0.024, Math.PI / 2)); const g = S.mesh(); g.rotation.order = 'YXZ'; g.position.set(-0.05, 0.31, side * 0.33); return g; }
export function buildRowing(scene) {
  const craft = MOORINGS.map((m, i) => { const g = rowboat(PAINT[i % 4], true), oars = [-1, 1].map((s) => oar(s)); g.add(...oars); scene.add(g); return { ...m, i, g, oars, out: false }; });
  return { craft, models: craft.map((c) => c.g),
    update(t, mine) { craft.forEach((c, i) => { const m = mine?.b === c ? mine : null; c.g.position.set(c.x, c.y + 0.06 + Math.sin(t * 1.3 + i * 2) * 0.018, c.z); c.g.rotation.set(Math.sin(t * 1.1 + i) * 0.03, c.ry, Math.sin(t * 0.9 + i) * 0.02, 'YXZ');
      // pulling: blades in the water going back, out of it coming forward. At rest they lie along the boat
      c.oars.forEach((o, k) => { const s = k ? 1 : -1, w = m ? m.stroke : 0; if (m) o.rotation.set(s * (0.2 - Math.sin(w) * 0.16), s * (-0.1 + Math.cos(w) * 0.5), 0); else o.rotation.set(0.02 * s, s * 1.42, 0); });
      if (m) uBoats.value[4].set(c.x, c.z, Math.sin(c.ry + Math.PI / 2) * Math.min(1, m.v), Math.cos(c.ry + Math.PI / 2) * Math.min(1, m.v)); }); if (!mine) uBoats.value[4].set(9e3, 9e3, 1, 0); } };
}
