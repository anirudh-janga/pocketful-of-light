import * as THREE from 'three';
import type { Leaves, Level, Solid } from '../core/shape.ts';
import { METRES } from '../core/thing.ts';
import type { Pose, Thing } from '../core/thing.ts';
import type { Made } from '../detail/maker.ts';
import type { Store } from '../detail/store.ts';
import { detailOf, levelFor } from '../detail/sizer.ts';
import type { Mat4 } from '../lib/matrix.ts';
import { smooth } from '../lib/numbers.ts';
import { stand, times } from '../lib/matrix.ts';
import { closeBy, leafMaterial, leafShadow, shadesNear, solidMaterial, solidShadow } from '../style/index.ts';
// Draws every thing there is, however many. All that share a shape are drawn together, in
// up to four groups by how much detail they need just now.

/** One thing to be drawn. The crowd reads `at` and `pose` afresh every frame. */
export interface Drawn { thing: Thing; look: number; seed: number; at: Mat4; pose: Pose | null
  /** how much of it there is just now, 0 to 1. Without it, all */
  about?: number }

const SHADOW = 46; // things this near may throw a shadow into view, wherever you look
const LEAST = 1.6; // smaller than this many dots, it is not drawn
const RISE = [7, 17] as const; // dots
const NOTICED = 60; // dots
const BLOOMS = 'Flowers';

class Batch {
  readonly mesh: THREE.InstancedMesh;
  private now: THREE.InstancedBufferAttribute;
  private room = 16;
  count = 0;
  /** the first so many are near enough for the fine picture of the shadows */
  near = 0;
  constructor(geometry: THREE.BufferGeometry, material: THREE.Material, shadow: THREE.Material, tall: boolean, scene: THREE.Object3D) {
    this.mesh = new THREE.InstancedMesh(geometry, material, this.room);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = shadow;
    this.mesh.onBeforeShadow = (_r, _o, _c, from) => { this.mesh.count = closeBy(from) ? this.near : tall ? this.count : 0; };
    this.mesh.onAfterShadow = () => { this.mesh.count = this.count; };
    if (tall) this.mesh.layers.enable(1); // it is reflected in water
    this.now = new THREE.InstancedBufferAttribute(new Float32Array(this.room * 2), 2);
    geometry.setAttribute('aNow', this.now);
    scene.add(this.mesh);
  }
  add(m: Mat4, detail: number, snow: number, near: boolean): void {
    if (this.count === this.room) this.grow();
    const all = this.mesh.instanceMatrix.array as Float32Array;
    const now = this.now.array as Float32Array;
    let at = this.count++;
    if (near) { // the first of the far ones makes room for it
      const first = this.near++;
      all.copyWithin(at * 16, first * 16, first * 16 + 16);
      now.copyWithin(at * 2, first * 2, first * 2 + 2);
      at = first;
    }
    all.set(m, at * 16);
    now[at * 2] = detail;
    now[at * 2 + 1] = snow;
  }
  private grow(): void {
    this.room *= 2;
    const [m, n] = [new Float32Array(this.room * 16), new Float32Array(this.room * 2)];
    m.set(this.mesh.instanceMatrix.array);
    n.set(this.now.array as Float32Array);
    this.mesh.dispose();
    this.mesh.instanceMatrix = new THREE.InstancedBufferAttribute(m, 16);
    this.now = new THREE.InstancedBufferAttribute(n, 2);
    for (const a of [this.mesh.instanceMatrix, this.now]) a.setUsage(THREE.DynamicDrawUsage);
    this.mesh.geometry.dispose();
    this.mesh.geometry.setAttribute('aNow', this.now);
  }
  done(): void {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    if (!this.count) return;
    this.mesh.instanceMatrix.clearUpdateRanges();
    this.mesh.instanceMatrix.addUpdateRange(0, this.count * 16);
    this.now.clearUpdateRanges();
    this.now.addUpdateRange(0, this.count * 2);
    this.mesh.instanceMatrix.needsUpdate = this.now.needsUpdate = true;
  }
  drop(): void {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.mesh.geometry.dispose();
  }
}

/** All that is drawn from one shape: one look of one thing. */
class Family {
  level = 0;
  /** how far its finer levels have come in, so that one made late still grows gently */
  grown = 1;
  parts = new Map<string, (Batch | null)[][]>();
  /** it throws a shadow from afar and shows in the water. Flowers are too small and too many: theirs are only drawn near you */
  readonly tall: boolean;
  constructor(tall: boolean) {
    this.tall = tall;
  }
}

const attributes = (s: Solid | Leaves): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry();
  const size = { position: 3, normal: 3, color: 3, uv: 2, card: 3, kind: 1 } as Record<string, number>;
  for (const [name, list] of Object.entries(s)) {
    if (!(list instanceof Float32Array)) continue;
    g.setAttribute(name, new THREE.BufferAttribute(list, name === 'grow' ? ('card' in s ? 3 : 4) : size[name]));
  }
  return g;
};
/** The same lists of corners, drawn only as far as one level. */
function upTo(all: THREE.BufferGeometry, count: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(all.attributes)) g.setAttribute(name, a);
  g.setDrawRange(0, count);
  return g;
}

export class Crowd {
  readonly group = new THREE.Group();
  /** above 1 on a strong machine: finer detail from further off */
  sharp = 1;
  /** a fixed amount of detail, for looking at one thing in the catalogue */
  fixed: number | null = null;
  /** how many corners were drawn last time */
  corners = 0;
  /** the things large enough to be noticed in the last frame */
  readonly seen = new Set<string>();
  private readonly store: Store;
  private readonly families = new Map<string, Family>();
  private readonly solid = solidMaterial();
  private readonly leaf = leafMaterial();
  private readonly shadows = { solid: solidShadow(), leaves: leafShadow() };
  private readonly rooms = new Map<string, THREE.Material>();
  private readonly ball = new THREE.Sphere();
  private readonly view = new THREE.Frustum();
  private readonly m = new THREE.Matrix4();
  private readonly arrived: Made[] = [];
  private readonly hear = (made: Made): void => {
    if (this.families.has(made.key)) this.arrived.push(made); // not what others asked for
  };

  constructor(store: Store) {
    this.store = store;
    store.onMade(this.hear);
  }

  /** Lets go of all it holds. */
  forget(): void {
    for (const f of this.families.values()) for (const kinds of f.parts.values()) for (const b of kinds.flat()) b?.drop();
    this.families.clear();
    this.arrived.length = 0;
    this.store.hush(this.hear);
  }

  private family(key: string, tall: boolean): Family {
    let f = this.families.get(key);
    if (!f) {
      this.families.set(key, (f = new Family(tall)));
      const made = this.store.made(key);
      if (made) this.arrived.push(made);
    }
    return f;
  }

  /** Shapes that have been made and are not yet taken in. */
  get waiting(): number {
    return this.arrived.length;
  }

  /** Takes in shapes that have been made: a few at a time while you watch, or all when nobody does. */
  welcome(most = Infinity): void {
    for (const made of this.arrived.splice(0, most)) {
      const f = this.families.get(made.key);
      if (!f) continue;
      if (made.level <= f.level) continue;
      if (f.level === 0) f.grown = made.level; // the first time there is nothing to grow from
      f.level = made.level;
      const thing = made.key.slice(0, made.key.indexOf('|'));
      for (const [name, shape] of Object.entries(made.parts)) {
        for (const old of f.parts.get(name)?.flat() ?? []) old?.drop();
        f.parts.set(name, (['solid', 'leaves'] as const).map((kind) => {
          const s = shape[kind];
          if (!s) return [];
          const all = attributes(s);
          const material = kind === 'leaves' ? this.leaf : (this.rooms.get(thing) ?? this.solid);
          return Array.from({ length: made.level }, (_, l) => (s.upTo[l]
            ? new Batch(upTo(all, s.upTo[l]), material, this.shadows[kind], f.tall, this.group) : null));
        }));
      }
    }
  }

  /** `screen`: how many dots from top to bottom. */
  draw(list: Iterable<Drawn>, cam: THREE.PerspectiveCamera, screen: number, dt: number): void {
    this.welcome(this.fixed === null ? 3 : 99);
    for (const f of this.families.values()) {
      f.grown = Math.min(f.level, f.grown + dt * 1.4);
      for (const kinds of f.parts.values()) for (const l of kinds) for (const b of l) if (b) b.count = b.near = 0;
    }
    this.view.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const lens = (screen * cam.projectionMatrix.elements[5]) / 2;
    const eye = cam.position;
    this.seen.clear();
    for (const d of list) this.one(d, eye, lens);
    this.corners = 0;
    for (const f of this.families.values()) {
      for (const kinds of f.parts.values()) {
        for (const l of kinds) {
          for (const b of l) {
            b?.done();
            if (b) this.corners += b.count * b.mesh.geometry.drawRange.count;
          }
        }
      }
    }
  }

  private one(d: Drawn, eye: THREE.Vector3, lens: number): void {
    const { thing } = d;
    let { at } = d;
    const scale = Math.hypot(at[0], at[1], at[2]);
    const { long = 0, wide = 0, high = 0 } = thing.size;
    const size = (Math.max(long, wide, high) / METRES) * scale;
    const gap = Math.max(0.2, Math.hypot(at[12] - eye.x, at[13] - eye.y, at[14] - eye.z) - size * 0.45);
    const dots = (size * lens) / gap;
    if (dots < LEAST) return;
    const blooms = thing.group === BLOOMS;
    // from further off the ground is painted with flowers; nearer, they rise out of the grass
    const risen = blooms && this.fixed === null ? smooth(RISE[0], RISE[1], dots * this.sharp) : 1;
    const there = risen * (d.about ?? 1); // whatever comes and goes with the year grows and shrinks as it does
    if (there <= 0) return;
    this.ball.center.set(at[12], at[13] + size * 0.4, at[14]);
    this.ball.radius = size * 0.85;
    const inView = this.view.intersectsSphere(this.ball);
    const near = shadesNear(at[12], at[13], at[14], size);
    if ((blooms ? !near : gap > SHADOW) && !inView) return;
    if (inView && dots > NOTICED) this.seen.add(thing.id);
    if (thing.room && !this.rooms.has(thing.id)) this.rooms.set(thing.id, solidMaterial(thing.room));
    if (there < 1) at = times(at, stand(0, 0, 0, 0, Math.max(0.02, there)));
    const want = this.fixed ?? detailOf(dots, this.sharp);
    const key = this.store.ask(thing.id, d.look, d.seed, levelFor(want, this.fixed === null ? 0.5 : 0), gap);
    const f = this.family(key, !blooms);
    if (!f.level) return;
    const detail = Math.min(want, f.grown);
    const l = Math.min(levelFor(detail), f.level) as Level;
    const snow = thing.where ? 0 : 1; // what moves about shakes it off
    for (const [name, kinds] of f.parts) {
      const spots = d.pose?.[name];
      for (const batches of kinds) {
        const b = batches[l - 1];
        if (!b) continue;
        if (!d.pose) b.add(at, detail, snow, near);
        else for (const p of spots ?? []) b.add(times(at, p), detail, snow, near);
      }
    }
  }
}
