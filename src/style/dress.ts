import * as THREE from 'three';
import { KIND, LEAF, YEAR, hue, leafUv } from './paint.ts';
import type { Leaf, Paint } from './paint.ts';
import { leafMaterial, leafShadow, solidMaterial, solidShadow } from './surfaces.ts';
// Any shape from Three.js in our style, and leaves to hang on it.
let material: THREE.Material | null = null;
let shadow: THREE.Material | null = null;
let leaf: THREE.Material | null = null;
let leafy: THREE.Material | null = null;

/** `snowy` is whether snow settles on it in winter. */
export function dressed(shape: THREE.BufferGeometry, { color, kind = 'plain' }: Paint, snowy = true): THREE.Mesh {
  const g = shape.clone();
  const n = g.attributes.position.count;
  const each = (size: number, values: readonly number[]): THREE.BufferAttribute =>
    new THREE.BufferAttribute(new Float32Array(n * size).map((_, i) => values[i % size]), size);
  g.setAttribute('color', each(3, hue(color)));
  g.setAttribute('kind', each(1, [KIND[kind]]));
  g.setAttribute('grow', each(4, [0, 0, 0, 1]));
  g.setAttribute('aNow', each(2, [4, snowy ? 1 : 0]));
  const m = new THREE.Mesh(g, (material ??= solidMaterial()));
  m.customDepthMaterial = (shadow ??= solidShadow());
  m.castShadow = m.receiveShadow = true;
  m.layers.enable(1); // it is reflected in water
  return m;
}

/** One drawn card: where, how large, and which way its part of the crown faces. */
export interface Card { at: readonly [number, number, number]; size: number; faces: readonly [number, number, number] }
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const;
/** Boughs that hang, and so lean out from the middle of the crown. */
const HANGS: ReadonlySet<Leaf> = new Set(['maple', 'birch', 'spruce', 'larch']);
/** A crown of leaves, or a bush, or blossom: cards that always turn to you. */
export function foliage(cards: readonly Card[], color: string, picture: Leaf = 'round', year: keyof typeof YEAR = 'turning'): THREE.Mesh {
  const g = new THREE.BufferGeometry();
  const list = (size: number, of: (c: Card, x: number, y: number) => readonly number[]): THREE.BufferAttribute =>
    new THREE.Float32BufferAttribute(cards.flatMap((c) => CORNERS.flatMap(([x, y]) => [...of(c, x, y)])), size);
  g.setAttribute('position', list(3, (c) => c.at));
  g.setAttribute('normal', list(3, (c) => c.faces));
  g.setAttribute('color', list(3, () => hue(color)));
  g.setAttribute('uv', list(2, (_, x, y) => leafUv(LEAF[picture], x, y)));
  g.setAttribute('card', list(4, (c, x, y) => [x * c.size, y * c.size, 1, HANGS.has(picture) ? 1 : 0]));
  g.setAttribute('grow', list(3, () => [1, 1, YEAR[year]]));
  g.setAttribute('aNow', list(2, () => [4, 1]));
  const m = new THREE.Mesh(g, (leaf ??= leafMaterial(true)));
  m.customDepthMaterial = (leafy ??= leafShadow());
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  m.layers.enable(1);
  return m;
}
