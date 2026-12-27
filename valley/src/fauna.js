import * as THREE from 'three';
import { ISLES, isle } from './isles/here.js';
import { makeLives, butterflies, eagle } from './lives.js';
import { HAUNTS } from './haunts.js';
import { hAt } from './land.js';
import { SWARMS } from './lights.js';
import { light } from './light.js';
import { dice } from './util.js';
// Everyone who lives in the valley. They graze, hop, swim and doze, and they
// notice when a train comes by.
export const COMMON = { cow: 'Cow', sheep: 'Sheep', lamb: 'Lamb', goat: 'Goat', deer: 'Deer', fawn: 'Fawn', rabbit: 'Rabbit', fox: 'Fox', hedgehog: 'Hedgehog', squirrel: 'Squirrel', marmot: 'Marmot', hen: 'Hen and chicks', cat: 'Cat', duck: 'Ducks', swan: 'Swan', bird: 'Songbird', eagle: 'Eagle', butterfly: 'Butterfly', firefly: 'Fireflies' };
// animals found in one place only, and how big they look in a picture
export const RARE = {}, SPAN = {}; for (const I of Object.values(ISLES)) for (const [k, a] of Object.entries(I.animals || {})) { RARE[k] = a.name; SPAN[k] = a.span; }
export const KIND = { ...COMMON, ...RARE };
const FAR = 78, NOTICE = 13, ease = (dt, k) => 1 - Math.exp(-dt * k);
export function buildFauna(scene, trains) {
  const { rnd, rr } = dice(808), list = [], groups = [];
  const near = (x, z) => { let m = 1e9, at = null; for (const t of trains.list) for (const p of [t.head, t.mid]) { const d = Math.hypot(p.x - x, p.z - z); if (d < m) { m = d; at = p; } } return [m, at]; };
  const herd = (h, kids) => { const g = { h, kids, k: 0, at: null, on: true }; kids.forEach((a) => { scene.add(a.o); list.push({ kind: a.kind, o: a.o, g, wet: ['swan', 'duck'].includes(h.kind) || !!isle.animals?.[h.kind]?.wet }); }); groups.push(g); return g; };
  const LIVES = makeLives({ herd, ground: hAt, own: isle.animals, rnd, rr });
  for (const h of HAUNTS) LIVES[h.kind](h);
  // eagles over the high ground
  for (const [x, y, z, r] of isle.eagles || []) { const a = eagle({ x, y, z, R: r }), g = { h: { kind: 'eagle', x, z, R: r }, far: 260, k: 0, kids: [a] }; scene.add(a.o); groups.push(g); list.push({ kind: 'eagle', o: a.o, g, sky: true }); }
  // butterflies by day, fireflies after dark, in the same meadows
  HAUNTS.filter((h) => isle.insects !== false && ['rabbit', 'sheep', 'bird', 'hedgehog', 'cow', 'hen'].includes(h.kind)).forEach((h, n) => { herd({ ...h, kind: 'butterfly' }, butterflies(h, n, hAt)).far = 34; });
  const flies = SWARMS.map((h) => ({ kind: 'firefly', o: { position: new THREE.Vector3(h.x, hAt(h.x, h.z) + 0.5, h.z), visible: false }, g: { h } })); list.push(...flies); // lights.js draws them
  return { list, groups, HAUNTS,
    update(t, dt, eye) {
      for (const g of groups) { const h = g.h, on = Math.hypot(h.x - eye.x, h.z - eye.z) < (g.far || FAR); if (on !== g.on) { g.on = on; g.kids.forEach((a) => { a.o.visible = on; }); } const [d, at] = near(h.x, h.z); g.k += ((d < NOTICE ? 1 : 0) - g.k) * ease(dt, 3); if (at) g.at = at; if (on) for (const a of g.kids) a.f(t, dt, g); }
      const dark = light.uStar.value > 0.25; for (const f of flies) f.o.visible = dark && Math.hypot(f.g.h.x - eye.x, f.g.h.z - eye.z) < 60;
    } };
}
