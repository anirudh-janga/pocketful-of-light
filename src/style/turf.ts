import * as THREE from 'three';
import { dice } from '../lib/dice.ts';
import { TAU } from '../lib/numbers.ts';
import { TURF_ENDS, TURF_MOST, turfThick } from './shaders/turf.ts';
import type { Field } from './field.ts';
// Lawns and pastures, close by. It works as the meadow does (grass.ts): squares of ground round you
// draw the same clumps, which look up their own height and colour from the land. A square where
// nobody mows or grazes draws nothing.
export const TURF_CELL = 0.5;
/** How many cells to a side each square has: small ones near you, as grass gets thinner so fast there. */
export const TURF_SHARES = [1, 2, 4, 8] as const;
const BLADES = 9; // to a clump
const WIDE = 0.02; // how far from the middle of a clump its blades stand
/** A step that never lands near where it has been, so that however few clumps are drawn, they are spread evenly. */
const EVEN = 0.7548776662466927;
const SPLIT = 0.9; // closer than this many of its own sides, a square is drawn as four
const LONGEST = 0.85; // grass kept no shorter than this is meadow

export class Turf {
  /** how many blades were drawn last time */
  blades = 0;
  private readonly parent: THREE.Object3D;
  private readonly field: Field;
  private readonly materials: readonly THREE.Material[];
  private readonly shapes: readonly THREE.InstancedBufferGeometry[];
  private readonly pool: THREE.Mesh<THREE.InstancedBufferGeometry>[] = [];
  private readonly box = new THREE.Box3();

  /** `materials`: one for each of TURF_SHARES. */
  constructor(parent: THREE.Object3D, field: Field, materials: readonly THREE.Material[]) {
    this.parent = parent;
    this.field = field;
    this.materials = materials;
    const full = TURF_MOST * TURF_CELL * TURF_CELL;
    const all = new Float32Array(full * 4);
    const d = dice(23);
    for (let i = 0; i < full; i++) {
      const stray = 0.9 / Math.sqrt(i + 1); // about as far as they stand apart, or they would show as rows
      const [x, z] = [EVEN, EVEN * EVEN].map((step) => (i * step + 1 + d.between(-0.5, 0.5) * stray) % 1);
      all.set([x, z, (i + 0.5) / full, d.next()], i * 4);
    }
    this.shapes = TURF_SHARES.map((share) => {
      const most = Math.ceil(turfThick(share > 1 ? share * TURF_CELL * SPLIT : 0) * TURF_CELL * TURF_CELL);
      return clump(all.slice(0, most * 4), share * share);
    });
  }

  hide(): void {
    for (const m of this.pool) m.visible = false;
    this.blades = 0;
  }

  update(eye: THREE.Vector3, frustum: THREE.Frustum, density: number): void {
    this.hide();
    const { kept } = this.field;
    if (!kept) return;
    const last = TURF_SHARES.length - 1;
    const size = TURF_CELL * TURF_SHARES[last];
    const [i0, j0] = [Math.floor(eye.x / size), Math.floor(eye.z / size)];
    const around = Math.ceil(TURF_ENDS[1] / size);
    for (let j = j0 - around; j <= j0 + around; j++) {
      for (let i = i0 - around; i <= i0 + around; i++) this.put(eye, frustum, density, i * size, j * size, last);
    }
  }

  private short(x: number, z: number, size: number): boolean {
    for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) if (this.field.kept!(x + (a / 4) * size, z + (b / 4) * size) < LONGEST) return true;
    return false;
  }

  private put(eye: THREE.Vector3, frustum: THREE.Frustum, density: number, x: number, z: number, k: number): void {
    const size = TURF_CELL * TURF_SHARES[k];
    const away = Math.hypot(Math.max(x - eye.x, 0, eye.x - x - size), Math.max(z - eye.z, 0, eye.z - z - size));
    if (away > TURF_ENDS[1] || !this.short(x, z, size)) return;
    const spots = [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]].map(([a, b]) => this.field.at(x + a * size, z + b * size));
    this.box.min.set(x, Math.min(...spots) - size * 0.15, z);
    this.box.max.set(x + size, Math.max(...spots) + 0.1 + size * 0.15, z + size);
    if (!frustum.intersectsBox(this.box)) return;
    if (k && away < size * SPLIT) {
      const half = size / 2;
      for (const [a, b] of [[0, 0], [half, 0], [0, half], [half, half]]) this.put(eye, frustum, density, x + a, z + b, k - 1);
      return;
    }
    const many = Math.ceil(turfThick(away) * density * TURF_CELL * TURF_CELL) * TURF_SHARES[k] ** 2;
    const m = this.square(k);
    m.position.set(x, 0, z);
    m.updateMatrixWorld();
    m.geometry.instanceCount = many;
    this.blades += many * BLADES;
  }

  private square(key: number): THREE.Mesh<THREE.InstancedBufferGeometry> {
    let m = this.pool.find((q) => !q.visible && q.userData.key === key);
    if (!m) {
      const g = new THREE.InstancedBufferGeometry(); // its own count, and all else shared
      g.setIndex(this.shapes[key].index);
      for (const [name, list] of Object.entries(this.shapes[key].attributes)) g.setAttribute(name, list);
      m = new THREE.Mesh(g, this.materials[key]);
      m.frustumCulled = false;
      m.receiveShadow = true;
      m.userData.key = key;
      this.parent.add(m);
      this.pool.push(m);
    }
    m.visible = true;
    return m;
  }
}

/** A few blades close together, each of them one triangle: they are far too fine to see more of. `clumps` says
 *  where each clump stands. On a lawn they stand on their tips, so that the wide end is the cut one. */
function clump(clumps: Float32Array, cells: number): THREE.InstancedBufferGeometry {
  const d = dice(5);
  const [corner, own, index]: number[][] = [[], [], []];
  for (let b = 0; b < BLADES; b++) {
    const [a, r] = [(b / BLADES) * TAU + d.between(-0.4, 0.4), WIDE * Math.sqrt((b + d.next()) / BLADES)];
    const mine = [Math.cos(a) * r, Math.sin(a) * r, a * 2.4, d.next()];
    corner.push(-1, 0, 0, 1, 0, 0, 0, 1, 0);
    own.push(...mine, ...mine, ...mine);
    index.push(b * 3, b * 3 + 1, b * 3 + 2);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(corner, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(corner.length), 3));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(own, 4));
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(clumps, 4, false, cells));
  g.setIndex(index);
  return g;
}
