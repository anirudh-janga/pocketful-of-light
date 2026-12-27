import { ss, mix, noise, fbm } from '../../util.js';
import { ridge, mound, toLine, stillWaters } from '../../lib/landforms.js';
import { fields } from '../../lib/fields.js';
// Lavender End: warm rolling hills, striped with lavender, wheat and sunflowers.
// A hilltop village looks over them, and a small river winds by.
export const edge = () => 99;
export const lakes = [{ x: 22, z: 20, rx: 12, rz: 8, y: 3.4, lively: true, calm: 0.2 }, { x: 33, z: 102, rx: 11, rz: 7, y: 2.2, lively: true, calm: 0.2 }];
const pond = stillWaters(lakes);
export const runs = [{ name: 'river', w: 1.3, pts: [[96, -112, 13], [78, -94, 10.6], [52, -76, 8.8], [30, -60, 7], [22, -46, 5.8], [16, -30, 5], [20, -14, 4.4], [20, 2, 3.8], [22, 16, 3.4]] }, { name: 'brook', w: 1.1, pts: [[24, 24, 3.4], [30, 34, 3], [27, 46, 2.9], [32, 60, 2.7], [29, 78, 2.4], [33, 96, 2.2]] }];
export const rail = [[-60, 6.6, 0], [-63, 6.2, 22], [-55, 5.8, 44], [-34, 5.4, 56], [-8, 5.1, 59], [20, 5, 60], [46, 5.3, 55], [66, 6, 40], [74, 6.8, 16], [73, 7.7, -8], [66, 8.5, -30], [46, 9, -45], [20, 9, -50], [-10, 8.8, -49], [-38, 8.2, -42], [-55, 7.4, -22]];
export function base(x, z) {
  const q = pond(x, z).e; let h = 4.2 + (fbm(x / 34 + 5, z / 34, 3) - 0.45) * 9 * ss(2, 16, q) + ss(20, -60, z) * 2.6; h += 12.5 * mound(x, z, -101, 5, 37, 42) + 8 * mound(x, z, -16, -86, 40, 26) + 12 * mound(x, z, 86, 4, 30, 30) + 5 * mound(x, z, -22, 90, 46, 24) + 3 * mound(x, z, -14, 8, 26, 22);
  h -= 2.2 * ss(9, 0, toLine([[28, 40], [28, 60], [32, 90]], x, z)); const r = Math.hypot(x / 150, z / 125), m = ss(0.95, 2.3, r); return h * (1 - m * 0.3) + m * (14 + 62 * ridge(x * 0.7 + 30, z * 0.7)) + mix(0, (noise(x / 6, z / 6) - 0.5) * 0.4, ss(3, 10, q));
}
const L = 'lavender', W = 'wheat', S = 'sunflower';
export const sown = fields([
  { x: -26, z: 78, w: 70, d: 24, turn: 0.1, band: 1.9, sown: [L] }, { x: 58, z: 78, w: 40, d: 26, turn: -0.12, band: 5, sown: [S, S, W] }, { x: 4, z: 40, w: 34, d: 18, turn: 0.2, band: 1.8, sown: [L] }, { x: -36, z: 32, w: 20, d: 26, turn: 1.45, band: 2.4, sown: [S] }, { x: -36, z: -6, w: 26, d: 32, turn: 1.3, band: 1.9, sown: [L] },
  { x: 48, z: -8, w: 24, d: 44, turn: 1.7, band: 4, sown: [W] }, { x: -8, z: -24, w: 32, d: 22, turn: 0.35, band: 2.2, sown: [L] }, { x: -4, z: -70, w: 58, d: 24, turn: -0.08, band: 1.9, sown: [L] }, { x: 58, z: -64, w: 28, d: 18, turn: 0.3, band: 2.2, sown: [S] }, { x: -82, z: 52, w: 30, d: 26, turn: 0.7, band: 1.9, sown: [L] }, { x: -72, z: -54, w: 40, d: 28, turn: 0.8, band: 1.9, sown: [L] }, { x: -110, z: -40, w: 34, d: 30, turn: 1.1, band: 5, sown: [W, W, L] },
]);
export const paths = [
  { pts: [[-70, 38], [-73, 22], [-76, 8], [-73, -8], [-68, -24]] }, { pts: [[-76, 8], [-84, 14], [-93, 14], [-99, 6], [-96, -4], [-87, -8], [-80, -4], [-76, 8]] }, { pts: [[-46, 50], [-46, 34], [-22, 24], [-12, 12], [2, 6], [10, 4], [30, 6], [34, 24]] }, { pts: [[2, 6], [2, -8], [10, -36]] },
];
export const spots = [{ id: 'rows', name: 'Between the rows', at: [-26, 67], look: [-24, 90], pitch: 0 }, { id: 'square', name: 'The hill village', at: [-74, 14], look: [-94, 4], pitch: 0.16 }, { id: 'pond', name: 'The mill pond', at: [6, 12], look: [22, 20], pitch: -0.02 }];
