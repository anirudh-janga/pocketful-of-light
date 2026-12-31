import * as THREE from 'three';
import { dice } from '../lib/dice.ts';
import { TAU } from '../lib/numbers.ts';
import { ALONE, BOUGHS } from './boughs.ts';
import { LEAF, LEAF_AT, SHEET } from './paint.ts';
// One drawn sheet, in shades of grey: a bough of each tree, small round leaves, blossom, and single leaves.
let sheet: THREE.Texture | null = null;
export function leafSheet(): THREE.Texture {
  if (sheet) return sheet;
  const c = document.createElement('canvas');
  [c.width, c.height] = SHEET;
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
  /** Draws in the square kept for one picture, and never outside it. */
  const square = (tile: number, draw: () => void): void => {
    const [x, y, size] = LEAF_AT[tile];
    g.save();
    g.beginPath();
    g.rect(x + 2, y + 2, size - 4, size - 4);
    g.clip();
    g.translate(x, y);
    draw();
    g.restore();
  };
  BOUGHS.forEach((bough, k) => square(LEAF.maple + k, () => bough(g, d)));
  ALONE.forEach((one, k) => square(LEAF.mapleLeaf + k, () => one(g)));
  square(LEAF.round, () => {
    for (let k = 0; k < 120; k++) {
      const [x, y] = within(92);
      leaf(x, y, d.between(13, 23), d.between(6, 10), d.next() * TAU, grey(178, 255));
    }
  });
  square(LEAF.blossom, () => {
    for (let k = 0; k < 34; k++) {
      const [x, y, a] = within(88);
      const [r, color] = [d.between(9, 13), grey(212, 255)];
      const dot = (px: number, py: number, q: number, fill: string): void => {
        g.fillStyle = fill;
        g.beginPath();
        g.arc(px, py, q, 0, 7);
        g.fill();
      };
      for (let j = 0; j < 5; j++) dot(x + Math.cos(j * 1.257 + a) * r, y + Math.sin(j * 1.257 + a) * r, r * 0.72, color);
      dot(x, y, r * 0.36, 'rgb(190,190,190)');
    }
  });
  square(LEAF.single, () => leaf(64, 64, 50, 26, 0.7, '#fff'));
  sheet = new THREE.CanvasTexture(c);
  sheet.premultiplyAlpha = true; // so that no dark from between the leaves comes into them from afar
  sheet.anisotropy = 4;
  return sheet;
}
