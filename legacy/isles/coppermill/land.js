import { ss, noise, fbm } from '../../util.js';
import { ridge, mound, toLine, rolling, stillWaters } from '../../lib/landforms.js';
// Coppermill: a quick river comes down steps through an autumn wood, turns the
// great wheel, and rests in a pond that beavers made. An old quarry is a green lake now.
export const edge = () => 99;
export const lakes = [{ x: 26, z: 24, rx: 15, rz: 10, y: 3.4, lively: true, calm: 0.1 }, { x: -94, z: -40, rx: 13, rz: 10, y: 7.6, ice: false, calm: 0.7 }];
const still = stillWaters(lakes);
export const runs = [
  { name: 'river', w: 2.3, pts: [[6, -122, 21], [2, -104, 17.4], [-6, -88, 14.2], [-10, -72, 11], [-8, -58, 8.6], [-3, -46, 7.2], [2, -34, 6.4], [0, -22, 5.7], [4, -10, 5], [12, 4, 4.2], [20, 16, 3.4]] },
  { name: 'lower', w: 2, pts: [[28, 32, 3.4], [26, 44, 2.8], [30, 58, 2.2], [25, 74, 1.6], [30, 92, 0.8], [26, 118, -0.4]] },
  { name: 'beck', w: 1, pts: [[-112, 24, 13], [-92, 20, 9], [-74, 12, 6.6], [-58, 14, 5.6], [-40, 8, 5.2], [-22, 10, 4.7], [-6, 14, 4.2], [8, 20, 3.7], [16, 24, 3.4]] },
];
export const rail = [[-60, 9.6, -4], [-62, 9.1, 18], [-54, 8.3, 40], [-34, 7.4, 53], [-8, 6.8, 58], [20, 6.4, 59], [46, 6.8, 53], [66, 7.6, 37], [74, 8.6, 14], [73, 9.7, -10], [64, 10.6, -31], [44, 11.4, -45], [18, 11.8, -51], [-10, 11.7, -51], [-38, 11.1, -44], [-55, 10.3, -25]];
export function base(x, z) {
  const q = still(x, z).e, r = Math.hypot(x / 150, z / 125), m = ss(0.72, 2.2, r); let h = 5.2 + rolling(x, z, 30, 6.5) + 3.2 * ss(20, -56, z) + 4.2 * ss(-10, -66, x) + 3 * ss(48, 72, x) + (fbm(x / 11, z / 11, 2) - 0.47) * 1.3;
  h += 13 * mound(x, z, 84, -4, 28, 32) + 9 * mound(x, z, -34, -90, 34, 24) + 10 * mound(x, z, 46, -92, 40, 28); h += 8 * ss(17, 27, Math.hypot(x + 94, (z + 40) * 1.2)) * ss(48, 28, Math.hypot(x + 94, z + 40)) * ss(-70, -84, x); // the quarry wall
  h -= 1.6 * ss(13, 2, toLine([[-6, -60], [2, -34], [4, -10], [20, 16]], x, z)); return Math.max(h, 1) + m * (8 + 66 * ridge(x * 0.8 + 90, z * 0.8)) * ss(4, 18, q) + (noise(x / 5, z / 5) - 0.5) * 0.3;
}
export const paths = [
  { pts: [[-44, 38], [-36, 26], [-24, 20], [-12, 22], [2, 30], [10, 37]] }, { pts: [[-24, 20], [-18, 4], [-13, -12], [-9, -26], [-14, -40]] }, { pts: [[-9, -26], [14, -24], [22, -10], [34, 0], [44, 14], [44, 28]] }, { pts: [[-18, 4], [-34, -2], [-46, -8]] },
];
export const spots = [{ id: 'wheel', name: 'The great wheel', at: [17, -13], look: [5, -20], pitch: 0.12 }, { id: 'pond', name: "The beavers' pond", at: [40, 34], look: [26, 24], pitch: -0.05 }, { id: 'wood', name: 'The golden wood', at: [-44, 24], look: [-20, 0], pitch: 0.04 }];
