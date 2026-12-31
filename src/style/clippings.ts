import * as THREE from 'three';
import { dice } from '../lib/dice.ts';
import { TAU } from '../lib/numbers.ts';
// A mown lawn seen from above, painted once when the game starts: thousands of short cropped blades that
// lie every way, dark and deep first, light and high last. It wraps round at its edges, and how light it is
// comes to a half over the whole of it, so that far off, where the blades run together, the land keeps its colour.
/** Dots to a side. */
const SIDE = 1024;
const BLADES = 15000;
const [LONG, WIDE] = [[22, 54], 2.6] as const; // in dots; the width is to either side

/** How many dots the brush moves on between two touches. */
const STEP = 2;
const DARKEST = 0.46;

/** How light each dot is, from 0 to 1. */
export function lawnDots(): Float32Array {
  const dots = new Float32Array(SIDE * SIDE).fill(0.3);
  const d = dice(41);
  for (let i = 0; i < BLADES; i++) {
    const high = i / BLADES;
    let [x, y, turn] = [d.next() * SIDE, d.next() * SIDE, d.next() * TAU];
    const long = d.between(...LONG);
    const wide = WIDE * d.between(0.8, 1.2);
    const [bend, own] = [d.between(-1.1, 1.1) / long, d.between(-0.13, 0.13)];
    for (let s = 0; s < long; s += STEP) {
      const along = s / long;
      paint(dots, x, y, wide * Math.min(1, 0.55 + along), 0.3 + 0.24 * high + 0.3 * along * (0.4 + high) + own);
      turn += bend * STEP;
      x += Math.cos(turn) * STEP;
      y += Math.sin(turn) * STEP;
    }
  }
  for (let i = 0; i < dots.length; i++) dots[i] = Math.max(dots[i], DARKEST + (dots[i] - DARKEST) * 0.4); // or gaps look like holes in a net
  const mean = dots.reduce((sum, v) => sum + v, 0) / dots.length;
  return dots.map((v) => Math.min(1, Math.max(0, v - mean + 0.5)));
}

/** One round touch of the brush, soft at its rim. */
function paint(dots: Float32Array, x: number, y: number, wide: number, tone: number): void {
  const reach = wide + 0.5;
  for (let b = Math.ceil(y - reach); b <= y + reach; b++) {
    const row = (b & (SIDE - 1)) * SIDE; // SIDE is a power of two, so this wraps round
    for (let a = Math.ceil(x - reach); a <= x + reach; a++) {
      const far = (a - x) * (a - x) + (b - y) * (b - y);
      if (far >= reach * reach) continue;
      const at = row + (a & (SIDE - 1));
      dots[at] += (tone - dots[at]) * Math.min(1, reach - Math.sqrt(far));
    }
  }
}

let made: THREE.DataTexture | null = null;
export function clippings(): THREE.DataTexture {
  if (made) return made;
  made = new THREE.DataTexture(Uint8Array.from(lawnDots(), (v) => Math.round(v * 255)), SIDE, SIDE, THREE.RedFormat);
  made.wrapS = made.wrapT = THREE.RepeatWrapping;
  made.magFilter = THREE.LinearFilter;
  made.minFilter = THREE.LinearMipmapLinearFilter;
  made.generateMipmaps = true;
  made.anisotropy = 4;
  made.needsUpdate = true;
  return made;
}
