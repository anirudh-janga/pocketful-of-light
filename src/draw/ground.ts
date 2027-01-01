import * as THREE from 'three';
import type { Land } from '../map/land.ts';
import { CELL } from '../map/land.ts';
import type { Cover } from '../map/colours.ts';
import { smooth } from '../lib/numbers.ts';
import { groundMaterial, mountainMaterial } from '../style/index.ts';
import type { Field, FieldPictures } from '../style/index.ts';
// The ground you walk on, and the mountains it runs on into.

/** The land as the style wants to know it. */
export const fieldOf = (land: Land): Field => ({
  count: land.count, cell: CELL, start: land.start, wide: land.map.wide, height: land.height,
  at: (x, z) => land.at(x, z), lane: (x, z) => land.gap(land.toLane, x, z), kept: (x, z) => land.cropped(x, z),
});

const TILE = 48; // spots to a side of each piece, so that what is out of view costs nothing

export function groundMesh(land: Land, cover: Cover, pictures: FieldPictures): THREE.Group {
  const n = land.count;
  const position = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      position.set([land.start + i * CELL, land.height[j * n + i], land.start + j * CELL], (j * n + i) * 3);
    }
  }
  const material = groundMaterial(fieldOf(land), pictures);
  const shared = {
    position: new THREE.BufferAttribute(position, 3), normal: new THREE.BufferAttribute(cover.normal, 3),
    color: new THREE.BufferAttribute(cover.ground, 3),
  };
  const group = new THREE.Group();
  for (let b = 0; b < n - 1; b += TILE) {
    for (let a = 0; a < n - 1; a += TILE) group.add(tile(land, shared, a, b, material));
  }
  return group;
}

function tile(land: Land, shared: Record<string, THREE.BufferAttribute>, a: number, b: number, material: THREE.Material): THREE.Mesh {
  const n = land.count;
  const index: number[] = [];
  let low = Infinity;
  let high = -Infinity;
  for (let j = b; j < Math.min(b + TILE, n - 1); j++) {
    for (let i = a; i < Math.min(a + TILE, n - 1); i++) {
      const k = j * n + i;
      index.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
      low = Math.min(low, land.height[k], land.height[k + n + 1]);
      high = Math.max(high, land.height[k], land.height[k + n + 1]);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list] of Object.entries(shared)) g.setAttribute(name, list);
  g.setIndex(index);
  const half = (TILE / 2) * CELL;
  const middle = new THREE.Vector3(land.start + a * CELL + half, (low + high) / 2, land.start + b * CELL + half);
  g.boundingSphere = new THREE.Sphere(middle, Math.hypot(half, half, (high - low) / 2) + 1);
  const m = new THREE.Mesh(g, material);
  m.receiveShadow = m.castShadow = true;
  m.layers.enable(1);
  return m;
}

const ROUND = 760;
const RINGS = 120;
const SLICES = 20; // cut like a cake, so that what is behind you costs nothing
/** The mountains all round: the same land carried on outwards, in rings. */
export function mountainMesh(land: Land): THREE.Group {
  const { map } = land;
  const half = map.wide / 2;
  const position = new Float32Array((RINGS + 1) * ROUND * 3);
  const ice = new Float32Array((RINGS + 1) * ROUND);
  for (let r = 0; r <= RINGS; r++) {
    const k = 0.985 + 2.6 * (r / RINGS) ** 1.35;
    for (let a = 0; a < ROUND; a++) {
      const t = (a / ROUND) * 4;
      const u = (t % 1) * 2 - 1;
      const [ex, ez] = [[u, -1], [1, u], [-u, 1], [-1, -u]][Math.floor(t)];
      const f = 1 - (Math.hypot(1, u) - 1) * 0.6 * smooth(1, 2.2, k); // a square that turns into a ring
      const [x, z] = [ex * half * k * f, ez * half * k * f];
      const i = r * ROUND + a;
      position.set([x, map.terrain(x, z) - (r < 2 ? 0.7 : 0), z], i * 3);
      ice[i] = map.ice(x, z);
    }
  }
  const index: number[] = [];
  for (let a = 0; a < ROUND; a++) {
    for (let r = 0; r < RINGS; r++) {
      const p = r * ROUND + a;
      const q = r * ROUND + ((a + 1) % ROUND);
      index.push(p, q, p + ROUND, q, q + ROUND, p + ROUND);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('ice', new THREE.BufferAttribute(ice, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(ROUND * 40) < 0) { // wound the wrong way
    g.setIndex(index.map((_, i) => index[i - (i % 3) + [0, 2, 1][i % 3]]));
    g.computeVertexNormals();
  }
  const material = mountainMaterial();
  const group = new THREE.Group();
  const all = g.getIndex()!.array;
  const each = all.length / SLICES;
  for (let k = 0; k < SLICES; k++) {
    const slice = new THREE.BufferGeometry();
    for (const [name, list] of Object.entries(g.attributes)) slice.setAttribute(name, list);
    const own = all.slice(k * each, (k + 1) * each);
    slice.setIndex(new THREE.BufferAttribute(own, 1));
    const box = new THREE.Box3();
    const at = new THREE.Vector3();
    for (const i of own) box.expandByPoint(at.fromArray(position, i * 3));
    slice.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(slice, material);
    m.layers.enable(1);
    group.add(m);
  }
  return group;
}
