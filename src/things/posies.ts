import type { V3 } from '../lib/matrix.ts';
import { TAU } from '../lib/numbers.ts';
import { DEEP, GOLDEN, GREEN, add, bell, close, facing, leaf, petal, pick, plant, ring, round, stem } from './petals.ts';
import type { Plant } from './petals.ts';
// The small wild flowers: those you have to kneel down for. Real ones are lower than our grass, so they
// grow on stones or where the grass is short, and their heads are drawn large.

// ---- gentian: deep blue trumpets with five points, standing on a cushion of leaves
const TRUMPETS = [['#26348f', '#2f49c4', '#4568ee'], ['#2b3ba0', '#3a57d6', '#5a80f6'], ['#33308f', '#4545c0', '#6366e6']] as const;
export function gentian(p: Plant): void {
  const { s, d, at, tall, k, lone } = p;
  const way = lone ? 0.6 : d.next() * TAU;
  const foot = add(at, [0, tall * 0.12, 0]);
  const m = facing(foot, [Math.sin(way) * 0.45, 1, Math.cos(way) * 0.45], way);
  const long = tall * 0.95;
  const rings = [[0.1, 0], [0.2, 0.36], [0.25, 0.62], [0.32, 0.8]] as const;
  const colors = pick(TRUMPETS, k);
  s.frame(m, () => {
    const shape = rings.map(([r, y]) => [r * long, y * long] as const);
    bell(s, { rings: shape, sides: 10, colors, inside: '#2338a0' });
    const lip = { long: long * 0.36, open: 0.95, curl: 1.5, plain: true, soft: 0.6, out: long * 0.29 } as const;
    s.frame(facing([0, long * 0.78, 0], [0, 1, 0]), () => { // five broad points, and a small one between each two
      ring(s, 5, 0, { ...lip, wide: long * 0.42, tip: 'point', cup: 0.2, colors: [colors[1], colors[2]] });
      ring(s, 5, TAU / 10, { ...lip, long: long * 0.17, wide: long * 0.16, tip: 'point', colors: [colors[1]] });
    });
    ring(s, 5, 0.3, { long: long * 0.36, wide: long * 0.15, open: 0.3, tip: 'point', plain: true, colors: [DEEP], out: long * 0.07 });
  });
  close(p, m, () => { // green spots down the throat, and a pale star in the middle of it
    for (let q = 0; q < 10; q++) {
      s.ball(round(q * TAU / 10, long * (q % 2 ? 0.2 : 0.13), long * 0.635), [long * 0.02, long * 0.01, long * 0.02], plant('#8fc08a'), 5, 2);
    }
    s.ball([0, long * 0.67, 0], [long * 0.05, long * 0.08, long * 0.05], plant('#eef0c8'), 6, 3);
  });
  for (let i = 0; i < 7; i++) {
    const [rise, long] = [d.between(0.25, 0.7), tall * d.between(0.6, 0.8)];
    leaf(s, add(at, [0, 0.002, 0]), way + i * GOLDEN, rise, long, tall * 0.3, pick(['#4f8240', '#5f9448'], i), { tip: 'small' });
  }
}

// ---- edelweiss: an uneven star of white wool round a few yellow buttons
export function edelweiss(p: Plant): void {
  const { s, d, at, tall } = p;
  const way = d.next() * TAU;
  const up = stem(s, at, add(at, round(way, 0.014, tall)), round(way + 2, 0.005), 0.0042, '#b3bf98', 2);
  const m = facing(up(1), round(way, 0.35, 1), way);
  s.frame(m, () => {
    s.ball([0, 0.002, 0], [0.0064, 0.0045, 0.0064], plant('#b3bf98'), 6, 3); // the green cup that holds it all together
    const wool = { tip: 'point', colors: ['#dfe4d2', '#fbfbf3'], cup: 0.25 } as const;
    for (let i = 0; i < 8; i++) {
      petal(s, (i / 8) * TAU + d.between(-0.1, 0.1), { ...wool, long: d.between(0.037, 0.05), wide: 0.023, open: 1.35, curl: 1.75, out: 0.004 });
    }
    for (let i = 0; i < 5; i++) {
      petal(s, ((i + 0.4) / 5) * TAU, { ...wool, long: d.between(0.023, 0.031), wide: 0.016, open: 1.1, curl: 1.45, out: 0.005 });
    }
    for (let i = 0; i < 6; i++) {
      s.ball(round(i * 1.257, i ? 0.0095 : 0, i ? 0.006 : 0.008), [0.0058, 0.0055, 0.0058], plant(i % 2 ? '#e8cd6c' : '#dcb94f'), 6, 3);
    }
  });
  close(p, m, () => { // each button is a head of many tiny flowers
    for (let i = 0; i < 6; i++) {
      const [x, y, z] = round(i * 1.257, i ? 0.0095 : 0, i ? 0.0105 : 0.0125);
      for (let q = 0; q < 5; q++) s.ball(add([x, y, z], round(q * GOLDEN, q * 0.0009)), [0.001, 0.0011, 0.001], plant(q % 2 ? '#a88338' : '#f6e8a4'), 4, 2);
    }
  });
  const grey = ['#a3b48c', '#b3bf98'] as const;
  for (let i = 0; i < 4; i++) leaf(s, up(0.2 + i * 0.16), way + i * GOLDEN, 0.8, 0.032, 0.0085, pick(grey, i), { tip: 'strap', plain: true });
  for (let i = 0; i < 6; i++) {
    leaf(s, add(at, [0, 0.002, 0]), way + 1 + i * GOLDEN, d.between(0.3, 0.8), 0.045, 0.012, pick(grey, i), { tip: 'strap', plain: true });
  }
}

// ---- crocus: a goblet straight out of the ground, with an orange flame inside
const GOBLETS = [['#7d56c4', '#9a78de', '#b699ee'], ['#e6e0f6', '#f5f1fd', '#fffdff'], ['#5f3aa8', '#7a52c6', '#9670dc']] as const;
export function crocus(p: Plant): void {
  const { s, d, at, tall, k } = p;
  const way = d.next() * TAU;
  const colors = pick(GOBLETS, k);
  const top = add(at, round(way, tall * 0.1, tall * 0.36));
  s.tube(at, top, 0.0032, 0.0046, plant('#e9e2f2'), 5, false);
  const m = facing(top, round(way, 0.2, 1), way);
  const open = d.between(0.34, 0.6);
  const goblet = { long: tall * 0.66, wide: tall * 0.34, open: open + 0.12, curl: open * 0.6, tip: 'round', cup: 0.35, soft: 0.6 } as const;
  s.frame(m, () => {
    ring(s, 3, 0, { ...goblet, colors, out: 0.0035 });
    ring(s, 3, TAU / 6, { ...goblet, long: tall * 0.6, open, colors, out: 0.002 });
    s.tube([0, 0, 0], [0, tall * 0.32, 0], 0.0022, 0.0028, plant('#f2a130'), 4, false);
    for (let i = 0; i < 3; i++) s.ball(round(i * TAU / 3, 0.0042, tall * 0.35), [0.0038, 0.0062, 0.0038], plant('#f4781c'), 5, 3);
  });
  close(p, m, () => { // the frill of the flame, and three pale stamens
    for (let i = 0; i < 9; i++) {
      s.ball(round(i * GOLDEN, 0.0066, tall * (0.37 + (i % 3) * 0.015)), [0.0016, 0.0022, 0.0016], plant('#ffa04a'), 4, 2);
    }
    for (let i = 0; i < 3; i++) s.tube(round(i * TAU / 3 + 1, 0.002, 0.014), round(i * TAU / 3 + 1, 0.008, tall * 0.3), 0.0016, 0.0011, plant('#f8dc72'), 4);
  });
  for (let i = 0; i < 5; i++) {
    leaf(s, at, way + i * GOLDEN, d.between(1, 1.3), tall * d.between(0.6, 0.9), 0.0075, i % 2 ? '#4f8240' : GREEN, { tip: 'strap', plain: true });
  }
}

// ---- forget-me-not: sprays of flat blue flowers with a yellow eye, and pink buds still to open
const SKIES = [['#6d9ff0', '#93bdfb'], ['#7fb2f6', '#a8cffd'], ['#7d92ee', '#a3b3fa']] as const;
export function forgetMeNot(p: Plant): void {
  const { s, d, at, tall, k } = p;
  const way = d.next() * TAU;
  const up = stem(s, at, add(at, round(way, 0.02, tall * 0.8)), round(way + 2, 0.007), 0.0036, GREEN, 3);
  const sprays: readonly (readonly [from: number, high: number, many: number])[] = [[1, 0.2, 7], [0.62, 0.2, 5]];
  sprays.forEach(([from, high, many], i) => {
    const [foot, a] = [up(from), way + 1 + i * 2.6];
    const top = add(foot, round(a, i ? 0.045 : 0.012, tall * high));
    s.tube(foot, top, 0.0024, 0.002, plant(GREEN), 3, false);
    for (let q = 0; q < many; q++) {
      const out: V3 = round(q * GOLDEN, Math.sqrt((q + 0.3) / many), 0);
      const bud = q >= many - 1;
      const far = bud ? 0.02 : 0.028;
      const spot = add(top, [out[0] * far, 0.016 - (out[0] ** 2 + out[2] ** 2) * (bud ? 0.016 : 0.024), out[2] * far]);
      s.tube(top, spot, bud ? 0.002 : 0.0011, bud ? 0.002 : 0.0011, plant(GREEN), 3, false);
      if (bud) {
        for (let b = 0; b < 3; b++) s.ball(add(spot, round(b * 2, 0.0028, b * 0.002)), [0.0034, 0.0044, 0.0034], plant('#e58fc2'), 5, 3);
        continue;
      }
      const m = facing(spot, [out[0] * 1.1, 1, out[2] * 1.1], q);
      s.frame(m, () => {
        const colors = q === 3 ? ['#d99ade', '#e9b8ea'] : pick(SKIES, k);
        ring(s, 5, 0, { long: 0.0148, wide: 0.0142, open: 1.3, tip: 'small', plain: true, colors, out: 0.001 });
        s.ball([0, 0.0018, 0], [0.0031, 0.0018, 0.0031], plant('#f7cf3c'), 6, 2);
      });
      close(p, m, () => ring(s, 5, TAU / 10, { long: 0.0058, wide: 0.003, open: 1.2, tip: 'small', plain: true, colors: ['#fffdf2'], out: 0.0012 }));
    }
  });
  for (let i = 0; i < 3; i++) leaf(s, up(0.2 + i * 0.2), way + i * GOLDEN, 0.7, 0.055 - i * 0.008, 0.016, pick([DEEP, GREEN], i));
  for (let i = 0; i < 4; i++) leaf(s, add(at, [0, 0.002, 0]), way + 1 + i * GOLDEN, 0.6, 0.075, 0.022, pick([DEEP, GREEN], i));
}
