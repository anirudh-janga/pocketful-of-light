import * as THREE from 'three';
import { hAt, PLACES, QUIET } from './land.js';
import { all as TREES } from './woods.js';
import { HOMES, NAMES } from './village.js';
import { FLOWERS } from './flowers.js';
import { BUSHES } from './tea.js';
import { railAt, gapAt, MOUTHS, LOOP } from './track.js';
import { RAILS } from './land.js';
import { MID } from './boats.js';
import { STRINGS } from './lights.js';
import { light } from './light.js';
import { KIND } from './fauna.js';
// What is in the picture: everything big enough to make out, inside the frame
// and not hidden behind a hill, a tree or a house.
export const TREE_NAMES = { spruce: 'Spruce', larch: 'Larch', pine: 'Pine', birch: 'Silver birch', oak: 'Oak', beech: 'Beech', willow: 'Weeping willow', poplar: 'Poplar', maple: 'Maple', rowan: 'Rowan', cherry: 'Cherry blossom', apple: 'Apple tree' };
export const LIGHT = [[4.8, 'Night', 'night'], [5.9, 'Dawn', 'dawn'], [7.2, 'Sunrise', 'sunrise'], [11, 'Morning', 'morning'], [14, 'Midday', 'midday'], [17, 'Afternoon', 'afternoon'], [18.1, 'Golden hour', 'golden'], [19.4, 'Sunset', 'sunset'], [20.6, 'Dusk', 'dusk'], [25, 'Night', 'night']];
export const lightAt = (h) => LIGHT.find((l) => h < l[0]);
const P = (x, z, up = 0) => new THREE.Vector3(x, Math.max(0, hAt(x, z)) + up, z);
const arches = []; for (let s = 0; s < LOOP; s += 4) if (gapAt(s) > 2.2) { const p = railAt(s, {}); arches.push(new THREE.Vector3(p.x, p.y - 0.6, p.z)); }
export const SIGHTS = [
  { id: 'viaduct', name: 'The viaduct', far: 90, pts: arches, need: 3 }, { id: 'falls', name: 'The waterfall', far: 90, pts: [P(78.5, -70, 1), P(78.5, -68, 1)], need: 1 },
  { id: 'lake', name: 'The lake', far: 90, pts: [[0, 0], [-14, -4], [12, 4], [0, 12], [0, -12], [24, -2], [-24, -4]].map(([a, b]) => new THREE.Vector3(MID.x + a, 0.05, MID.z + b)), need: 1 },
  { id: 'tea', name: 'The tea gardens', far: 60, pts: BUSHES.filter((_, k) => k % 90 === 0).map((b) => P(b.x ?? b[0], b.z ?? b[1], 0.4)), need: 2 },
  { id: 'tunnel', name: 'The tunnel', far: 45, pts: MOUTHS.map((k) => new THREE.Vector3(RAILS[k].x, RAILS[k].y + 1, RAILS[k].z)), need: 1 },
  { id: 'quiet', name: 'The quiet lakes', far: 60, pts: QUIET.flatMap((l) => [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].map(([a, b]) => new THREE.Vector3(l.x + a * l.rx, l.y + 0.05, l.z + b * l.rz))), need: 2 },
  { id: 'strings', name: 'String lights', far: 32, pts: STRINGS, need: 2, lit: true },
];
const v = new THREE.Vector3(), ray = new THREE.Vector3(), q = new THREE.Vector3();
export function placeName(cam) { cam.getWorldDirection(v).multiplyScalar(9).add(cam.position); let best = PLACES[0], d = 1e9; for (const p of PLACES) for (const [x, z] of [p.at, p.look.map((c, i) => p.at[i] + (c - p.at[i]) * 0.5)]) { const m = Math.hypot(x - v.x, z - v.z); if (m < d) { d = m; best = p; } } return best; }
export function sees(cam, world) {
  const C = cam.position, tan = Math.tan((cam.fov * Math.PI) / 360), blockers = TREES.filter((t) => Math.hypot(t.x - C.x, t.z - C.z) < 70 && t.kind !== 'tea');
  const inside = (p, m = 0.94) => { q.copy(p).project(cam); return q.z < 1 && q.z > -1 && Math.abs(q.x) < m && Math.abs(q.y) < m; }, dist = (p) => C.distanceTo(p), big = (p, size) => size / (2 * tan * dist(p));
  const clear = (p, self) => { ray.copy(p).sub(C); const L = ray.length(), n = Math.min(60, Math.ceil(L / 0.9)); for (let k = 1; k < n; k++) { const f = k / n; if (C.y + ray.y * f < hAt(C.x + ray.x * f, C.z + ray.z * f) - 0.02 && f < 0.985) return false; } for (const t of blockers) { if (t === self) continue; const tx = t.x - C.x, ty = t.y + t.h * 0.6 - C.y, tz = t.z - C.z, f = (tx * ray.x + ty * ray.y + tz * ray.z) / (L * L); if (f < 0.04 || f > 0.96) continue; if (Math.hypot(tx - ray.x * f, (ty - ray.y * f) * (t.r / (t.h * 0.4)), tz - ray.z * f) < t.r * 0.6) return false; } for (const h of HOMES) { if (h === self) continue; const tx = h.x - C.x, ty = h.y + 1.1 - C.y, tz = h.z - C.z, f = (tx * ray.x + ty * ray.y + tz * ray.z) / (L * L); if (f > 0.04 && f < 0.96 && Math.hypot(tx - ray.x * f, ty - ray.y * f, tz - ray.z * f) < h.r * 0.62) return false; } return true; };
  const out = [], add = (type, id, name, n, size, at, air) => { const o = out.find((e) => e.type === type && e.id === id); if (o) { o.n += n; o.air ||= air; if (size > o.size) { o.size = size; o.at = at; } } else out.push({ type, id, name, n, size, at, air }); };
  for (const t of world.trains.list) { let n = 0, size = 0, at; for (const c of t.cars) { if (!c.group.visible) continue; const ry = c.group.rotation.y, L = c.spec.length * 0.36; if (![0, 1, -1].some((e) => { v.copy(c.group.position); v.x += Math.cos(ry) * L * e; v.z -= Math.sin(ry) * L * e; v.y += 0.7; return inside(v) && clear(v); })) continue; n++; const s = big(v, 1.5); if (s > size) { size = s; at = v.clone(); } } if (n && size > 0.02) add('train', t.id, t.name, n, size, at); }
  for (const a of world.fauna.list) { if (!a.o.visible) continue; v.copy(a.o.position); const s = { cow: 0.8, deer: 0.8, swan: 0.8, eagle: 2.4, sheep: 0.5, goat: 0.5, fawn: 0.5, firefly: 1.2, butterfly: 0.35 }[a.kind] || 0.36; v.y += s * 0.45; if (big(v, s) < (a.kind === 'eagle' ? 0.02 : 0.028) || !inside(v) || !clear(v)) continue; add('animal', a.kind, KIND[a.kind], 1, big(v, s), v.clone(), a.kind === 'bird' && v.y > hAt(v.x, v.z) + 0.9); }
  for (const h of HOMES) { v.set(h.x, h.y + 1.2, h.z); if (inside(v) && big(v, 2.6) > 0.075 && clear(v, h)) add('home', h.type, NAMES[h.type], 1, big(v, 2.6), v.clone()); }
  for (const t of blockers) { v.set(t.x, t.y + t.h * 0.6, t.z); if (TREE_NAMES[t.kind] && inside(v) && big(v, t.h) > 0.14 && clear(v, t)) add('tree', t.kind, TREE_NAMES[t.kind], 1, big(v, t.h), v.clone()); }
  for (const sq of world.flowers.cache.values()) sq.by.forEach((a, f) => { if (!a || Math.hypot(a[0] - C.x, a[2] - C.z) > 26) return; let n = 0, near = 0; for (let k = 0; k < a.length; k += 8) { v.set(a[k], a[k + 1] + 0.3, a[k + 2]); const s = big(v, 0.13); if (s > 0.017 && inside(v)) { n++; near = Math.max(near, s); } } if (n) add('flower', FLOWERS[f].id, FLOWERS[f].name, n, near); });
  for (let k = out.length - 1; k >= 0; k--) if (out[k].type === 'flower' && out[k].n < 4 && out[k].size < 0.03) out.splice(k, 1);
  world.boats.models.forEach((m, i) => { v.copy(m.position); v.y += 1; if (inside(v) && big(v, i ? 3.4 : 3) > 0.05 && clear(v)) add('boat', i ? 'sail' : 'steamer', i ? 'Sailing boat' : 'Lake steamer', 1, big(v, 3), v.clone()); });
  for (const s of SIGHTS) { if (s.lit && light.uLamp.value < 1) continue; let n = 0, near = 1e9; for (const p of s.pts) if (dist(p) < s.far && inside(p) && clear(p)) { n++; near = Math.min(near, dist(p)); } if (n >= s.need) add('sight', s.id, s.name, 1, 1 / near); }
  return out.sort((a, b) => b.size - a.size);
}
// a short title in plain words, and the rest as a list
const low = (s) => (/^(Lakeside|Meadow|Mountain|Tea Garden)/.test(s) ? 'The ' + s : s), SAME = /^(Sheep|Deer|Ducks|Fireflies|Hen and chicks|Cherry blossom|Alpenrose|Edelweiss|Lavender|String lights)$/;
const many = (n) => (SAME.test(n) ? n : /fox$/i.test(n) ? n + 'es' : /[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : n + 's'), few = (e) => (e.n > 1 && e.type !== 'train' && e.type !== 'sight' ? many(e.name) : e.name);
export const where = (p) => (p.title === p.place ? p.light : `${p.place}, ${p.light.toLowerCase()}`);
export function describe(seen, cam, hour) {
  const main = [...seen.filter((e) => e.type === 'animal' && e.size > 0.09), ...seen.filter((e) => e.type === 'train'), ...seen.filter((e) => e.type === 'animal'), ...seen.filter((e) => e.type === 'boat'), ...seen.filter((e) => e.type === 'sight'), ...seen.filter((e) => e.type === 'home')][0], place = placeName(cam), light = lightAt(hour)[1];
  return { title: main ? low(few(main)) : place.name, place: place.name, light, with: seen.filter((e) => e !== main && e.type !== 'flower' && e.type !== 'tree').slice(0, 5).map(few).concat(seen.filter((e) => e.type === 'flower').slice(0, 2).map(few)) };
}
