import type { Paint, Shaper } from '../core/shape.ts';
import type { V3 } from '../lib/matrix.ts';
import { stand } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
// The carved and painted animals of the weather house, one for each season. Each stands at the
// middle of its quarter, looking out of the door, and is drawn as large as a chalet's own would be.
const EYE: Paint = { color: '#2b2422' };
const leg = (s: Shaper, x: number, z: number, high: number, thick: number, color: string): void =>
  s.tube([x, 0, z], [x, high, z], thick, thick, { color }, 7);
const eyes = (s: Shaper, y: number, z: number, apart: number, size = 0.022): void => s.level(2, () => {
  for (const m of [-1, 1]) s.ball([m * apart, y, z], [size, size * 1.25, size], EYE, 7, 5);
});
/** A flower with five petals, its face to you. */
function flower(s: Shaper, at: V3, color: string): void {
  s.level(2, () => {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU;
      s.ball([at[0] + Math.sin(a) * 0.042, at[1] + Math.cos(a) * 0.042, at[2]], [0.03, 0.03, 0.015], { color }, 7, 5);
    }
    s.ball([at[0], at[1], at[2] + 0.012], [0.022, 0.022, 0.015], { color: '#efc14a' }, 7, 5);
  });
}

/** Spring: a lamb, with a flower behind its ear. */
function lamb(s: Shaper): void {
  const [wool, skin] = [{ color: '#fbf5e6' }, { color: '#eacdb2' }];
  s.frame(stand(0, 0, -0.04, 0.5), () => {
    for (const x of [-0.09, 0.09]) for (const z of [-0.12, 0.1]) leg(s, x, z, 0.2, 0.034, '#6b5146');
    s.ball([0, 0.33, 0], [0.2, 0.19, 0.24], wool, 12, 8, 0.12);
    s.frame(stand(0, 0.56, 0.2, -0.35), () => {
      s.ball([0, 0, 0], [0.14, 0.15, 0.14], skin, 12, 8);
      s.ball([0, 0.1, -0.03], [0.13, 0.09, 0.12], wool, 10, 6, 0.12);
      for (const m of [-1, 1]) s.frame(stand(m * 0.17, 0.02, -0.02, 0, 1, 0, -m * 0.35), () => s.ball([0, 0, 0], [0.075, 0.03, 0.045], skin, 8, 6));
      eyes(s, 0.015, 0.128, 0.062);
      s.level(3, () => s.ball([0, -0.045, 0.138], [0.022, 0.014, 0.012], { color: '#c98078' }, 7, 5));
      flower(s, [0.12, 0.1, 0.1], '#ee8fa6');
    });
  });
}

/** Summer: a duck in a straw hat. */
function duck(s: Shaper): void {
  const [down, straw, bill] = [{ color: '#f7d774' }, { color: '#e2bd6d' }, { color: '#e58a35' }];
  s.frame(stand(0, 0, -0.03, -0.5), () => {
    for (const x of [-0.07, 0.07]) s.box([x, 0.02, 0.05], [0.08, 0.04, 0.15], bill);
    s.ball([0, 0.23, 0], [0.19, 0.19, 0.25], down, 12, 8);
    s.tube([0, 0.27, -0.17], [0, 0.42, -0.31], 0.1, 0, down, 8);
    for (const m of [-1, 1]) s.ball([m * 0.18, 0.25, -0.02], [0.035, 0.1, 0.15], { color: '#ecc35a' }, 9, 6);
    s.frame(stand(0, 0.52, 0.12, 0.35), () => {
      s.ball([0, 0, 0], [0.15, 0.15, 0.15], down, 12, 8);
      s.ball([0, -0.03, 0.16], [0.07, 0.025, 0.08], bill, 9, 6);
      eyes(s, 0.02, 0.135, 0.065);
      s.frame(stand(0, 0.1, -0.01, 0, 1, -0.16), () => {
        s.tube([0, 0, 0], [0, 0.018, 0], 0.24, 0.23, straw, 18);
        s.tube([0, 0.018, 0], [0, 0.11, 0], 0.13, 0.11, straw, 14);
        s.level(2, () => s.tube([0, 0.018, 0], [0, 0.048, 0], 0.134, 0.129, { color: '#c8473f' }, 14));
      });
    });
  });
}

/** Autumn: a hedgehog that has found an apple, and carries it home. */
function hedgehog(s: Shaper): void {
  const face = { color: '#ecd0a4' };
  s.frame(stand(0, 0, -0.02, 0.55), () => {
    for (const x of [-0.1, 0.1]) for (const z of [-0.1, 0.13]) s.ball([x, 0.025, z], [0.05, 0.03, 0.065], { color: '#b98d62' }, 7, 5);
    s.ball([0, 0.24, -0.05], [0.23, 0.22, 0.26], { color: '#7f573d' }, 12, 8);
    s.ball([0, 0.2, 0.15], [0.15, 0.14, 0.13], face, 12, 8);
    s.tube([0, 0.18, 0.24], [0, 0.2, 0.33], 0.065, 0.025, face, 9);
    s.ball([0, 0.205, 0.335], [0.032, 0.03, 0.028], EYE, 8, 6);
    eyes(s, 0.25, 0.262, 0.062);
    for (const m of [-1, 1]) s.ball([m * 0.12, 0.33, 0.13], [0.04, 0.045, 0.025], face, 8, 6);
    s.level(2, () => spines(s));
    s.ball([0.02, 0.52, -0.07], [0.095, 0.085, 0.095], { color: '#cc4636' }, 11, 8);
    s.level(2, () => {
      s.tube([0.02, 0.59, -0.07], [0.035, 0.65, -0.07], 0.008, 0.008, { color: '#5b4030' }, 5);
      s.frame(stand(0.075, 0.635, -0.07, 0, 1, 0, 0.4), () => s.ball([0, 0, 0], [0.045, 0.008, 0.022], { color: '#6f9a48' }, 7, 5));
    });
  });
}
/** Set in rows round its back, and leaning away from its face. No two rows begin at the same place. */
function spines(s: Shaper): void {
  const roll = s.dice('spines');
  for (let row = 0; row < 6; row++) {
    const up = 0.12 + row * 0.24;
    const many = Math.round(17 * Math.cos(up)) + 1;
    for (let k = 0; k < many; k++) {
      const round = TAU * ((k + (row % 2) * 0.5) / many) + (roll.next() - 0.5) * 0.12;
      const out: V3 = [Math.sin(round) * Math.cos(up), Math.sin(up), Math.cos(round) * Math.cos(up)];
      if (out[2] > 0.55) continue; // its face is here
      const at = (by: number, back: number): V3 => [out[0] * 0.23 * by, 0.24 + out[1] * 0.22 * by, -0.05 + out[2] * 0.26 * by - back];
      s.tube(at(0.96, 0), at(1.24, 0.03), 0.021, 0, { color: roll.next() < 0.4 ? '#c39a6b' : '#64432f' }, 5, false);
    }
  }
}

/** Winter: a white hare in a red scarf. */
function hare(s: Shaper): void {
  const [fur, scarf] = [{ color: '#fafaf7' }, { color: '#c8473f' }];
  s.frame(stand(0, 0, -0.05, -0.4), () => {
    s.ball([0, 0.2, -0.03], [0.17, 0.2, 0.19], fur, 12, 8);
    for (const m of [-1, 1]) {
      s.ball([m * 0.11, 0.035, 0.09], [0.055, 0.04, 0.12], fur, 9, 6);
      s.ball([m * 0.06, 0.19, 0.14], [0.04, 0.09, 0.045], fur, 8, 6);
    }
    s.ball([0, 0.15, -0.23], [0.065, 0.065, 0.055], fur, 9, 6, 0.1);
    s.tube([0, 0.35, 0], [0, 0.42, 0.01], 0.135, 0.12, scarf, 14);
    s.level(2, () => s.frame(stand(0.07, 0.29, 0.15, 0.3, 1, -0.25, 0.12), () => {
      s.box([0, 0, 0], [0.075, 0.18, 0.02], scarf);
      s.box([0, -0.06, 0.001], [0.077, 0.02, 0.022], { color: '#f6ecd4' });
    }));
    s.frame(stand(0, 0.53, 0.04, 0.25), () => {
      s.ball([0, 0, 0], [0.145, 0.14, 0.14], fur, 12, 8);
      eyes(s, 0.02, 0.127, 0.065);
      s.ball([0, -0.025, 0.142], [0.022, 0.016, 0.014], { color: '#d98d8d' }, 7, 5);
      for (const m of [-1, 1]) {
        s.frame(stand(m * 0.06, 0.12, -0.03, 0, 1, -0.12, -m * 0.16), () => {
          s.ball([0, 0.13, 0], [0.042, 0.17, 0.026], fur, 9, 8);
          s.level(2, () => s.ball([0, 0.13, 0.014], [0.024, 0.13, 0.017], { color: '#efb9b4' }, 8, 7));
        });
      }
    });
  });
}

/** In the order of the seasons. */
export const TOYS: readonly ((s: Shaper) => void)[] = [lamb, duck, hedgehog, hare];
