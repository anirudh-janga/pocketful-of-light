import * as THREE from 'three';
import { ss, noise, C } from '../../util.js';
import { Solid } from '../../solid.js';
import { edge, lakes, runs, rail, base, paths, spots } from './land.js';
import { designs, wheel, lodge, dam } from './homes.js';
// Coppermill: green copper roofs in a wood of red and gold, and a wheel that never stops.
const size = { mill_house: 1.7, works: 2.4, sawmill: 2.3, cottage: 1.4, coppersmith: 1.75, wheelhouse: 2.2, station: 2.1 }, names = { mill_house: 'Copper-roofed house', works: 'Copper works', sawmill: 'Sawmill', cottage: 'Woodcutter cottage', coppersmith: 'Coppersmith', wheelhouse: 'Wheel house', station: 'Copper dome station' };
const LEAF = C('#b8793a'), AMBER = C('#cf9a42'), CUT = C('#d2a06a'), RUST = C('#b5744a'), WHEELAT = [-5.4, -20], TREES = ['maple', 'birch', 'beech', 'oak', 'maple', 'rowan', 'larch'];
const FALL = Object.fromEntries(Object.entries({ maple: ['#d8452a', '#e0702f', '#c2352a'], birch: ['#e8b838', '#f0c850', '#dca52c'], beech: ['#d08a35', '#c2752c', '#dc9c45'], oak: ['#b8652a', '#c97a30', '#a8562a'], larch: ['#e0b040', '#d8a035', '#ecc055'], rowan: ['#d85a3a', '#e07a3a', '#c8452f'], willow: ['#c9b545', '#d8c250', '#b8a53c'], hazel: ['#d8b040', '#c99a35', '#e2c050'] }).map(([k, v]) => [k, v.map(C)]));
export const coppermill = {
  id: 'coppermill', edge, lakes, runs, rail, base, paths, spots, under: (p) => p.x > 55, view: [0, 10], station: [16, 46],
  buildings: Object.fromEntries(Object.keys(size).map((k) => [k, { r: size[k], name: names[k], draw: designs[k] }])),
  settle({ build, along, fits, nearest, rr, R }) {
    build('wheelhouse', ...WHEELAT, 0, { y: 7.1 }); const at = (t, x, z, ry) => fits(x, z, R[t]) && build(t, x, z, ry); at('sawmill', -46, 31, 0.9); at('works', -27, 27, 2.7); at('sawmill', 14, -29, 0.4); at('works', 29, -9, 0.8);
    along(0, 0.02, 0.98, 14, 3.4, ['mill_house', 'coppersmith', 'mill_house', 'cottage', 'works']); along(1, 0.05, 0.98, 13, 3.4, ['mill_house', 'cottage', 'coppersmith', 'mill_house']); along(2, 0.06, 0.98, 10, 3.8, ['cottage', 'mill_house', 'works']); along(3, 0.1, 0.98, 7, 3.6, ['cottage', 'mill_house']);
    for (let k = 0, n = 0; k < 4000 && n < 15; k++) { const x = rr(-95, 90), z = rr(-85, 95); if (!fits(x, z, 2.4, 0.5)) continue; const q = nearest(x, z); build('cottage', x, z, Math.atan2(q.x - x, q.z - z)); n++; }
  },
  gardens: ['cottage'], lived: ['cottage', 'mill_house'], beds: [[1, 'marigold'], [-1, 'marigold']], pets: ['cottage', 'coppersmith'],
  palette: { grass: ['#a3a04a', '#b3a850', '#8f9a48', '#c4a552'], rock: ['#b89070', '#a87f62', '#c9a585'], sand: '#c7ab84', hay: '#c9a24a', wood: '#a8763c', path: 'vec3(.55,.38,.24)', far: ['vec3(.48,.36,.13)', 'vec3(.62,.38,.14)', 'vec3(.3,.26,.1)'] },
  snowline: -34, rockline: -16, stone: ['#a8705a', '#b87e64', '#9c6550', '#b0775e'], platform: { deck: '#a8835a', edge: '#f3e9d2', post: '#2f6b54' },
  surface(x, z, y, c) { const q = Math.hypot(x + 94, (z + 40) * 1.2), pit = ss(34, 26, q) * ss(12, 15, q); if (pit > 0) c.lerp(Math.sin(y * 2.6) > 0 ? CUT : RUST, pit * 0.92); const g = ss(0.42, 0.64, noise(x / 11 + 3, z / 11)) * (1 - pit); c.lerp(noise(x * 1.4, z * 1.4) > 0.5 ? LEAF : AMBER, g * 0.75); return (1 - g * 0.45) * (1 - pit); },
  grows(x, z, { rnd, pick, noise: n, land }) { const y = land.hAt(x, z); if (y > 62 || Math.hypot(x + 94, (z + 40) * 1.2) < 26) return null; if (land.lakeEdge(x, z) < 3 && rnd() < 0.12) return 'willow'; const g = n(x / 17 + 5, z / 17); return rnd() < ss(0.36, 0.66, g) * 0.85 + 0.06 ? (rnd() < 0.14 ? 'spruce' : pick(TREES)) : null; },
  leaf(kind, col, r) { const k = FALL[kind]; if (k) { const l = 0.72 + 0.5 * Math.min(1, col.r + col.g * 0.4); col.copy(k[Math.floor(((r + 1) * 1.7 + col.g * 9) % 3)]).multiplyScalar(l); } },
  weather: { n: 700, colours: ['#e0702f', '#e8b838', '#c2352a', '#d08a35'], size: 0.05, fall: 0.3, sway: 0.6, box: 30, flat: true },
  flowers: { meadow: ['cornflower', 'daisy', 'buttercup', 'clover', 'clock'], high: ['alpenrose', 'daisy'] },
  herds(settle, { shade, water, home }) { settle('beaver', 6, 1.7, { steep: 0.4, extra: (x, z) => water(x, z) < 6 }); settle('deer', 5, 1.7, { extra: (x, z) => shade(x, z, 5) }); settle('fox', 4, 1, { extra: (x, z) => shade(x, z, 4) }); settle('rabbit', 6, 1.8); settle('hedgehog', 5, 0.6, { extra: (x, z) => home(x, z) < 8 }); settle('bird', 6, 1.1); settle('sheep', 3, 1.9); },
  animals: { beaver: { name: 'Beavers', feeds: 'Nibble', span: 0.55, make: ({ ball, eyes, leg }) => () => ({ body: [ball('#8a5a38', 0, 0.27, -0.03, 0.22, 0.22, 0.27, -0.25), ball('#8a5a38', 0, 0.12, -0.21, 0.15, 0.1, 0.13), ...[-1, 1].map((s) => ball('#6d4630', s * 0.09, 0.2, 0.27, 0.035, 0.03, 0.08)), ball('#a87850', 0, 0.23, 0.11, 0.16, 0.17, 0.15), ball('#4a3a34', 0, 0.05, -0.44, 0.13, 0.025, 0.24, 0.12), ...[0, 1, 2, 3].map((k) => ball('#5f4c44', 0, 0.058 + k * 0.0095, -0.32 - k * 0.08, 0.1, 0.012, 0.012)), ...[-1, 1].flatMap((s) => [ball('#6d4630', s * 0.13, 0.04, 0.13, 0.055, 0.03, 0.1), leg('#6d4630', s * 0.1, 0.2, 0.2, 0.035)]), ...[ball('#b59470', 0.02, 0.2, 0.33, 0.22, 0.03, 0.03, 0, 0.2, 0.1), ball('#e0702f', 0.24, 0.24, 0.29, 0.06, 0.05, 0.05), ball('#d8a02f', 0.29, 0.2, 0.31, 0.05, 0.04, 0.05)]], pivot: [0, 0.45, 0.14], head: [ball('#8a5a38', 0, 0.04, 0.05, 0.145, 0.13, 0.15), ball('#c99a72', 0, -0.01, 0.17, 0.09, 0.07, 0.06), ball('#2b2422', 0, 0.045, 0.215, 0.036, 0.026, 0.02), ball('#fdf6e2', 0, -0.075, 0.2, 0.03, 0.036, 0.012), ...eyes(0.085, 0.075, 0.14, 0.023), ...[-1, 1].map((s) => ball('#6d4630', s * 0.115, 0.14, 0, 0.042, 0.042, 0.03))] }), live: (h, k) => k.graze(h, [['beaver', 'beaver', 1], ['beaver', 'beaver', 0.88], ['beaver', 'beaver', 0.55]], 0.52, 0.5) } },
  waterfowl: [14, 38, 16, 32], strings: { homes: { cottage: 1.3 }, paper: ['coppersmith'], lanes: [[0, 1.0], [1, 1.0]] }, waters: [], mirror: [[26, 24, 18, 13, 3.4], [-94, -40, 15, 12, 7.6]], voices: { pines: 1.3 }, eagles: [[-40, 40, -70, 14], [60, 44, -60, 12]],
  landmark: () => [WHEELAT[0] + 1.9, 9.3, WHEELAT[1], 'the great wheel'],
  sights: { wheel: 'The great wheel', pond: "The beavers' pond", quarry: 'The quarry lake', roofs: 'The copper roofs' },
  views: ({ V, HOMES, hAt }) => ({ wheel: { far: 60, need: 1, pts: [V(WHEELAT[0] + 1.9, 11, WHEELAT[1])] }, pond: { far: 50, need: 1, pts: [[26, 24], [20, 20], [33, 27]].map(([x, z]) => V(x, 4, z)) }, quarry: { far: 85, need: 1, pts: [[-114, -40], [-112, -50], [-105, -56], [-94, -58], [-111, -32], [-84, -56]].map(([x, z]) => V(x, hAt(x, z) + 0.6, z)).concat([V(-94, 8.4, -40)]) }, roofs: { far: 60, need: 4, pts: HOMES.filter((h) => ['mill_house', 'coppersmith', 'works'].includes(h.type)).map((h) => V(h.x, h.y + 2.6, h.z)) } }),
  moments: ({ warm }) => [{ id: 'turnwheel', name: 'Round and round', hint: 'the great wheel in golden light', ok: (q) => q.has('sight', 'wheel') && warm(q) }, { id: 'builders', name: 'Small builders', hint: 'the beavers at work', ok: (q) => q.has('animal', 'beaver') }, { id: 'leaves', name: 'All the reds', hint: 'copper roofs and a train among the leaves', ok: (q) => q.has('sight', 'roofs') && q.has('train') }],
  landmarks: ['station'],
  pieces: {
    greatwheel: { name: 'Great wheel', landmark: true, draw: designs.wheelhouse, moving(g) {
      const w = wheel();
      w.position.set(1.95, 2.2, 0);
      g.add(w);
      return (t) => { w.rotation.x = t * 0.32; };
    } },
    lodge: { name: "Beavers' lodge", draw: (S) => lodge(S, 0, 0, 0, 1.3) },
    dam: { name: "Beavers' dam", draw: (S) => dam(S, [-4.5, 0], [4.5, 0], 0) },
  },
  extras(scene) {
    const w = wheel(), g = new THREE.Group(); g.position.set(WHEELAT[0] + 1.95, 9.3, WHEELAT[1]); g.add(w); scene.add(g); const S = new Solid(); lodge(S, 31, 3.35, 21, 1.3); lodge(S, 21, 3.35, 27, 0.9); const t = [27, 34.5]; dam(S, [t[0] - 4, t[1]], [t[0] + 5, t[1] - 0.6], 3.4); const m = S.mesh(); scene.add(m);
    return { reflect: [m], update(t) { w.rotation.x = t * 0.32; } };
  },
};
