import * as THREE from 'three';
import { dice } from '../lib/dice.ts';
import { TAU } from '../lib/numbers.ts';
import { LEAF_DOTS, LEAF_STRIP } from './paint.ts';
// One drawn sheet: round leaves, needles, hanging strands and blossom, in shades of grey.
const T = LEAF_DOTS;
let sheet: THREE.Texture | null = null;
export function leafSheet(): THREE.Texture {
  if (sheet) return sheet;
  const c = document.createElement('canvas');
  c.width = T * 4;
  c.height = T + LEAF_STRIP;
  const g = c.getContext('2d')!;
  const d = dice(71);
  const grey = (a: number, b: number): string => {
    const v = Math.floor(d.between(a, b));
    return `rgb(${v},${v},${v})`;
  };
  const leaf = (x: number, y: number, l: number, w: number, a: number, color: string): void => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-l, 0);
    g.quadraticCurveTo(0, -w * 1.5, l, 0);
    g.quadraticCurveTo(0, w * 1.5, -l, 0);
    g.fill();
    g.restore();
  };
  const within = (r: number): [number, number, number] => {
    const [q, a] = [Math.sqrt(d.next()) * r, d.next() * TAU];
    return [128 + Math.cos(a) * q, 128 + Math.sin(a) * q, a];
  };
  for (let k = 0; k < 120; k++) {
    const [x, y] = within(92);
    leaf(x, y, d.between(13, 23), d.between(6, 10), d.next() * TAU, grey(178, 255));
  }
  for (let k = 0; k < 26; k++) { // a spray of spruce twigs
    const [a, r, long] = [k * 2.4, Math.sqrt(k / 26) * 62, d.between(42, 62)];
    g.save();
    g.translate(T + 128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    g.rotate(a + d.between(-0.5, 0.5));
    g.lineCap = 'round';
    g.strokeStyle = grey(170, 255);
    g.lineWidth = 2.6;
    for (let q = -long * 0.5; q < long * 0.6; q += 3.4) {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(q, 0);
        g.lineTo(q + 9, s * (12 * (1 - (q + long * 0.5) / (long * 1.25)) + 3));
        g.stroke();
      }
    }
    g.restore();
  }
  for (let k = 0; k < 11; k++) {
    const [x, end, bend] = [2 * T + d.between(34, 222), d.between(170, 250), d.between(-14, 14)];
    for (let y = 4; y < end; y += 9) {
      const px = x + bend * (y / end) ** 2;
      for (const s of [-1, 1]) leaf(px + s * 8, y + 6, 12, 4.5, Math.PI / 2 - s * 0.45, grey(180, 255));
    }
  }
  for (let k = 0; k < 34; k++) {
    const [x, y, a] = within(88);
    const [r, color] = [d.between(9, 13), grey(212, 255)];
    const dot = (px: number, py: number, q: number, fill: string): void => {
      g.fillStyle = fill;
      g.beginPath();
      g.arc(3 * T + px, py, q, 0, 7);
      g.fill();
    };
    for (let j = 0; j < 5; j++) dot(x + Math.cos(j * 1.257 + a) * r, y + Math.sin(j * 1.257 + a) * r, r * 0.72, color);
    dot(x, y, r * 0.36, 'rgb(190,190,190)');
  }
  g.fillStyle = '#fff';
  g.fillRect(0, T + 4, T * 4 - LEAF_STRIP, 60);
  leaf(T * 4 - LEAF_STRIP / 2, T + LEAF_STRIP / 2, 25, 13, 0.7, '#fff');
  sheet = new THREE.CanvasTexture(c);
  sheet.anisotropy = 4;
  return sheet;
}
