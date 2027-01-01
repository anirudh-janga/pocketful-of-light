import * as THREE from 'three';
import { dice } from '../lib/dice.ts';
import { TAU } from '../lib/numbers.ts';
import { ALONE, BOUGHS, ink, mark, middles } from './boughs.ts';
import { LEAF, LEAF_AT, SHEET } from './paint.ts';
// One drawn sheet, in shades of grey: a bough of each tree, small round leaves, blossom, and single leaves.
function draw(g: CanvasRenderingContext2D): void {
  const d = dice(71);
  const grey = (a: number, b: number): string => ink(Math.floor(d.between(a, b)) / 255);
  const leaf = (x: number, y: number, l: number, w: number, a: number, color: () => string): void => {
    mark(g, [x, y]);
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = color();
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
      leaf(x, y, d.between(13, 23), d.between(6, 10), d.next() * TAU, () => grey(178, 255));
    }
  });
  square(LEAF.blossom, () => {
    for (let k = 0; k < 34; k++) {
      const [x, y, a] = within(88);
      mark(g, [x, y]);
      const [r, color] = [d.between(9, 13), grey(212, 255)];
      const dot = (px: number, py: number, q: number, fill: string): void => {
        g.fillStyle = fill;
        g.beginPath();
        g.arc(px, py, q, 0, 7);
        g.fill();
      };
      for (let j = 0; j < 5; j++) dot(x + Math.cos(j * 1.257 + a) * r, y + Math.sin(j * 1.257 + a) * r, r * 0.72, color);
      dot(x, y, r * 0.36, ink(0.745));
    }
  });
  square(LEAF.single, () => leaf(64, 64, 50, 26, 0.7, () => ink(1)));
}
/** A canvas the shape of the sheet, `part` as large. */
const canvas = (part: number): CanvasRenderingContext2D => {
  const c = document.createElement('canvas');
  [c.width, c.height] = SHEET.map((v) => v * part);
  const g = c.getContext('2d')!;
  g.scale(part, part);
  return g;
};
let [sheet, flat]: (THREE.Texture | null)[] = [null, null];
export function leafSheet(): THREE.Texture {
  if (sheet) return sheet;
  const g = canvas(1);
  draw(g);
  sheet = new THREE.CanvasTexture(g.canvas);
  sheet.premultiplyAlpha = true; // so that no dark from between the leaves comes into them from afar
  sheet.anisotropy = 4;
  return sheet;
}
/** The same leaves, each in one flat colour: red and green say where on the sheet its middle lies, from the left and from the top. */
export function leafMiddles(): THREE.Texture {
  if (flat) return flat;
  const g = canvas(0.5);
  middles(g, () => draw(g));
  flat = new THREE.CanvasTexture(g.canvas);
  flat.generateMipmaps = false; // only read from close by
  flat.minFilter = flat.magFilter = THREE.NearestFilter; // halfway between two middles there is no leaf
  return flat;
}
