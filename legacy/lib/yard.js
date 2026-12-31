import { M, BOX, CYL, CONE, STONE } from '../solid.js';
import { Cards } from '../cards.js';
import { C, mix, hash } from '../util.js';
// The small things round a building that show somebody lives there, and what
// joins one place to the next. Each draws one thing where it is told.
const PI = Math.PI;
const CLOTH = ['#ffffff', '#f2c3b5', '#a8c6dd', '#fff3d0', '#e88a7a'];

// a line of washing between two posts, a and b: [x, y, z] on the ground
export function washing(S, a, b) {
  for (const p of [a, b]) S.put(CYL, '#8a5b35', M(p[0], p[1] + 0.5, p[2], 0, 0.035, 1.1, 0.035));
  const turn = -Math.atan2(b[2] - a[2], b[0] - a[0]), long = Math.hypot(b[0] - a[0], b[2] - a[2]);
  S.put(BOX, '#e9dfc6', M((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1, (a[2] + b[2]) / 2, turn, long, 0.015, 0.015));
  for (let q = 0; q < 5; q++) {
    const t = (q + 0.8) / 5.6;
    const at = [mix(a[0], b[0], t), mix(a[1], b[1], t) + 0.815, mix(a[2], b[2], t)];
    S.put(BOX, CLOTH[q], M(...at, turn, 0.27, 0.36, 0.02, 0.06));
  }
}
// one straw beehive on its board
export function beehive(S, [x, y, z], turn) {
  for (let r = 0; r < 4; r++) {
    const wide = 0.2 - r * r * 0.012;
    S.put(CYL, r % 2 ? '#d9b45c' : '#e6c673', M(x, y + 0.105 + r * 0.1, z, 0, wide, 0.1, wide));
  }
  S.put(BOX, '#6d4a35', M(x, y + 0.03, z, turn, 0.42, 0.06, 0.42));
}
// a round stone well under a little roof
export function well(S, [x, y, z]) {
  for (let r = 0; r < 10; r++) {
    const a = r * 0.628;
    const at = [x + Math.cos(a) * 0.34, y + 0.2, z + Math.sin(a) * 0.34];
    S.put(STONE, r % 2 ? '#b8aa97' : '#a39584', M(...at, r, 0.13, 0.24, 0.11));
  }
  for (const s of [-1, 1]) S.put(BOX, '#7a5238', M(x + s * 0.36, y + 0.77, z, 0, 0.06, 1.14, 0.06));
  for (const s of [-1, 1]) S.put(BOX, '#a8573f', M(x, y + 1.26, z + s * 0.17, 0, 0.95, 0.05, 0.42, s * 0.6));
  S.put(CYL, '#8a5b35', M(x, y + 0.98, z, 0, 0.05, 0.7, 0.05, 0, PI / 2));
}
// logs stacked for the winter
export function woodpile(S, [x, y, z], turn) {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 9 - r; c++) {
      const u = (c - 4 + r / 2) * 0.13;
      const at = [x + Math.sin(turn) * u, y + 0.064 + r * 0.106, z + Math.cos(turn) * u];
      S.put(CYL, c % 3 ? '#c99a62' : '#b98650', M(...at, turn, 0.065, 0.4, 0.065, 0, PI / 2));
    }
  }
}

// half a step of station platform beside the rails at p. n points away from the line
export function platform(S, p, n, turn, look) {
  S.put(BOX, look.deck, M(p.x + n[0] * 1.5, p.y - 0.12, p.z + n[1] * 1.5, turn, 0.54, 0.7, 1.5));
  S.put(BOX, look.edge, M(p.x + n[0] * 0.8, p.y + 0.24, p.z + n[1] * 0.8, turn, 0.54, 0.05, 0.16));
}
export function platformLamp(S, x, y, z, turn, look) {
  S.put(CYL, look.post, M(x, y + 0.85, z, 0, 0.03, 1.3, 0.03));
  S.put(BOX, '#88a', M(x, y + 1.55, z, turn, 0.14, 0.2, 0.14), true);
  S.put(CONE, look.post, M(x, y + 1.71, z, 0, 0.14, 0.12, 0.14));
}
export const PLATFORM = { deck: '#cbbca3', edge: '#e8dcc4', post: '#3f5b48' };

// a plank bridge from a to b, humped by `rise`
export function footbridge(S, { a, b, rise }) {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), turn = -Math.atan2(b[2] - a[2], b[0] - a[0]);
  const n = Math.round(long / 0.2);
  const at = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t) + Math.sin(t * PI) * rise + 0.09, mix(a[2], b[2], t)];
  for (let k = 0; k <= n; k++) {
    const [x, y, z] = at(k / n);
    S.put(BOX, k % 2 ? '#a9835a' : '#9c774f', M(x, y, z, turn, long / n - 0.02, 0.06, 1.2));
    if (k % 4) continue;
    for (const s of [-1, 1]) {
      const ox = Math.sin(turn) * 0.58 * s, oz = Math.cos(turn) * 0.58 * s;
      S.put(BOX, '#7d5a3a', M(x + ox, y + 0.26, z + oz, turn, 0.07, 0.56, 0.07));
      if (k + 4 > n) continue;
      const [x2, y2, z2] = at((k + 4) / n), l = Math.hypot(x2 - x, y2 - y, z2 - z);
      const slope = Math.atan2(y2 - y, Math.hypot(x2 - x, z2 - z));
      const mid = [(x + x2) / 2 + ox, (y + y2) / 2 + 0.5, (z + z2) / 2 + oz];
      S.put(BOX, '#8a6542', M(...mid, turn, l + 0.05, 0.06, 0.07, 0, slope));
    }
  }
}

// leaves and flowers climbing a wall: [where, which way it faces, in flower?, colour] each
export function ivyLeaves(list, rr) {
  const leaves = new Cards(0), flowers = new Cards(3);
  for (const [p, n, open, colour] of list) {
    const size = rr(0.09, 0.15);
    leaves.add(p.x, p.y, p.z, size, [n.x, n.y + 0.2, n.z], C('#6a9440').multiplyScalar(rr(0.85, 1.15)));
    if (!open) continue;
    const at = [p.x + n.x * 0.05, p.y, p.z + n.z * 0.05];
    flowers.add(...at, rr(0.07, 0.1), [n.x, n.y + 0.3, n.z], C(colour || '#f2a6b8'));
  }
  return [leaves, flowers].filter((c) => c.d.length).map((c) => c.build());
}
// smoke from every chimney in the list. A `small` one is a pot or a lamp, not a chimney
export function chimneySmoke(chimneys) {
  const PUFFS = 8, cards = new Cards(2, true, chimneys.length * PUFFS), mesh = cards.build();
  mesh.geometry.instanceCount = chimneys.length * PUFFS;
  const puff = (p, i, k, t) => {
    const a = (t * 0.085 + k / PUFFS + hash(i, 3)) % 1, sway = Math.sin(t * 0.5 + i + a * 5) * 0.16 * a;
    const facing = [hash(k, i) - 0.5, 0.6, hash(i, k) - 0.5, k * 2 + a], fade = Math.min(1, a * 8) * (1 - a);
    if (p.small) {
      const at = [p.x + sway * 0.3, p.y + a * 0.5, p.z + sway * 0.3, 0.025 + a * 0.07];
      return [...at, ...facing, 1, 1, 1, fade * 0.5];
    }
    const at = [p.x + a * a * 1.6 + sway, p.y + a * 2.5, p.z + a * a * 0.7 + sway, 0.1 + a * 0.42];
    return [...at, ...facing, 0.97, 0.95, 0.93, fade * 0.55];
  };
  return {
    mesh,
    update(t) {
      chimneys.forEach((p, i) => {
        for (let k = 0; k < PUFFS; k++) cards.buf.array.set(puff(p, i, k, t), (i * PUFFS + k) * 12);
      });
      cards.buf.needsUpdate = true;
    },
  };
}
