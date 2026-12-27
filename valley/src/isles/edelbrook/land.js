import { clamp, ss, mix, noise, fbm } from '../../util.js';
import { ridge, stillWaters } from '../../lib/landforms.js';
// Edelbrook: an Alpine valley round a lake. +x is east, +z is south.
const TARN = { x: -112, z: 6, rx: 12, rz: 9, y: 19 };
const runs = [
  { name: 'river', w: 2.7, pts: [[-66, -150, 9.4], [-52, -112, 6.6], [-36, -88, 4.6], [-34, -66, 3.2], [-17, -49, 2.0], [-20, -30, 1.1], [-9, -14, 0.35], [-5, 0, -0.04], [-4, 6, -0.05]] },
  { name: 'fall', w: 1.05, pts: [[116, -118, 30], [99, -94, 26.6], [84, -78, 24.6], [79, -71.4, 23.9], [77, -68.6, 11.6], [66, -56, 9.2], [60, -40, 5.6], [47, -26, 3.4], [38, -12, 1.1], [35, -2, -0.04], [34, 4, -0.05]] },
  { name: 'mill', w: 0.9, pts: [[-104, 7, 18.98], [-99, 9, 18.6], [-92, 14, 15], [-82, 14, 10.6], [-70, 20, 5.6], [-60, 19, 2.6], [-50, 21, 0.6], [-43, 22, -0.04], [-38, 22, -0.05]] },
];
const lakeEdge = (x, z) => (Math.hypot((x - 5) / 50, (z - 22) / 28) - 1 + (fbm(x / 25 + 4, z / 25 + 1) - 0.47) * 0.95) * 34; // below 0 is lake
const tarnEdge = (x, z) => (Math.hypot((x - TARN.x) / TARN.rx, (z - TARN.z) / TARN.rz) - 1 + (fbm(x / 6, z / 6) - 0.47) * 0.3) * 10;

// two quiet lakes beside the line: no boats, no homes, no lamps. At night only the moon finds them
const lakes = [{ x: 22, z: -55, rx: 15, rz: 9.5, y: 8.1 }, { x: -76, z: -25, rx: 10.5, rz: 11.5, y: 7.1 }];
const quietAt = stillWaters(lakes);
const rail = [[-64, 7.4, 8], [-62, 6.8, 30], [-52, 5.6, 52], [-20, 4.7, 66], [20, 4.7, 69], [56, 5.3, 62], [76, 6.1, 44], [82, 7, 18], [72, 8, -10], [46, 8.9, -30], [14, 9.3, -40], [-18, 9.3, -42], [-46, 8.7, -32], [-60, 7.9, -12]];

function base(x, z) {
  const e = lakeEdge(x, z);
  if (e < 0) return -3.4 * ss(0, -15, e) - 0.35 * ss(0, -1.5, e);
  // the river's valley runs north from the lake, so hills stand back from it
  const t = clamp((-8 - z) / 117), ax = mix(-12, -58, t) + Math.sin(z / 16) * 7, open = z < 4 ? mix(1, ss(9, 46, Math.abs(x - ax)), ss(4, -18, z)) : 1, floor = t * 6.5 * (1 - open);
  let h = 1.5 * ss(0, 8, e) + floor + (0.55 + 0.45 * open) * (fbm(x / 24 + 3, z / 24, 3) - 0.42) * 7.5 * ss(4, 26, e) + open * ss(7, 82, e) * (15 + 16 * fbm(x / 48 + 9, z / 48));
  h = Math.max(h, 0.3 * ss(0, 3, e));
  { const b = Math.hypot((x - 100) / 38, (z - 19 + (x - 90) * 0.15) / (17 + noise(x / 8, z / 8) * 4)); h += 19 * ss(1, 0.35, b); } // the hill the tunnel goes through
  { const u = (x - 78) * 0.6 + (z + 70) * -0.8, v = Math.abs((x - 78) * 0.8 + (z + 70) * 0.6), k = ss(46, 24, Math.hypot(u, v)); h = mix(h, 11 + u * 0.16 + (fbm(x / 9, z / 9) - 0.47) * 3 + 12.5 * ss(-0.9, 0.9, u + (noise(x / 3, z / 3) - 0.5) * 1.6), k); } // the cliff
  { const k = ss(26, 12, tarnEdge(x, z) + 2); h = mix(h, TARN.y + 0.9 + ss(2, 20, tarnEdge(x, z)) * 4, k * 0.95); }
  { const q = lakes[0], e = Math.hypot((x - q.x) / q.rx, (z - q.z) / q.rz) * 10 - 10, w = ss(95, 55, e) * ss(q.z + 6, q.z - 8, z) * ss(52, 36, x); if (w > 0) h = mix(h, Math.min(h, q.y + 1.6 + Math.max(0, e) * 0.13 + (fbm(x / 11, z / 11) - 0.45) * 2.4), w); } // open sky to the north, for the moon
  { const q = quietAt(x, z); if (q.e < 17) h = mix(h, q.y + 0.7 + ss(1.5, 16, q.e) * 3.4, ss(17, 7, q.e) * 0.96); }
  // the great ring of mountains, a little lower where the sun rises and sets
  const r = Math.hypot(x / 150, z / 125), m = ss(0.86, 2.5, r), gap = 1 - 0.42 * Math.exp(-((z + 10) ** 2) / 5200) * ss(120, 200, Math.abs(x));
  return m > 0 ? h * (1 - m * 0.5) + m * gap * (42 + 122 * ridge(x, z)) : h;
}

const ringPath = []; for (let k = 0; k < 90; k++) { const a = (k / 90) * Math.PI * 2; let lo = 10, hi = 90; for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2; lakeEdge(5 + Math.cos(a) * m, 22 + Math.sin(a) * m * 0.72) < 4.2 ? (lo = m) : (hi = m); } ringPath.push([5 + Math.cos(a) * lo, 22 + Math.sin(a) * lo * 0.72]); }
const paths = [
  { loop: true, pts: ringPath },
  { pts: [[-46, 34], [-55, 38], [-63, 45], [-72, 44], [-80, 38], [-86, 30], [-90, 22], [-97, 16], [-101, 14]] }, // up through the village to the tarn
  { pts: [[-72, 44], [-80, 52], [-88, 58], [-92, 68]] },
  { pts: [[-80, 38], [-90, 40], [-98, 36]] },
  { pts: [[42, -8], [50, -18], [52, -30], [54, -42], [60, -52], [68, -60], [72, -65]] }, // to the waterfall
  { pts: [[-1, -6], [-8, -26], [-6, -46], [-20, -62], [-26, -84], [-40, -100]] }, // up the river
  { pts: [[53, 34], [60, 46], [66, 56], [70, 68], [66, 78], [56, 84]] }, // to the tea gardens
  { pts: [[5, 54], [2, 64], [0, 76], [-8, 88]] },
];
const spots = [
  { id: 'meadow', name: 'Lakeside meadow', at: [-31, 57], look: [10, -30], pitch: 0.02 },
  { id: 'viaduct', name: 'The viaduct', at: [14, -12], look: [-22, -46], pitch: 0.12 },
  { id: 'falls', name: 'The waterfall', at: [64, -52.5], look: [78.5, -70], pitch: 0.2 },
  { id: 'river', name: 'River meadows', at: [-22, -74], look: [-46, -112], pitch: 0.06 },
  { id: 'village', name: 'Hillside village', at: [-49, 41], look: [-86, 34], pitch: 0.17 },
  { id: 'tarn', name: 'The high tarn', at: [-97, 13.5], look: [-130, 0], pitch: 0.1 },
  { id: 'moonwater', name: 'Moonwater', at: [22, -44], look: [22, -62], pitch: 0.05 },
  { id: 'stillmere', name: 'Stillmere', at: [-63, -23], look: [-84, -26], pitch: 0.05 },
  { id: 'tea', name: 'Tea gardens', at: [58, 47], look: [73, 74], pitch: 0.14 },
  { id: 'south', name: 'South shore', at: [17, 55], look: [-4, -40], pitch: 0.05 },
];

export const land = { tarn: TARN, tarnEdge, runs, edge: lakeEdge, lakes, rail, base, under: (p) => p.x > 70, paths, spots, falls: spots.find((p) => p.id === 'falls').look };
