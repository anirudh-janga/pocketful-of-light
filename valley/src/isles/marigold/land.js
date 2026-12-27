import { ss, mix, noise, fbm } from '../../util.js';
import { ridge, mound } from '../../lib/landforms.js';
// Port Marigold: a harbour bay between a city hill and a wooded cape, with the
// open sea to the south. The railway crosses the harbour mouth on a long bridge.
const coast = (x) => 50 + 24 * Math.exp(-(((x - 84) / 26) ** 2)) - 6 * Math.exp(-(((x + 104) / 30) ** 2)) + (noise(x / 14 + 3, 7) - 0.5) * 9;
export function edge(x, z) { // below 0 is sea
  const sea = coast(x) - z, bay = (Math.hypot((x - 2) / 40, (z - 14) / 21) - 1) * 26, mouth = Math.max(Math.abs(x - 2) - 27, 14 - z);
  return Math.min(sea, bay, mouth) + (fbm(x / 7 + 2, z / 7) - 0.47) * 3.2;
}
export const rail = [[-60, 5, -8], [-61, 4.7, 14], [-55, 4.3, 36], [-38, 3.9, 53], [-14, 3.7, 62], [14, 3.7, 62], [40, 4, 56], [63, 4.5, 44], [79, 5, 24], [82, 5.4, 0], [73, 5.8, -24], [50, 6.2, -40], [20, 6.3, -48], [-12, 6.2, -48], [-40, 5.7, -39], [-54, 5.3, -25]];
const step = (h, tall, k) => { const s = Math.floor(h / tall), f = h / tall - s; return mix(h, (s + ss(0.62, 1, f)) * tall, k); };
export function base(x, z) {
  const e = edge(x, z); if (e < 0) return -3.6 * ss(0, -13, e) - 0.4 * ss(0, -1.2, e) - 0.5 * ss(0, -0.3, e);
  let h = 1.25 * ss(-0.2, 0.7, e) + (fbm(x / 22 + 3, z / 22, 3) - 0.42) * 2.2 * ss(6, 20, e);
  // the city climbs its hill in terraces, round to the north
  const west = ss(-62, -112, x) * ss(58, 34, z), north = ss(-46, -104, z), hill = Math.max(west * 25 * ss(1, 24, e), north * 21) + ss(0.1, 1, Math.min(1, west + north)) * 1.5; h += step(hill, 2.6, 0.72 * ss(-120, -96, x) * ss(-98, -60, z)); h += 3.4 * ss(2, -36, z) * ss(-64, -40, x) * ss(8, 22, e);
  h += 3.1 * ss(-46, -56, x) * ss(3, 14, e) * ss(-46, -34, z); // the railway runs along a shelf
  h += 17 * mound(x, z, 92, 6, 44, 30) + 9 * mound(x, z, 88, 48, 26, 20); // the cape
  h += 5 * mound(x, z, -116, 20, 30, 34) * ss(1, 20, e);
  const r = Math.hypot(x / 150, z / 125), m = ss(0.9, 2.4, r) * ss(40, -30, z - 30); return m > 0 ? h * (1 - m * 0.4) + m * (26 + 74 * ridge(x, z)) : h;
}
export const paths = [
  { pts: [[-38, -4], [-30, -14], [-14, -17], [4, -17.5], [22, -15], [36, -8], [46, 4], [47, 16], [42, 28]] }, // the quay
  { pts: [[-67, 34], [-68, 18], [-68.5, 2], [-67, -14], [-60, -32], [-44, -46], [-20, -54], [6, -56], [30, -54]] }, // the street beside the line
  { pts: [[-68, 10], [-78, 12], [-88, 8], [-97, 12], [-106, 6]] },
  { pts: [[4, -17.5], [6, -30], [2, -42]] },
  { pts: [[46, 4], [58, 0], [66, -8]] },
];
export const spots = [
  { id: 'quay', name: 'The quay', at: [6, -13], look: [4, 40], pitch: 0.05 }, { id: 'mole', name: 'The breakwater', at: [63, 63.5], look: [18, 82], pitch: 0.06 },
  { id: 'stairs', name: 'The city steps', at: [-70, 4], look: [-100, 6], pitch: 0.24 }, { id: 'cape', name: 'The cape', at: [66, 54], look: [0, 20], pitch: 0 },
];
