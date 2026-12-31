import * as THREE from 'three';
import { ss, noise, C } from '../../util.js';
import { Solid } from '../../solid.js';
import { row, arc } from '../../lib/streets.js';
import { edge, rail, base, paths, spots } from './land.js';
import { designs, mole } from './homes.js';
import { quay } from '../../lib/quay.js';
import { beam } from '../../lib/beam.js';
// Port Marigold: a harbour city in sunny colours, built up its hill from the quay.
const LIGHT = [17, 82], MOLE = [[62, 71], [44, 78], [30, 81], [20, 81.8]], PAVE = C('#d9c8a6'), DUST = C('#cdb88e'), t = new THREE.Color();
const size = { tall: 1.2, arcade: 1.75, market: 2.4, church: 2.1, customs: 2.5, boathouse: 1.8, station: 2.1, lighthouse: 2 };
const names = { tall: 'Tall harbour house', arcade: 'Arcade house', market: 'Fish market', church: 'Tiled-dome church', customs: 'Customs house', boathouse: 'Boathouse', station: 'Marigold Central', lighthouse: 'Striped lighthouse' };
const real = { lighthouse: 'lighthouse' };
// the north shore of the bay, where the quay is built
const shore = []; for (let x = -25; x <= 32; x += 1) { let a = -12, b = 14; for (let k = 0; k < 20; k++) { const m = (a + b) / 2; edge(x, m) < 0 ? (b = m) : (a = m); } shore.push([x, a + 0.2]); }
const city = (x, z) => ss(-63, -67, x) * ss(-116, -108, x) * ss(46, 38, z) * ss(-40, -30, z);
export const marigold = {
  id: 'marigold', edge, rail, base, paths, spots, runs: [], lakes: [], under: (p) => p.x > 66, view: [2, 20], station: [16, 34],
  buildings: Object.fromEntries(Object.keys(size).map((k) => [k, { r: size[k], name: names[k], draw: designs[k], real: real[k] }])),
  settle(k) {
    const { build, rnd } = k; build('lighthouse', ...LIGHT, 0, { water: true, y: 0.1, flat: false }).y = 0.1; const Q = paths[0].pts;
    build('customs', 6, -21.6, 0); build('market', -13.5, -21, 0); build('church', -88, -6, 1.45); build('boathouse', 50.5, 17, -1.5);
    row(k, Q.map(([x, z]) => [x, z - 4.2]).slice(1, 6).concat([[40, -14], [47, -6]]), ['tall', 'tall', 'arcade', 'tall'], { face: 1, clear: 2.4, o: () => ({ low: true }) });
    // terrace over terrace, looking out to sea
    [[73, 0], [78.4, 1], [83.6, 0], [89, 1], [94.6, 0], [100.5, 1]].forEach(([r, s], i) => row(k, arc(4, 6, r, Math.PI * (1.2 - i * 0.006), Math.PI * (0.79 + i * 0.012), 40), s ? ['tall', 'arcade', 'tall', 'tall'] : ['tall', 'tall', 'arcade', 'tall', 'tall'], { face: 1, gap: 0.24, clear: 2.6, o: () => ({ low: i === 0 && rnd() < 0.5 }) }));
    row(k, [[-34, -58], [-12, -61], [12, -61], [32, -58]], ['arcade', 'tall', 'tall'], { face: -1, gap: 1.5 }); row(k, [[-26, -66], [0, -68], [24, -66]], ['tall', 'arcade'], { face: -1, gap: 2.4 });
  },
  gardens: [], lived: [], beds: [], pets: ['arcade'], palette: { grass: ['#8aa84c', '#a3b65a', '#7a9a48', '#c0c070'], rock: ['#d3b98f', '#c2a47c', '#dfcba4'], sand: '#efdcae', hay: '#dcc46c', wood: '#5f8a4c', path: 'vec3(.74,.62,.44)', far: ['vec3(.27,.4,.14)', 'vec3(.42,.5,.2)', 'vec3(.12,.26,.12)'] },
  snowline: -400, rockline: -8, sea: { deep: '#1f6f9c', shoal: '#58c6c0', surf: 0.6 }, stone: ['#e0c9a0', '#d9c198', '#e6d1aa', '#dcc59d'], platform: { deck: '#d9c8a6', edge: '#f7ecd2', post: '#3f7f78' },
  // streets and squares are paved; the quay runs along the water
  surface(x, z, y, c) { const quay = ss(-20, -8, -Math.abs(x - 4) + 34) * ss(2, -4, z) * ss(-23, -19, z), k = Math.max(city(x, z) * ss(0.42, 0.56, noise(x * 0.3, z * 0.3) + 0.06), quay * ss(-64, -50, x)); t.copy(PAVE).lerp(DUST, noise(x * 0.8, z * 0.8)); c.lerp(t, k); return 1 - ss(0.1, 0.55, k); },
  grows(x, z, { rnd, pick, noise: n, land }) { const y = land.hAt(x, z), c = city(x, z), rim = land.lakeEdge(x, z); if (y > 60) return null; if (rim < 7 && rnd() < 0.16) return 'palm'; if (c > 0.3) return rnd() < 0.34 ? pick(['palm', 'cypress', 'cypress', 'apple', 'hazel', 'hazel']) : null; const g = n(x / 16 + 4, z / 16); if (rnd() > ss(0.42, 0.72, g + (x > 60 ? 0.22 : 0)) * 0.9 + 0.02) return null; return x > 58 ? pick(['pine', 'pine', 'oak', 'cypress']) : pick(['cypress', 'oak', 'apple', 'pine', 'cherry']); },
  plant({ plant, rr }) { for (let k = 0; k < 13; k++) plant('palm', -30 + k * 5.6, -13.4 + Math.abs(k - 6) * 0.35, rr(2.6, 3.4)); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) plant('apple', -34 + i * 3, -32 + j * 2.8); },
  flowers: { meadow: ['marigold', 'poppy', 'daisy', 'marigold', 'cornflower', 'lavender', 'marigold', 'buttercup'], high: ['marigold', 'daisy', 'lavender'] },
  herds(settle, { add }) { settle('bird', 8, 1.1, { steep: 0.6 }); settle('rabbit', 4, 1.9); settle('goat', 3, 1.6, { steep: 0.7 }); settle('hedgehog', 3, 0.6); for (const [x, z] of [[-22, 71], [0, 72], [-40, 66], [36, 69]]) add({ kind: 'dolphin', x, z, R: 3.4, y: 0 }); },
  animals: { dolphin: { name: 'Dolphins', span: 1.5, wet: true, make: ({ ball, eyes }) => (skin = '#5f8199', pale = '#e9f1f0') => ({ body: [ball(skin, 0, 0.3, -0.05, 0.25, 0.27, 0.82), ball(pale, 0, 0.19, 0.1, 0.2, 0.2, 0.6), ball(skin, 0, 0.58, -0.12, 0.035, 0.2, 0.15, -0.6), ball(skin, 0, 0.34, -0.92, 0.09, 0.09, 0.3, -0.1), ...[-1, 1].flatMap((s) => [ball(skin, s * 0.2, 0.36, -1.18, 0.22, 0.025, 0.1, 0, s * 0.5, 0), ball(skin, s * 0.28, 0.16, 0.2, 0.17, 0.025, 0.1, 0, s * 0.5, s * -0.5)])], pivot: [0, 0.32, 0.6], head: [ball(skin, 0, 0.04, 0.08, 0.2, 0.2, 0.26), ball(pale, 0, -0.05, 0.14, 0.15, 0.12, 0.2), ball(skin, 0, -0.03, 0.38, 0.07, 0.05, 0.17), ...eyes(0.17, 0.05, 0.2, 0.028)] }),
    live: (h, k) => k.herd(h, [0, 1, 2].map((i) => { const o = k.animal('dolphin', i === 2 ? 0.85 : 1.25); o.traverse((c) => c.layers.enable(1)); return { kind: 'dolphin', o, f(t, dt, g) { const s = h.seed > 0.5 ? 1 : -1, w = t * 0.2 + h.seed * 9, a = s * w - s * i * Math.max(0.36, 2.2 / h.R), go = t * 0.24 + i * 0.09 + h.seed, u = g.act === 'swim' ? 1 : (g.act ? go % 0.42 : go % 1) / 0.42, up = u < 1 ? Math.sin(u * Math.PI) : 0; o.position.set(h.x + Math.cos(a) * h.R, -0.75 + up * 1.75, h.z + Math.sin(a) * h.R); o.rotation.set(u < 1 ? -(0.5 - u) * 1.9 : 0, Math.atan2(-Math.sin(a) * s, Math.cos(a) * s), 0, 'YXZ'); } }; })) } },
  boats: { mid: [2, 14], jetty: [34, 10], kinds: { fisher: { name: 'Fishing boat', make({ hull, Solid: Sd, M, BOX, CYL, CONE, BALL, THREE: X }, col, roof) { const g = new X.Group(), s = new Sd(1e6); hull(s, 3.3, 0.62, 0.5, col, '#d9b483', '#fbf5e8'); s.put(BOX, '#fbf5e8', M(0.45, 0.62, 0, 0, 0.8, 0.8, 0.7)); s.put(BOX, roof, M(0.45, 1.05, 0, 0, 1, 0.07, 0.9)); for (const q of [-1, 1]) s.put(BOX, '#88a', M(0.45, 0.76, q * 0.36, 0, 0.5, 0.3, 0.02), true); s.put(BOX, '#88a', M(0.86, 0.76, 0, 0, 0.02, 0.3, 0.5), true); s.put(CYL, '#8a5b35', M(-0.35, 1.1, 0, 0, 0.03, 2.3, 0.03)); s.put(CYL, '#8a5b35', M(-0.85, 1.25, 0, 0, 0.02, 1.5, 0.02, 0, 0.9)); s.put(BOX, '#a9713f', M(-0.76, 0.13, 0, 0, 0.72, 0.34, 0.5)); for (let k = 0; k < 7; k++) s.put(BALL, k % 2 ? '#e8663f' : '#f4d35e', M(-1.05 + (k % 4) * 0.17, 0.42, (k % 3 - 1) * 0.18, 0, 0.09)); for (let k = 0; k < 9; k++) s.put(BOX, '#7f9aa8', M(-1.0 + k * 0.07, 0.3 + (k % 3) * 0.03, 0, k * 0.4, 0.3, 0.034, 0.5)); s.put(CONE, '#d8452f', M(-0.35, 2.35, 0, 0, 0.05, 0.2, 0.05)); s.put(BALL, '#88a', M(-0.35, 2.15, 0, 0, 0.07), true); g.add(s.mesh()); return g; } } },
    fleet: ({ oval }) => [{ name: 'Coastal steamer', kind: 'steamer', way: oval(-12, 108, 52, 9), v: 1.1, r: 3.9 }, { name: 'Blue fishing boat', kind: 'fisher', way: oval(-10, 16, 14, 9), v: 0.55, r: 1.8, look: ['#2f6f9a', '#e8663f'], steady: true }, { name: 'Yellow fishing boat', kind: 'fisher', way: oval(16, 24, 7, 7, -1), v: 0.45, r: 1.8, look: ['#e9b23c', '#3f7f78'], steady: true }, { name: 'White sail', kind: 'sail', way: oval(-22, 92, 14, 5, -1), v: 0.7, r: 1.4, look: ['#fbf5e8', '#fdf3dc', '#e8663f'] }] },
  strings: { homes: {}, lanes: [[0, 1.3], [1, 1.1]] }, waters: [{ at: [0, 330], size: [1500, 720], y: 0 }], mirror: [[0, 40, 60, 60, 0]], voices: { marsh: 0.5, pines: 1.2 },
  walks: [[[64.5, 69.5], MOLE[0]], ...MOLE.slice(1).map((b, i) => [MOLE[i], b])].map(([a, b]) => ({ a: [a[0], 0.68, a[1]], b: [b[0], 0.68, b[1]], wide: 1.7, drawn: true })),
  landmark: () => [LIGHT[0], 6, LIGHT[1], 'the lighthouse'],
  sights: { lighthouse: 'The lighthouse', harbour: 'The harbour', seabridge: 'The sea bridge', hall: 'The arched hall' }, craft: { fisher: 'Fishing boat' },
  views: ({ V, arches, HOMES }) => { const s = HOMES.find((h) => h.type === 'station'); return { lighthouse: { far: 110, need: 1, pts: [V(LIGHT[0], 6.4, LIGHT[1])] }, harbour: { far: 80, need: 2, pts: [[-16, 10], [0, 14], [16, 10], [0, 26]].map(([x, z]) => V(x, 0.1, z)) }, seabridge: { far: 90, need: 3, pts: arches }, hall: { far: 45, need: 1, pts: [V(s.x + Math.sin(s.ry) * 3, s.y + 3.4, s.z + Math.cos(s.ry) * 3)] } }; },
  moments: ({ dark, warm }) => [{ id: 'beacon', name: 'The long light', hint: 'the lighthouse shining after dark', ok: (q) => q.has('sight', 'lighthouse') && dark(q) }, { id: 'leap', name: 'Racing the train', hint: 'a dolphin and a train together', ok: (q) => q.has('animal', 'dolphin') && q.has('train') }, { id: 'goldenport', name: 'Harbour gold', hint: 'the harbour in golden light', ok: (q) => q.has('sight', 'harbour') && warm(q) }],
  landmarks: ['church', 'market', 'station'],
  pieces: {
    light: { name: 'Lighthouse with its lamp turning', landmark: true, hour: 22, draw: designs.lighthouse, moving: (g) => beam(g, 0, 6.35, 0) },
    mole: { name: 'Harbour wall', draw: (S) => mole(S, [[-4, 0], [4, 0]]) },
    quay: { name: 'Quay', draw: (S) => quay(S, [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((x) => [x, 0])) },
  },
  extras(scene) { const S = new Solid(); mole(S, MOLE); quay(S, shore); const m = S.mesh(), b = beam(scene, LIGHT[0], 6.45, LIGHT[1]); scene.add(m); return { reflect: [m], update: b }; },
};
