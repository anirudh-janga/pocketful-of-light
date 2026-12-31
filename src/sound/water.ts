import { clamp } from '../lib/numbers.ts';
// Running water, as it is heard: how much of it reaches you, and from where. Numbers only.
// Every bit of a stream is a small voice of its own. All of them are added up, so nothing jumps when
// another bend becomes the nearest, and water on both sides of you is heard on both sides.
interface Spot { x: number; y: number; z: number; half: number }
/** One bit of stream: where it is, and how much it babbles. */
export interface Voice { x: number; y: number; z: number; loud: number }
/** `loud` from 0 to 1. `x` and `z` point to where it comes from, and are short when it is all around you. */
export interface Water { loud: number; x: number; z: number }

const EACH = 4; // spots that share a voice: about 3 units of stream, 10 metres
const NEAREST = 1.5; // units: nobody hears water from nearer than their own ears
const LOST = 12; // units over which air and grass take most of it away
const BANK = 2; // what all of a quick, broad stream comes to when you stand on its bank

/** Steep water babbles and flat water only murmurs. Under the lake it is silent. */
export function voices(streams: readonly { spots: readonly Spot[] }[], lake: (x: number, z: number) => number): Voice[] {
  const all: Voice[] = [];
  for (const { spots } of streams) {
    for (let i = 0; i + EACH < spots.length; i += EACH) {
      const [a, m, b] = [spots[i], spots[i + EACH / 2], spots[i + EACH]];
      if (lake(m.x, m.z) < 0) continue;
      const long = Math.hypot(b.x - a.x, b.z - a.z);
      const steep = clamp((a.y - b.y) / long / 0.1);
      all.push({ x: m.x, y: m.y, z: m.z, loud: long * m.half * (0.3 + 0.7 * steep) });
    }
  }
  return all;
}

export function waterAt(all: readonly Voice[], x: number, y: number, z: number): Water {
  let [sum, east, south] = [0, 0, 0];
  for (const v of all) {
    const [dx, dz] = [v.x - x, v.z - z];
    const far = Math.hypot(dx, v.y - y, dz);
    const power = (v.loud * Math.exp(-far / LOST)) / Math.max(far, NEAREST) ** 2;
    sum += power;
    const flat = Math.max(Math.hypot(dx, dz), NEAREST);
    east += (power * dx) / flat;
    south += (power * dz) / flat;
  }
  return { loud: Math.min(1, Math.sqrt(sum / BANK)), x: sum ? east / sum : 0, z: sum ? south / sum : 0 };
}

/** Where the lake lies: straight down to the shore, and wide on every side once you stand there. */
export function lakeAt(lake: (x: number, z: number) => number, x: number, z: number): { x: number; z: number } {
  const [east, south] = [lake(x + 1, z) - lake(x - 1, z), lake(x, z + 1) - lake(x, z - 1)];
  const narrow = clamp(0.4 + lake(x, z) / 20) / (Math.hypot(east, south) || 1);
  return { x: -east * narrow, z: -south * narrow };
}

/** For one who looks towards `ahead`: how far to the right a sound is, from -1 to 1, and how far behind. */
export function side(from: { x: number; z: number }, ahead: readonly [x: number, z: number]): { right: number; behind: number } {
  const long = Math.hypot(...ahead) || 1;
  const [x, z] = [ahead[0] / long, ahead[1] / long];
  return { right: clamp(from.z * x - from.x * z, -1, 1), behind: clamp(-(from.x * x + from.z * z)) };
}
