import * as THREE from 'three';
import { ss, noise, C } from '../../util.js';
import { Solid } from '../../solid.js';
import { row } from '../../lib/streets.js';
import { quay } from '../../lib/quay.js';
import { edge, rail, base, paths, spots, sown } from './land.js';
import { designs, sails, drawbridge, houseboat } from './homes.js';
// Windmere: canals, stepped brick houses, tulips in stripes and a row of great windmills.
const size = { steps: 1.3, bell: 1.22, farm: 2.7, weighhouse: 2.1, glasshouse: 2.1, windmill: 2.5, station: 2.1 }, names = { steps: 'Step-gabled house', bell: 'Bell-gabled house', farm: 'Thatched farm', weighhouse: 'Cheese weigh house', glasshouse: 'Glasshouse', windmill: 'Windmill', station: 'Canal-side station' };
const TINT = { red: 0, gold: 1, pink: 2, white: 3, plum: 4 }, DYE = { red: C('#d9443a'), gold: C('#f0c238'), pink: C('#ee92b4'), white: C('#f6efe0'), plum: C('#97559f') }, SOIL = C('#8f7a55'), PAVE = C('#b9826a'), LANE = C('#a0705c');
const street = (x, z) => ss(-57, -54, x) * ss(17, 14, x) * Math.max(ss(-1.6, -0.6, z) * ss(5.5, 4.5, z), ss(10.5, 11.5, z) * ss(17.6, 16.6, z)), BRIDGES = [[-6, 8, 0], [-40, 8, 0]];
const BRICK = { stone: ['#a8533c', '#9c4d3a'], cap: '#d9cdb4', iron: '#2f6b54', top: 0.92, crates: false }, HULLS = ['#2f5f8a', '#a83a34', '#2f6b54', '#d8a02f', '#7a5b8c'];
export const windmere = {
  id: 'windmere', edge, rail, base, paths: [...paths, { pts: [[-40, -2], [-40, 2.2], [-40, 13.8]] }], spots, under: (p) => p.x > 60, view: [0, 8], station: [16, 40],
  buildings: Object.fromEntries(Object.keys(size).map((k) => [k, { r: size[k], name: names[k], draw: designs[k], real: k === 'windmill' ? 'windmill' : undefined }])),
  settle(k) {
    const { build, fits, rr, R, nearest } = k; for (let i = 0; i < 7; i++) build('windmill', -88 + i * 19, -62, 0.12);
    build('weighhouse', 1.5, -4.2, 0); const T = ['steps', 'bell', 'steps', 'steps', 'bell'];
    for (const [a, b] of [[-55, -42.4], [-37.6, -24], [-19.5, -8.6], [-3.4, -1]]) row(k, [[a, -1.2], [b, -1.2]], T, { gap: 0.12, dry: 0.2 }); for (const [a, b] of [[-52, -42.4], [-37.6, -8.6], [-3.4, 15]]) row(k, [[a, 17.8], [b, 17.8]], T, { face: -1, gap: 0.12 });
    row(k, [[-13.2, -36], [-13.2, -6]], T, { face: 1, gap: 0.5 }); row(k, [[-27.8, -36], [-27.8, -8]], T, { face: -1, gap: 0.6 });
    for (const [x, z] of [[-92, 58], [-104, 12], [-78, -44], [8, 27], [54, -28], [-40, -68], [70, 92], [-70, 92], [0, 92], [36, -34]]) if (fits(x, z, R.farm)) build('farm', x, z, Math.atan2(-x, 5 - z)); for (const [x, z] of [[-1, 27.5], [20, 30], [-32, 36], [-46, 34], [-102, 55], [-4, -26], [-50, -18], [-38, -18]]) if (fits(x, z, R.glasshouse)) build('glasshouse', x, z, rr(-0.1, 0.1) + (nearest(x, z).x < x ? -1.57 : 1.57));
  },
  gardens: ['farm'], lived: ['farm'], beds: [[1, 'tulip'], [-1, 'tulip']], pets: ['farm', 'steps'], palette: { grass: ['#76ab48', '#8abb56', '#68a046', '#a2c768'], rock: ['#8fa866', '#84a05c', '#a5b878'], sand: '#a9b878', hay: '#b8c468', wood: '#6aa04c', path: 'vec3(.62,.42,.33)', far: ['vec3(.27,.46,.16)', 'vec3(.4,.56,.22)', 'vec3(.12,.28,.12)'] },
  snowline: -400, rockline: -90, sea: { deep: '#3a7f8c', shoal: '#7fb8a4' }, stone: ['#a8533c', '#b5654a', '#9c4d3a', '#ae5c44'], platform: { deck: '#a8705a', edge: '#fbf7ea', post: '#2f6b54' }, bushes: false,
  surface(x, z, y, c) { const s = street(x, z); if (s > 0) { c.lerp(noise(x * 2, z * 2) > 0.5 ? PAVE : LANE, s); return 1 - s; } const f = sown(x, z); if (!f) return 1; c.lerp(SOIL, 1 - f.full).lerp(DYE[f.kind], f.full * 0.88); return f.full * 0.42; },
  flowers: { meadow: ['daisy', 'buttercup', 'clover', 'cowslip', 'clock'], crop(x, z, r) { const f = sown(x, z); return f ? (f.full > 0.6 && r < 0.62 ? 'tulip' : null) : street(x, z) > 0 ? null : undefined; }, tint: (id, x, z) => (id === 'tulip' ? TINT[sown(x, z)?.kind] : undefined) },
  grows(x, z, { rnd, pick, noise: n, land }) { if (sown(x, z) || street(x, z) > 0 || Math.abs(z + 62) < 8 || (Math.abs(x) < 70 && Math.abs(z) < 90 && rnd() < 0.5)) return null; const e = land.lakeEdge(x, z); if (e < 4 && rnd() < 0.1) return 'willow'; return rnd() < ss(0.55, 0.78, n(x / 16 + 2, z / 16)) * 0.7 + 0.012 ? pick(['willow', 'birch', 'oak', 'beech', 'cherry']) : null; },
  plant({ plant, rr }) { for (let k = 0; k < 40; k++) plant('poplar', -112 + k * 5, 87, rr(5, 6.4)); for (let k = 0; k < 12; k++) plant('poplar', 41, 60 + k * 3.4, rr(4.6, 6)); for (let k = 0; k < 12; k++) plant('cherry', -52 + k * 5.4, 11.9, rr(2, 2.6)); for (let k = 0; k < 7; k++) plant('willow', 14 + k * 7, -13 + Math.abs(k - 3) * 2.2, rr(3, 4)); },
  herds(settle, { shade }) { settle('stork', 7, 1.7); settle('cow', 8, 2.3); settle('sheep', 6, 1.9); settle('rabbit', 5, 1.9); settle('bird', 7, 1.1); settle('deer', 2, 1.7, { extra: (x, z) => shade(x, z, 5) }); settle('hedgehog', 3, 0.6); },
  animals: { stork: { name: 'Storks', feeds: 'Look for frogs', span: 0.8, make: ({ ball, leg, eyes, cone, tube }) => () => ({ body: [ball('#fdfbf4', 0, 0.86, 0, 0.17, 0.17, 0.3, -0.25), ball('#2b2a30', 0, 0.84, -0.26, 0.15, 0.1, 0.2, -0.3), ...[-1, 1].flatMap((s) => [ball('#fdfbf4', s * 0.13, 0.88, -0.02, 0.06, 0.13, 0.24, -0.25), leg('#d8452f', s * 0.07, 0, 0.74, 0.018), ball('#d8452f', s * 0.07, 0.02, 0.05, 0.03, 0.014, 0.08)]), tube('#fdfbf4', [[0, 0.95, 0.2], [0, 1.1, 0.32], [0, 1.28, 0.3], [0, 1.38, 0.33]], 0.06)], pivot: [0, 1.4, 0.33], head: [ball('#fdfbf4', 0, 0, 0.02, 0.085, 0.08, 0.1), cone('#d8452f', 0, -0.015, 0.24, 0.03, 0.34, Math.PI / 2), ...eyes(0.062, 0.025, 0.07, 0.018)] }), live: (h, k) => k.graze(h, [['stork', 'stork', 0.95], ['stork', 'stork', 0.86]], 0.6, 0.9) } },
  waterfowl: [16, 60, -8, 28], boats: { mid: [38, 10], fleet: ({ oval }) => [{ name: 'Brown sail', kind: 'sail', way: oval(38, 5, 13, 5.4), v: 0.6, r: 1.4, look: ['#5a3a26', '#a8573f', '#c9785a'] }, { name: 'White sail', kind: 'sail', way: oval(38, 17, 10.5, 3.2, -1), v: 0.52, r: 1.4, look: ['#2f6b54', '#fbf7ea', '#d8452f'] }] },
  strings: { homes: { farm: 1.4 }, lanes: [[0, 1.2], [1, 1.2]] }, waters: [{ at: [0, 0], size: [298, 248], y: 0 }], mirror: [[-10, 8, 60, 20, 0]], voices: { pines: 0.4 }, landmark: () => [7, 5, -62, 'the windmills'],
  sights: { mills: 'The windmills', tulips: 'The tulip fields', drawbridge: 'The drawbridge', canal: 'The canal houses' },
  views: ({ V, HOMES }) => ({ mills: { far: 80, need: 2, pts: HOMES.filter((h) => h.type === 'windmill').map((h) => V(h.x, h.y + 6, h.z)) }, tulips: { far: 40, need: 2, pts: [[-50, 70], [-26, 68], [-6, 68], [-82, 34], [-82, 24], [-82, -24], [-80, -14], [0, 42], [14, 42], [62, 68], [8, -31], [24, -31]].map(([x, z]) => V(x, 1.5, z)) }, drawbridge: { far: 60, need: 1, pts: BRIDGES.map(([x, z]) => V(x, 4.1, z)) }, canal: { far: 60, need: 3, pts: HOMES.filter((h) => ['steps', 'bell'].includes(h.type) && Math.abs(h.z - 8) < 11).map((h) => V(h.x, h.y + 3, h.z)) } }),
  moments: ({ warm }) => [{ id: 'turning', name: 'Turning together', hint: 'the windmills with a train in front', ok: (q) => q.has('sight', 'mills') && q.has('train') }, { id: 'stripes', name: 'Painted fields', hint: 'the tulip fields in golden light', ok: (q) => q.has('sight', 'tulips') && warm(q) }, { id: 'stork', name: 'On long red legs', hint: 'a stork in the meadow', ok: (q) => q.has('animal', 'stork') }],
  landmarks: ['weighhouse'],
  pieces: {
    turning: { name: 'Windmill with its sails turning', landmark: true, looks: ['1', '2', '3', '4'], draw: designs.windmill, moving(g) {
      const s = sails();
      s.position.set(0, 6.32, 1.85);
      g.add(s);
      return (t) => { s.rotation.z = -t * 0.42; };
    } },
    drawbridge: { name: 'Drawbridge', landmark: true, draw: (S) => drawbridge(S, 0, 0, 0) },
    houseboat: { name: 'Houseboat', looks: ['Blue', 'Red', 'Green', 'Yellow', 'Plum'], draw: (S, h, k) => houseboat(S, 0, 0, 0, HULLS[k]) },
    canalside: { name: 'Canal side', draw: (S) => quay(S, [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((x) => [x, 0]), BRICK) },
  },
  extras(scene, { HOMES }) {
    const S = new Solid(), side = (z, a, b) => { const p = []; for (let x = a; x <= b; x += 1) p.push([x, z]); return p; };
    quay(S, side(4.8, -56, 16), BRICK); quay(S, side(11.2, -56, 16).reverse(), BRICK); for (const [x, z, ry] of BRIDGES) drawbridge(S, x, z, ry); [[-49, 6.4, '#2f5f8a'], [-32, 9.7, '#a83a34'], [-14, 6.3, '#2f6b54'], [3, 9.7, '#d8a02f'], [11, 6.3, '#a83a34'], [-26, 6.3, '#7a5b8c']].forEach(([x, z, c]) => houseboat(S, x, z, 0, c));
    const m = S.mesh(), one = sails(), spin = HOMES.filter((h) => h.type === 'windmill').map((h, i) => { const g = new THREE.Group(), s = one.clone(); g.position.set(h.x + Math.sin(h.ry) * 1.85, h.y + 6.32, h.z + Math.cos(h.ry) * 1.85); g.rotation.y = h.ry; g.add(s); scene.add(g); return [s, i]; }); scene.add(m);
    return { reflect: [m], update(t) { for (const [s, i] of spin) s.rotation.z = -t * (0.42 + (i % 3) * 0.05) - i; } };
  },
};
