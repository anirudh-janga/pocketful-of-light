import { ss, noise, C } from '../../util.js';
import { frosted } from '../../lib/snow.js';
import { glacier, edge, lakes, runs, rail, base, paths, spots } from './land.js';
import { designs } from './homes.js';
import { animals } from './animals.js';
// Snowbell: a village deep in snow, by a frozen lake, under the northern lights.
const size = { cabin: 1.75, lodge: 2.4, stave: 2.5, bakery: 1.9, sledbarn: 2.1, station: 2.1, icecave: 3 }, names = { cabin: 'Log cabin', lodge: 'Snowbell inn', stave: 'Stave church', bakery: 'Bakehouse', sledbarn: 'Sled barn', station: 'Snow shed station', icecave: 'Ice cave' };
const CAVE = [14, -61], BLUE = C('#dbe8f7'), ICE = [C('#6fb9e4'), C('#a9d9f0')];
export const snowbell = {
  id: 'snowbell', edge, lakes, runs, rail, base, paths, spots, under: (p) => p.x > 60, view: [-2, 12], station: [10, 40],
  buildings: Object.fromEntries(Object.keys(size).map((k) => [k, { r: size[k], name: names[k], draw: designs[k], real: k === 'stave' ? 'stavechurch' : undefined }])),
  settle({ build, along, fits, nearest, rnd, rr, R }) {
    build('icecave', ...CAVE, 0); build('stave', -80.5, 17, 1.57); build('lodge', -78, 32.4, 2.5);
    along(0, 0.02, 0.98, 12, 6.2, ['cabin', 'cabin', 'bakery', 'cabin', 'sledbarn']); along(1, 0.08, 0.95, 13, 6, ['cabin', 'sledbarn', 'cabin', 'bakery']); along(2, 0.02, 0.98, 10, 8, ['cabin', 'cabin', 'sledbarn']); along(3, 0.05, 0.9, 5, 9, ['cabin', 'lodge']);
    for (let k = 0, n = 0; k < 4000 && n < 14; k++) { const x = rr(-112, 60), z = rr(-70, 80), t = rnd() < 0.8 ? 'cabin' : 'sledbarn', p = nearest(x, z); if (p.d > 5 && p.d < 26 && fits(x, z, R[t] + 1.5)) { build(t, x, z, Math.atan2(-x, 12 - z) + rr(-0.2, 0.2)); n++; } }
  },
  gardens: [], lived: ['cabin', 'lodge'], beds: [], pets: ['bakery'], insects: false, bushes: false, flowers: false,
  palette: { grass: ['#eef4fb', '#fbfcff', '#e3edf8', '#ffffff'], rock: ['#8d93a6', '#777f95', '#a5abba'], sand: '#e8f0f8', hay: '#f6f8fc', wood: '#e6eef8', snow: '#fcfdff', path: 'vec3(.74,.77,.84)', far: ['vec3(.72,.8,.9)', 'vec3(.88,.92,.97)', 'vec3(.5,.62,.74)'] },
  snowline: 90, rockline: -10, aurora: 1, stone: ['#aaa7ae', '#a19ea6', '#b3b0b6', '#a6a3ab'], platform: { deck: '#b08a62', edge: '#fbfcff', post: '#5a3a26' },
  thaw: (x, z) => glacier(x, z) * Math.max(ss(0.42, 0.66, noise(x / 4 + 9, z / 7)) * 0.8, ss(0.09, 0.02, Math.abs(noise(x / 9, z / 3.4 + x / 22) - 0.5))),
  surface(x, z, y, c) { const g = glacier(x, z); if (g > 0) c.lerp(ICE[noise(x / 3, z / 5) > 0.5 ? 1 : 0], g * 0.9); c.lerp(BLUE, ss(0.5, 0.75, noise(x / 6, z / 6)) * 0.6); return 0; }, leaf: frosted(0.9),
  weather: { n: 1500, colours: ['#ffffff', '#f4f8ff'], size: 0.028, fall: 0.55, sway: 0.5, box: 30 },
  grows(x, z, { rnd, pick, noise: n, land }) { const y = land.hAt(x, z), g = n(x / 17 + 8, z / 17 + 3); if (y > 48 || (Math.abs(x - 15) < 22 && z < -56)) return null; if (rnd() > ss(0.5, 0.74, g + ss(8, 26, y) * 0.16) * 0.9 + 0.015) return null; return pick(['spruce', 'spruce', 'spruce', 'spruce', 'pine', 'spruce']); },
  plant({ plant, rr }) { for (let k = 0; k < 16; k++) plant('spruce', -40 + rr(-3, 3) + k * 5, 51.5 + rr(-1, 1), rr(3.4, 4.6)); },
  herds(settle, { hAt }) { settle('reindeer', 7, 2.1, { steep: 0.45 }); settle('snowbear', 3, 2.3, { steep: 0.5, extra: (x, z) => hAt(x, z) > 5 }); settle('rabbit', 6, 1.8); settle('fox', 5, 1); settle('bird', 5, 1.1); }, animals,
  strings: { homes: { cabin: 1.35, lodge: 1.6, bakery: 1.5, sledbarn: 1.5 }, lanes: [[0, 1.2], [1, 1.1], [2, 1.0]] }, waters: [], mirror: [], voices: { marsh: 0, dawn: 0.5, birds: 0.35, pines: 1.3 }, eagles: [[60, 48, -30, 15]],
  landmark: () => [CAVE[0], 14.5, CAVE[1], 'the ice cave'],
  landmarks: ['icecave', 'stave'],
  sights: { cave: 'The ice cave', ice: 'The frozen lake', aurora: 'Northern lights', church: 'The stave church' },
  views: ({ V, HOMES }) => { const c = HOMES.find((h) => h.type === 'icecave'), s = HOMES.find((h) => h.type === 'stave'); return { cave: { far: 70, need: 1, pts: [V(c.x, c.y + 1.6, c.z + 2.4)] }, ice: { far: 70, need: 2, pts: [[-14, 12], [0, 6], [0, 20], [14, 12]].map(([x, z]) => V(x, 1.75, z)) }, church: { far: 70, need: 1, pts: [V(s.x, s.y + 4.6, s.z)] }, aurora: { far: 700, need: 1, lit: true, pts: [125, 170, 220].flatMap((y) => Array.from({ length: 16 }, (_, k) => V(Math.cos(k * 0.393) * 300, y, Math.sin(k * 0.393) * 300))) } }; },
  moments: ({ dark }) => [{ id: 'curtain', name: 'Curtains in the sky', hint: 'a train under the northern lights', ok: (q) => q.has('sight', 'aurora') && q.has('train') && dark(q) }, { id: 'cubs', name: 'Two small bears', hint: 'the snow bear and her cubs', ok: (q) => q.has('animal', 'snowbear') }, { id: 'glow', name: 'Warm windows', hint: 'a log cabin after dark', ok: (q) => q.has('home', 'snowbell-cabin') && dark(q) }],
};
