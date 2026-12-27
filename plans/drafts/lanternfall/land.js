import { ss, noise, fbm } from '../../util.js';
import { ridge, mound, toLine, rolling, stillWaters } from '../../lib/landforms.js';
// Lanternfall: a river has cut a deep gorge through green hills. The town stands on
// ledges down both sides of it, and the line crosses above the water.
export const edge = () => 99;
export const lakes = [{ x: 8, z: 14, rx: 15, rz: 10, y: 2.2, lively: true, calm: 0.15 }];
const still = stillWaters(lakes);
export const GORGE = [[-6, -122], [-10, -96], [-2, -72], [-8, -50], [2, -26], [4, -6], [8, 14], [14, 34], [8, 56], [14, 82], [8, 122]];
export const runs = [
  { name: 'river', w: 2.1, pts: [[-6, -122, 10], [-10, -96, 8.4], [-2, -72, 6.8], [-8, -50, 5.2], [2, -26, 3.8], [4, -6, 2.6], [8, 10, 2.2]] },
  { name: 'lower', w: 2.2, pts: [[9, 20, 2.2], [14, 34, 1.6], [8, 56, 0.9], [14, 82, 0.2], [8, 118, -0.8]] },
  { name: 'veil', w: 0.9, pts: [[-74, -10, 21], [-56, -8, 18.6], [-40, -4, 16.8], [-27, -2, 15.6], [-19.5, 2, 14.4], [-15, 5, 5.2], [-9, 9, 2.6], [-2, 13, 2.2]] },
  { name: 'ribbon', w: 0.75, pts: [[66, -52, 23], [48, -44, 18.6], [34, -38, 16.4], [25, -34, 14.8], [19.5, -31, 6.2], [12, -28, 4.4], [3, -24, 3.7]] },
];
export const rail = [[-58, 15.6, -4], [-61, 15.3, 18], [-53, 14.8, 40], [-33, 14.4, 53], [-8, 14.2, 58], [18, 14.2, 59], [44, 14.4, 53], [64, 14.8, 38], [73, 15.4, 14], [72, 16, -10], [62, 16.5, -31], [42, 16.7, -46], [16, 16.8, -52], [-10, 16.8, -52], [-36, 16.5, -45], [-52, 16, -26]];
// how far down the sides we are: ledges like broad steps, each wide enough for a street
const ledge = (d) => 0.2 + 3.1 * ss(5, 7.6, d) + 3.7 * ss(14.2, 17.4, d) + 4.4 * ss(24.4, 28.4, d) + 1.6 * ss(34, 44, d);
export const across = (x, z) => toLine(GORGE, x, z);
export function base(x, z) {
  const d = across(x, z) + (fbm(x / 9 + 3, z / 9, 2) - 0.47) * 3, q = still(x, z).e, dd = Math.min(d, 5 + Math.max(0, q) * 1.05), fall = 2.6 + 6.2 * ss(0, -110, z) - 2.4 * ss(20, 110, z), r = Math.hypot(x / 150, z / 125), m = ss(0.6, 2, r);
  let h = fall + ledge(dd) + rolling(x, z, 30, 6) * ss(28, 50, d) + (noise(x / 4, z / 4) - 0.5) * 0.25; h += 15 * mound(x, z, 82, 2, 26, 30) + 9 * mound(x, z, -92, 34, 30, 34);
  // tall green towers of rock, standing apart in the mist
  for (const [a, b, w, t] of [[-98, -58, 15, 40], [-70, -92, 13, 50], [-40, -100, 11, 36], [36, -96, 13, 46], [70, -84, 15, 40], [106, -48, 15, 54], [112, 44, 14, 40], [-116, 6, 14, 48], [-100, 78, 15, 38], [70, 96, 13, 34], [-46, 104, 13, 32]]) { const k = Math.hypot(x - a, z - b) + (noise(x / 5 + a, z / 5) - 0.5) * 5; h += t * ss(w, w * 0.42, k) * (0.86 + 0.14 * noise(x / 3, z / 3)); }
  return h + m * m * 30 * ridge(x * 0.7 + 60, z * 0.7) * ss(0, 24, d);
}
export const paths = [
  { pts: [[-24, 48], [-20, 34], [-13, 24], [-16, 12], [-20, -4], [-18, -20], [-20, -36]] }, { pts: [[32, 46], [28, 34], [26, 18], [22, 4], [20, -10], [15, -20]] }, { pts: [[-34, 44], [-32, 26], [-31, 10], [-32, -14], [-34, -34]] }, { pts: [[40, 42], [38, 24], [35, 6], [33, -14], [36, -30]] },
  { pts: [[-13, 24], [-3, 27], [8, 30], [18, 29], [26, 18]] },
];
export const spots = [{ id: 'pool', name: 'The lantern pool', at: [20, 21], look: [-4, 6], pitch: 0.12 }, { id: 'ledge', name: 'The upper ledge', at: [35, -2], look: [-28, 0], pitch: -0.06 }, { id: 'below', name: 'Under the bridge', at: [18, 42], look: [8, 58], pitch: 0.3 }];
