import { H, X0, Z0, NX, NZ, DX, DZ, hAt, field, dRail, dPath, dHome, dWater } from './land.js';
import { build } from './village.js';
import { isle } from './isles/here.js';
import { ss, mix, clamp, dice } from './util.js';
// Tea grows on curved steps round a hollow in the hillside, where a place has any.
const G = isle.tea || { x: 0, z: 0, from: 0, to: 0, inner: 1e6, outer: 1e6 }, C = G, A0 = G.from, A1 = G.to, R0 = G.inner, R1 = G.outer, PITCH = 1.45;
const polar = (x, z) => [Math.hypot(x - C.x, z - C.z), Math.atan2(z - C.z, x - C.x)];
const ROWS = Math.round((R1 - R0) / PITCH), level = [];
for (let k = 0; k < ROWS; k++) { let s = 0, n = 0; for (let a = A0; a <= A1; a += 0.05) { const r = R0 + (k + 0.5) * PITCH, x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r; if (field(dRail, x, z) < 4) continue; s += hAt(x, z); n++; } level[k] = Math.max(k ? level[k - 1] + 0.3 : 0, n ? s / n : 0); }
for (let k = 1; k < ROWS; k++) level[k] = Math.min(level[k], level[k - 1] + 0.62);
const inside = (r, a) => ss(R0 - 3, R0 + 0.5, r) * ss(R1 + 5, R1, r) * ss(A0 - 0.12, A0, a) * ss(A1 + 0.12, A1, a);
if (ROWS) for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = X0 + i * DX, z = Z0 + j * DZ, [r, a] = polar(x, z); if (r > R1 + 5 || r < R0 - 3) continue; const k = j * (NX + 1) + i, w = inside(r, a) * ss(3.2, 7, dRail[k]) * ss(0.8, 4, dHome[k]) * ss(1, 4, dWater[k]); if (w <= 0) continue; const t = clamp((r - R0) / PITCH - 0.5, 0, ROWS - 1.001), q = Math.floor(t), y = mix(level[q], level[q + 1], ss(0.3, 0.7, t - q)); H[k] = mix(H[k], y, w); }
const am = 0.95, rm = R0 + PITCH * 6.5;
export const TEAHOUSE = isle.tea && build('teahouse', C.x + Math.cos(am) * rm, C.z + Math.sin(am) * rm, Math.atan2(-Math.cos(am), -Math.sin(am)));
export const BUSHES = [], { rr, rnd } = dice(77);
for (let k = 0; k < ROWS; k++) { const r = R0 + (k + 0.5) * PITCH, step = 0.66 / r; for (let a = A0 + 0.02; a < A1 - 0.02; a += step) { if (Math.abs(((a * r) % 13) - 6.5) < 0.42) continue; const x = C.x + Math.cos(a) * r + rr(-0.05, 0.05), z = C.z + Math.sin(a) * r + rr(-0.05, 0.05); if (field(dRail, x, z) < 4.2 || field(dPath, x, z) < 0.95 || field(dHome, x, z) < 1.1 || field(dWater, x, z) < 1.5) continue; BUSHES.push([x, z, rr(0.5, 0.6), rnd() * 6.3]); } }
export const inTea = (x, z) => { const [r, a] = polar(x, z); return r > R0 - 0.5 && r < R1 && a > A0 && a < A1 && field(dRail, x, z) > 3.8; };
