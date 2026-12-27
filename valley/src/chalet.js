import * as THREE from 'three';
// Wooden mountain houses: a plastered ground floor, a boarded upper floor with
// a flower balcony, and a broad shingle roof held down with stones.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const T = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 14), BALL = new THREE.IcosahedronGeometry(1, 1), STONE = new THREE.DodecahedronGeometry(1, 0), HALF = new THREE.CylinderGeometry(1, 1, 1, 20, 1, false, 0, Math.PI);
export const smokes = [], ivy = [];

export function chalet(S, base, { w = 2.6, d = 3, h1 = 0.95, h2 = 0.85, hero = false, rnd, wood = ['#a9713f', '#9c6638', '#b57c48'], shutter = '#4f7d52', plaster = '#f6ecd8', bloom = ['#d9402f', '#e4573f', '#f0b9c0'] }) {
  const pick = (a) => a[Math.floor(rnd() * a.length)], rr = (a, b) => a + rnd() * (b - a);
  const box = (c, x, y, z, sx, sy, sz, r = [0, 0, 0], lit) => S.put(BOX, c, base.clone().multiply(T(x, y, z, ...r, sx, sy, sz)), lit), put = (g, c, m, lit) => S.put(g, c, base.clone().multiply(m), lit);
  const H = h1 + h2, rh = w * 0.4, th = Math.atan2(rh, w / 2), beam = '#7a4c2b', trim = '#8a5832';
  // walls
  box('#a89a88', 0, 0.02, 0, w + 0.14, 0.42, d + 0.14); box(plaster, 0, h1 / 2, 0, w, h1, d);
  if (hero) for (let k = 0; k < 26; k++) { const s = k % 4, u = rr(-0.5, 0.5); put(STONE, pick(['#b8aa97', '#9f9181', '#c9bca8']), s < 2 ? T(u * w, rr(0.02, 0.2), (s ? 1 : -1) * (d / 2 + 0.06), 0, 0, 0, rr(0.08, 0.15), rr(0.05, 0.08), 0.05) : T((s > 2 ? 1 : -1) * (w / 2 + 0.06), rr(0.02, 0.2), u * d, 0, 0, 0, 0.05, rr(0.05, 0.08), rr(0.08, 0.15))); }
  const row = 0.142, n2 = Math.round(h2 / row); box('#5f3b22', 0, h1 + h2 / 2, 0, w + 0.03, h2, d + 0.03);
  for (let k = 0; k < n2; k++) box(wood[(k * 7 + Math.floor(rnd() * 2)) % 3], 0, h1 + (k + 0.5) * (h2 / n2), 0, w + 0.09, h2 / n2 - 0.014, d + 0.09);
  for (let k = 0, n = Math.ceil(rh / row); k < n; k++) { const y = (k + 0.5) * (rh / n), ww = w * (1 - y / rh); box(wood[(k * 5 + 1) % 3], 0, H + y, 0, ww + 0.05, rh / n - 0.012, d + 0.09); }
  for (const s of [-1, 1]) for (const q of [-1, 1]) box(beam, s * (w / 2 + 0.03), h1 + h2 / 2, q * (d / 2 + 0.03), 0.13, h2, 0.13);
  box(beam, 0, h1, 0, w + 0.16, 0.09, d + 0.16);
  // roof: rows of shingles, each lapping the one below
  const over = 0.5, L = Math.hypot(rh, w / 2) + over, rows = Math.round(L / (hero ? 0.17 : 0.3)), D = d + 0.95, cols = hero ? 15 : 5, tone = ['#937e6a', '#9b8671', '#8b7763', '#97826d', '#8f7a67'];
  for (const s of [-1, 1]) { for (let r = 0; r < rows; r++) { const a = ((r + 0.5) / rows) * L, x = s * Math.cos(th) * a, y = H + rh + 0.05 - Math.sin(th) * a; for (let c = 0; c < cols; c++) { const zz = ((c + 0.5) / cols - 0.5) * D, sag = -0.05 * (1 - (2 * zz / D) ** 2); box(pick(tone), x, y + sag, zz, L / rows + 0.05, 0.05, D / cols - (hero ? 0.008 : 0), [0, 0, -s * (th - 0.09)]); } }
    for (const q of [-1, 1]) box(trim, s * Math.cos(th) * L / 2, H + rh - 0.045 - Math.sin(th) * L / 2, q * (D / 2 + 0.015), L + 0.02, 0.13, 0.05, [0, 0, -s * th]);
    for (let k = 0; k < (hero ? 9 : 3); k++) { const a = L * (k % 2 ? 0.32 : 0.74); put(STONE, pick(['#b9b2a6', '#a49c90', '#cbc4b7']), T(s * Math.cos(th) * a, H + rh + 0.13 - Math.sin(th) * a, ((k + 0.7) / (hero ? 9.4 : 3.4) - 0.5) * D, rnd(), rnd() * 3, 0, 0.11, 0.075, 0.1)); }
    for (let k = 0; k < 4; k++) box(beam, s * (w / 2 + 0.2), H - 0.11, (k / 3 - 0.5) * (d + 0.2), 0.5, 0.07, 0.08, [0, 0, -s * th]); }
  box('#77624f', 0, H + rh + 0.075, 0, 0.17, 0.06, D);
  // windows with shutters and flower boxes
  const pots = (x, y, z, len, out) => { box('#8a5832', x, y, z, out ? 0.13 : len, 0.11, out ? len : 0.13); const n = Math.round(len / (hero ? 0.055 : 0.13)); for (let k = 0; k < n; k++) { const u = ((k + 0.5) / n - 0.5) * len, o = rr(-0.05, 0.07), r = hero ? rr(0.035, 0.055) : 0.08; put(BALL, k % 3 === 2 ? pick(['#5d8a3a', '#6f9c46']) : pick(bloom), T(x + (out ? out * (o + 0.03) : u), y + rr(0.05, 0.13) - Math.max(0, o) * 0.9, z + (out ? u : o + 0.03), 0, 0, 0, r, r, r)); } };
  const win = (x, y, z, side, ww = 0.36, hh = 0.44, box2 = true) => { const m = T(x, y, z, 0, side, 0), p = (c, a, b, e, sx, sy, sz, lit, r = [0, 0, 0]) => put(BOX, c, m.clone().multiply(T(a, b, e, ...r, sx, sy, sz)), lit);
    p('#fbf5e8', 0, 0, 0.02, ww + 0.1, hh + 0.1, 0.06); p('#88a', 0, 0, 0.035, ww, hh, 0.05, true); p('#fbf5e8', 0, 0, 0.055, 0.028, hh, 0.04); p('#fbf5e8', 0, 0.02, 0.055, ww, 0.028, 0.04);
    for (const s of [-1, 1]) { p(shutter, s * (ww / 2 + 0.15), 0, 0.045, 0.2, hh + 0.08, 0.035); if (hero) for (const q of [-0.1, 0.1]) p('#e9dfc6', s * (ww / 2 + 0.15), q * hh * 2.2, 0.066, 0.13, hh * 0.3, 0.01); }
    if (box2) { const c = V(0, -hh / 2 - 0.08, 0.13).applyMatrix4(m); pots(c.x, c.y, c.z, ww + 0.16, Math.abs(Math.sin(side)) > 0.5 ? Math.sign(Math.sin(side)) : 0); } };
  const f = d / 2;
  win(w * 0.3, 0.55, f, 0, 0.34, 0.4); win(-w * 0.31, 0.55, f, 0, 0.34, 0.4);
  for (const x of hero ? [-0.33, 0.33] : [-0.28, 0.28]) win(x * w, h1 + h2 * 0.55, f + 0.045, 0, 0.32, 0.38, false); box(beam, 0, h1 + 0.36, f + 0.05, 0.4, 0.72, 0.05); box('#88a', 0, h1 + 0.5, f + 0.07, 0.24, 0.3, 0.04, [0, 0, 0], true); win(0, H + rh * 0.36, f + 0.04, 0, 0.24, 0.26, false);
  for (const s of [-1, 1]) for (const z of [-0.24, 0.24]) { win(s * w / 2, 0.55, z * d, s * Math.PI / 2, 0.36, 0.42); win(s * (w / 2 + 0.045), h1 + h2 * 0.52, z * d, s * Math.PI / 2, 0.3, 0.34, false); }
  // balcony
  const by = h1 + 0.02, bz = f + 0.27; box('#96633a', 0, by, bz, w + 0.2, 0.06, 0.52); box(trim, 0, by + 0.36, bz + 0.24, w + 0.24, 0.055, 0.07);
  for (let k = 0, n = hero ? 19 : 8; k <= n; k++) box(k % 2 ? '#a9713f' : '#b8814d', (k / n - 0.5) * (w + 0.12), by + 0.18, bz + 0.24, hero ? 0.085 : 0.16, 0.32, 0.025);
  for (const s of [-1, 1]) { box(trim, s * (w / 2 + 0.09), by + 0.36, bz, 0.07, 0.055, 0.5); box('#a9713f', s * (w / 2 + 0.09), by + 0.18, bz, 0.025, 0.32, 0.46); box(beam, s * (w / 2 + 0.05), by + 0.55, bz + 0.22, 0.08, 1.15, 0.08); box(beam, s * w * 0.42, by - 0.14, bz - 0.08, 0.07, 0.07, 0.46, [0.6, 0, 0]); }
  pots(0, by + 0.32, bz + 0.34, w + 0.05);
  // front door, step and lamp
  box('#5f3b22', 0, 0.4, f + 0.015, 0.52, 0.86, 0.05); box(shutter, 0, 0.38, f + 0.035, 0.42, 0.78, 0.05); for (const x of [-0.1, 0.1]) box('#e9dfc6', x, 0.3, f + 0.063, 0.13, 0.3, 0.012); box('#88a', 0, 0.61, f + 0.055, 0.26, 0.16, 0.02, [0, 0, 0], true); put(BALL, '#d8a840', T(0.15, 0.36, f + 0.08, 0, 0, 0, 0.022, 0.022, 0.022)); box('#b9ad9b', 0, 0.0, f + 0.24, 0.7, 0.16, 0.36); box('#c9beac', 0, -0.07, f + 0.46, 0.86, 0.12, 0.3); box('#88a', 0.38, 0.72, f + 0.1, 0.07, 0.11, 0.07, [0, 0, 0], true);
  // chimney
  const cx = w * 0.2, cy = H + rh * 0.72; box('#efe4cf', cx, cy + 0.2, -d * 0.18, 0.3, 0.75, 0.3); box('#9c8b7a', cx, cy + 0.6, -d * 0.18, 0.4, 0.07, 0.4); smokes.push(V(cx, cy + 0.8, -d * 0.18).applyMatrix4(base));
  if (hero) { // firewood, a bench, and a climbing rose
    for (let r = 0; r < 4; r++) for (let k = 0; k < 11 - r; k++) put(CYL, k % 3 ? '#c99a62' : '#b98650', T(w / 2 + 0.2, 0.07 + r * 0.115, (k - 5 + r / 2) * 0.12 - d * 0.02, 0, 0, Math.PI / 2, 0.06, 0.34, 0.06));
    box('#a9713f', -w * 0.3, 0.2, f + 0.3, 0.72, 0.05, 0.24); box('#a9713f', -w * 0.3, 0.38, f + 0.2, 0.72, 0.14, 0.04); for (const x of [-0.28, 0.28]) box(beam, -w * 0.3 + x, 0.08, f + 0.3, 0.06, 0.24, 0.2);
    for (let k = 0; k < 90; k++) { const y = Math.pow(rnd(), 0.8) * (H * 0.95), sp = 0.1 + y * 0.16; ivy.push([V(w / 2 - 0.16 - Math.abs(rr(-sp, sp)), y, f + 0.09).applyMatrix4(base), V(0, 0.3, 1).transformDirection(base), rnd() < 0.22, '#e4506a']); }
  }
}
export function pickets(S, pts, hAt, gap) {
  for (let k = 1; k < pts.length; k++) { const [ax, az] = pts[k - 1], [bx, bz] = pts[k], L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.95), ry = -Math.atan2(bz - az, bx - ax); let last;
    for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, y = hAt(x, z); if (gap && Math.hypot(x - gap[0], z - gap[1]) < gap[2]) { last = null; continue; } const tilt = Math.sin(i * 12.3 + k) * 0.05; S.put(BOX, '#9a7850', T(x, y + 0.24, z, tilt, ry, tilt, 0.09, 0.66, 0.09));
      if (last) for (const o of [0.2, 0.42]) { const l2 = Math.hypot(x - last[0], z - last[2]); S.put(CYL, o > 0.3 ? '#b8956a' : '#a98459', T((x + last[0]) / 2, (y + last[1]) / 2 + o, (z + last[2]) / 2, 0, ry, Math.PI / 2 + Math.atan2(y - last[1], l2), 0.032, l2 + 0.16, 0.032)); } last = [x, y, z]; } }
}
export function goat(S, x, y, z, ry, s, c, graze) {
  const m = T(x, y, z, 0, ry, 0, s, s, s), p = (g, col, t) => S.put(g, col, m.clone().multiply(t)), B = new THREE.SphereGeometry(1, 14, 10), dk = c === '#fbf6ea' ? '#e6dcc8' : '#6d4a30';
  p(B, c, T(0, 0.42, 0, 0, 0, 0, 0.3, 0.17, 0.155)); p(B, c, T(0.2, 0.45, 0, 0, 0, 0.3, 0.15, 0.16, 0.13)); for (const a of [-0.19, 0.18]) for (const b of [-0.08, 0.08]) { p(CYL, dk, T(a, 0.17, b, 0, 0, 0, 0.028, 0.34, 0.028)); p(CYL, '#4a3a30', T(a, 0.02, b, 0, 0, 0, 0.032, 0.05, 0.032)); }
  const hx = graze ? 0.44 : 0.4, hy = graze ? 0.2 : 0.7; p(CYL, c, T(0.33, (hy + 0.47) / 2, 0, 0, 0, graze ? 0.55 : -0.5, 0.068, 0.34, 0.068)); p(B, c, T(hx, hy, 0, 0, 0, graze ? -0.95 : -0.35, 0.13, 0.075, 0.07)); p(B, '#e8c3b0', T(hx + (graze ? 0.07 : 0.115), hy - (graze ? 0.09 : 0.04), 0, 0, 0, 0, 0.032, 0.03, 0.04));
  for (const b of [-1, 1]) { p(new THREE.ConeGeometry(1, 1, 8), '#b9a58a', T(hx - 0.09, hy + 0.13, b * 0.035, b * 0.15, 0, 0.55, 0.02, 0.17, 0.02)); p(B, dk, T(hx - 0.06, hy + 0.035, b * 0.1, b * 0.5, 0, 0, 0.025, 0.016, 0.055)); p(B, '#33261f', T(hx + 0.035, hy + 0.028, b * 0.06, 0, 0, 0, 0.013, 0.016, 0.009)); }
  p(new THREE.ConeGeometry(1, 1, 6), dk, T(hx + 0.05, hy - 0.12, 0, Math.PI, 0, 0, 0.022, 0.12, 0.022)); p(B, dk, T(-0.31, 0.5, 0, 0, 0, 0.7, 0.055, 0.03, 0.03)); if (!graze) { p(CYL, '#b5483c', T(0.31, 0.56, 0, 0, 0, 0.45, 0.078, 0.03, 0.078)); p(BALL, '#d8a840', T(0.38, 0.49, 0, 0, 0, 0, 0.032, 0.035, 0.032)); }
}
