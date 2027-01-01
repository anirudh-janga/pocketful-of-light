import * as THREE from 'three';
import type { Leaves, Level, Solid } from '../core/shape.ts';
import { METRES } from '../core/thing.ts';
import type { Pose, Rooms, Thing } from '../core/thing.ts';
import type { Made } from '../detail/maker.ts';
import type { Store } from '../detail/store.ts';
import { detailOf, levelFor } from '../detail/sizer.ts';
import type { Mat4 } from '../lib/matrix.ts';
import { smooth } from '../lib/numbers.ts';
import { ROOMS } from '../style/paint.ts';
import { stand, times } from '../lib/matrix.ts';
import { closeBy, leafMaterial, leafShadow, shadesNear, solidMaterial, solidShadow, underWater } from '../style/index.ts';
// Draws every thing there is, however many. All that share a shape are drawn together, in
// up to four groups by how much detail they need just now.

/** One thing to be drawn. The crowd reads `at` and `pose` afresh every frame. */
export interface Drawn { thing: Thing; look: number; seed: number; at: Mat4; pose: Pose | null
  /** how much of it there is just now, 0 to 1. Without it, all */
  about?: number
  /** for a home: which of its rooms have a lamp lit. The crowd turns each up or down in its own time */
  lights?: Rooms }

const SHADOW = 46; // things this near may throw a shadow into view, wherever you look
const FINE = 32; // steps between two levels of detail, so that not every step you take changes everything
const LEAST = 1.6; // smaller than this many dots, it is not drawn
const RISE = [7, 17] as const; // dots
const NOTICED = 60; // dots
const LOAD = 0.8e6; // bytes of a new shape sent in one frame, so that no frame has to wait for all of it
const BLOOMS = 'Flowers';
const LIT = 1.4; // seconds to turn a lamp up or down
/** Lamps on their way to where they should be, a little nearer; and there already if time stands still. */
export const turnedUp = (now: Rooms, want: Rooms, dt: number): Rooms => (dt === 0 ? want :
  now.map((v, k) => v + Math.max(-dt / LIT, Math.min(dt / LIT, want[k] - v))) as unknown as Rooms);

/** Some of one shape that are drawn: where each stands, and its detail and snow. */
class Row {
  private readonly at: Mat4[] = [];
  private readonly now: number[] = [];
  private readonly lit: (Rooms | undefined)[] = [];
  many = 0;
  add(m: Mat4, detail: number, snow: number, lit?: Rooms): void {
    const k = this.many++;
    this.at[k] = m;
    this.now[k * 2] = detail;
    this.now[k * 2 + 1] = snow;
    this.lit[k] = lit;
  }
  /** Writes itself into the lists for the graphics chip, and says which of the two it changed. */
  write(all: Float32Array, now: Float32Array, from: number, lit?: Float32Array): { moved: boolean; grew: boolean; shone: boolean } {
    let [moved, grew, shone] = [false, false, false];
    for (let k = 0; k < this.many; k++) {
      const m = this.at[k];
      const a = (from + k) * 16;
      for (let i = 0; i < 16; i++) {
        const v = Math.fround(m[i]);
        if (all[a + i] === v) continue;
        all[a + i] = v;
        moved = true;
      }
      for (let i = 0; i < 2; i++) {
        const v = Math.fround(this.now[k * 2 + i]);
        if (now[(from + k) * 2 + i] === v) continue;
        now[(from + k) * 2 + i] = v;
        grew = true;
      }
      for (let i = 0; lit && i < ROOMS; i++) {
        const v = Math.fround(this.lit[k]?.[i] ?? 0);
        if (lit[(from + k) * ROOMS + i] === v) continue;
        lit[(from + k) * ROOMS + i] = v;
        shone = true;
      }
    }
    return { moved, grew, shone };
  }
}

/** Who is drawn, in the order they are kept: each picture draws the first so many, and no more than it shows.
 * near: whoever throws a shadow into the fine picture. seen: the others in view. wet: only the lake shows them. round: only for the wide shadows. */
type Place = 'near' | 'seen' | 'wet' | 'round';

class Batch {
  readonly mesh: THREE.InstancedMesh;
  private now: THREE.InstancedBufferAttribute;
  /** only homes have rooms to light */
  private lit: THREE.InstancedBufferAttribute | null = null;
  private room = 16;
  private readonly rows: Record<Place, Row> = { near: new Row(), seen: new Row(), wet: new Row(), round: new Row() };
  /** how large the largest of them looks, in dots, and the largest that shows in the lake */
  private large = 0;
  private wet = 0;
  /** all its corners */
  private readonly corners: number;
  private readonly far: () => { rough: boolean; speck: number };
  /** `upTo`: how many of its corners belong to the first so many levels. `far` says how much is enough for shadows and the lake. */
  constructor(geometry: THREE.BufferGeometry, material: THREE.Material, shadow: THREE.Material, tall: boolean, scene: THREE.Object3D,
    upTo: readonly number[], far: () => { rough: boolean; speck: number }, homes: boolean) {
    this.corners = geometry.drawRange.count;
    this.far = far;
    this.mesh = new THREE.InstancedMesh(geometry, material, this.room);
    const { mesh, rows } = this;
    mesh.frustumCulled = false;
    mesh.boundingSphere = new THREE.Sphere(); // or three goes over every corner to find it, all in one frame
    mesh.matrixAutoUpdate = false; // it stands where the world begins, and never moves
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.customDepthMaterial = shadow;
    const show = (many: number, finest = 4): void => {
      mesh.count = many;
      const most = finest + (far().rough ? 0 : 1);
      geometry.drawRange.count = most < 4 ? Math.min(upTo[Math.min(most, upTo.length) - 1], this.corners) : this.corners;
    };
    const whole = (): void => show(this.count);
    mesh.onBeforeShadow = (_r, _o, _c, from) => (closeBy(from) ? show(rows.near.many, 3) : show(tall && this.large > FAINT ? this.count : 0, 2));
    mesh.onAfterShadow = whole;
    mesh.onBeforeRender = (_r, _s, from) => (underWater(from) ? show(this.mirrored, far().rough ? 2 : 1)
      : show(rows.near.many + rows.seen.many));
    mesh.onAfterRender = whole;
    if (tall) mesh.layers.enable(1); // it is reflected in water
    this.now = new THREE.InstancedBufferAttribute(new Float32Array(this.room * 2), 2);
    geometry.setAttribute('aNow', this.now);
    if (homes) geometry.setAttribute('aLit', (this.lit = new THREE.InstancedBufferAttribute(new Float32Array(this.room * ROOMS), ROOMS)));
    scene.add(mesh);
  }
  get count(): number {
    return this.rows.near.many + this.rows.seen.many + this.rows.wet.many + this.rows.round.many;
  }
  /** How many of them go into the lake's picture. */
  private get mirrored(): number {
    const { near, seen, wet } = this.rows;
    return this.wet > this.far().speck ? near.many + seen.many + wet.many : 0;
  }
  /** How many corners the view itself has of it. */
  get drawn(): number {
    return (this.rows.near.many + this.rows.seen.many) * this.corners;
  }
  clear(): void {
    this.rows.near.many = this.rows.seen.many = this.rows.wet.many = this.rows.round.many = this.large = this.wet = 0;
  }
  /** `dots`: how large it looks. `wet`: whether it shows in the lake. */
  add(m: Mat4, detail: number, snow: number, place: Place, dots: number, wet: boolean, lit?: Rooms): void {
    this.rows[place].add(m, detail, snow, lit);
    this.large = Math.max(this.large, dots);
    if (wet) this.wet = Math.max(this.wet, dots);
  }
  private grow(): void {
    while (this.room < this.count) this.room *= 2;
    this.mesh.dispose();
    this.mesh.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(this.room * 16), 16);
    this.now = new THREE.InstancedBufferAttribute(new Float32Array(this.room * 2), 2);
    if (this.lit) this.lit = new THREE.InstancedBufferAttribute(new Float32Array(this.room * ROOMS), ROOMS);
    for (const a of [this.mesh.instanceMatrix, this.now, this.lit]) a?.setUsage(THREE.DynamicDrawUsage);
    this.mesh.geometry.dispose();
    this.mesh.geometry.setAttribute('aNow', this.now);
    if (this.lit) this.mesh.geometry.setAttribute('aLit', this.lit);
  }
  /** When all have been added. Only what has changed is sent to the graphics chip: most things stand still. */
  done(): void {
    const { count, mesh, rows } = this;
    mesh.count = count;
    mesh.visible = count > 0;
    if (!count) return;
    if (count > this.room) this.grow();
    let [from, moved, grew, shone] = [0, false, false, false];
    for (const row of [rows.near, rows.seen, rows.wet, rows.round]) {
      const changed = row.write(mesh.instanceMatrix.array as Float32Array, this.now.array as Float32Array, from,
        this.lit?.array as Float32Array | undefined);
      moved ||= changed.moved;
      grew ||= changed.grew;
      shone ||= changed.shone;
      from += row.many;
    }
    for (const [a, changed] of [[mesh.instanceMatrix, moved], [this.now, grew], [this.lit, shone]] as const) {
      if (!a || !changed) continue;
      a.clearUpdateRanges();
      a.addUpdateRange(0, count * a.itemSize);
      a.needsUpdate = true;
    }
  }
  drop(): void {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.mesh.geometry.dispose();
  }
}

const FAINT = 4; // dots: whatever looks smaller throws a shadow that nobody can see
const RIPPLES = 2; // units: so far beyond the shore counts as lake, as ripples draw out what they mirror
/** Exported for its test: whether the light from a thing can reach your eye by way of the lake, or meets only land there. */
export function onLake(eye: THREE.Vector3, { center, radius }: THREE.Sphere, lake: THREE.Box3): boolean {
  const high = eye.y - lake.max.y;
  const [top, foot] = [center.y + radius, center.y - radius].map((y) => high / (high + Math.max(0, y - lake.max.y)));
  // from its top to its foot, it is mirrored along this line on the water
  let [from, to] = [top, foot];
  for (const k of ['x', 'z'] as const) {
    const way = center[k] - eye[k];
    const spare = radius + RIPPLES;
    const [a, b] = [lake.min[k] - spare - eye[k], lake.max[k] + spare - eye[k]];
    if (Math.abs(way) < 1e-6) {
      if (a > 0 || b < 0) return false;
      continue;
    }
    from = Math.max(from, Math.min(a / way, b / way));
    to = Math.min(to, Math.max(a / way, b / way));
  }
  return from <= to;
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
  const size = { position: 3, normal: 3, color: 3, uv: 2, card: 4, kind: 1 } as Record<string, number>;
  for (const [name, list] of Object.entries(s)) {
    if (!(list instanceof Float32Array)) continue;
    g.setAttribute(name, new THREE.BufferAttribute(list, name === 'grow' ? ('card' in s ? 3 : 4) : size[name]));
  }
  return g;
};
/** The lists of corners of a shape that has been made, for each of its parts. */
type Ready = Map<Solid | Leaves, THREE.BufferGeometry>;
const readied = (made: Made): Ready => new Map(Object.values(made.parts)
  .flatMap(({ solid, leaves }) => [solid, leaves].filter((s) => !!s).map((s) => [s, attributes(s)] as const)));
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
  /** shadows from further off, and reflections, are drawn from the first two levels only, and not three; shadows close by from three, and not all */
  rough = false;
  /** things that look smaller than this, in dots, are left out of the lake's picture, which has fewer dots */
  speck = 0;
  /** a fixed amount of detail, for looking at one thing in the catalogue */
  fixed: number | null = null;
  /** how many of the homes have a lamp lit downstairs, 0 to 1. All, where there is no home */
  homely = 1;
  /** how many corners were drawn last time */
  corners = 0;
  /** the things large enough to be noticed in the last frame */
  readonly seen = new Set<string>();
  private readonly store: Store;
  private readonly families = new Map<string, Family>();
  private readonly solid = solidMaterial();
  private readonly leaf = leafMaterial();
  private readonly leafClose = leafMaterial(true);
  private readonly shadows = { solid: solidShadow(), leaves: leafShadow() };
  private readonly rooms = new Map<string, THREE.Material>();
  private readonly homes = new Set<string>();
  /** how far each lamp of a home is turned up, by where the home stands */
  private readonly lamps = new WeakMap<Mat4, Rooms>();
  private readonly nowhere = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  private readonly ball = new THREE.Sphere();
  private readonly view = new THREE.Frustum();
  private readonly m = new THREE.Matrix4();
  private readonly arrived: Made[] = [];
  /** a shape on its way to the graphics chip, a few lists at a time, before anything is drawn with it */
  private loading: { made: Made; ready: Ready; lists: [string, THREE.BufferAttribute][] } | null = null;
  private readonly parcel = new THREE.Mesh(new THREE.BufferGeometry(), this.solid);
  /** what the lake takes up, while it is in sight */
  lake: THREE.Box3 | null = null;
  /** whether something large was sent in the last frame */
  busy = false;
  private readonly hear = (made: Made): void => {
    if (this.families.has(made.key)) this.arrived.push(made); // not what others asked for
  };

  constructor(store: Store) {
    this.store = store;
    store.onMade(this.hear);
    this.parcel.frustumCulled = this.parcel.visible = false;
    this.group.add(this.parcel);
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

  /** Whether there is a parcel to be sent in this frame. */
  get sending(): boolean {
    return this.parcel.visible;
  }

  /** Shapes that have been made and are not yet taken in. */
  get waiting(): number {
    return this.arrived.length + (this.loading ? 1 : 0);
  }

  /** Takes in shapes that have been made: a few at a time while you watch, or all when nobody does. */
  welcome(most = Infinity): void {
    if (this.loading) this.arrived.unshift(this.loading.made);
    this.loading = null;
    for (const made of this.arrived.splice(0, most)) this.take(made, readied(made));
  }

  /** The same while you play: sending a whole house at once would hold up the picture, so it goes in parcels, one a frame. */
  private load(): void {
    this.parcel.visible = this.busy = false;
    if (!this.loading) {
      const made = this.arrived.shift();
      if (!made || made.level <= (this.families.get(made.key)?.level ?? 4)) return;
      const ready = readied(made);
      this.loading = { made, ready, lists: [...ready.values()].flatMap((g) => Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) };
    }
    const { made, ready, lists } = this.loading;
    if (!lists.length) {
      this.loading = null;
      this.take(made, ready);
      return;
    }
    const g = new THREE.BufferGeometry(); // never disposed of: that would take the lists away again
    g.boundingSphere = new THREE.Sphere();
    for (let sent = 0; lists.length && (!sent || sent + lists[0][1].array.byteLength <= LOAD);) {
      const [name, list] = lists.shift()!;
      sent += list.array.byteLength;
      g.setAttribute(`${name}${lists.length}`, list);
      this.busy ||= sent > LOAD / 4;
    }
    this.parcel.geometry = g;
    this.parcel.visible = true;
  }

  private take(made: Made, ready: Ready): void {
    const f = this.families.get(made.key);
    if (!f || made.level <= f.level) return;
    if (f.level === 0) f.grown = made.level; // the first time there is nothing to grow from
    f.level = made.level;
    const thing = made.key.slice(0, made.key.indexOf('|'));
    for (const [name, shape] of Object.entries(made.parts)) {
      for (const old of f.parts.get(name)?.flat() ?? []) old?.drop();
      f.parts.set(name, (['solid', 'leaves'] as const).map((kind) => {
        const s = shape[kind];
        if (!s) return [];
        const all = ready.get(s)!;
        const material = (l: number): THREE.Material => (kind === 'solid' ? this.rooms.get(thing) ?? this.solid : l === 3 ? this.leafClose : this.leaf);
        return Array.from({ length: made.level }, (_, l) => (s.upTo[l]
          ? new Batch(upTo(all, s.upTo[l]), material(l), this.shadows[kind], f.tall, this.group,
            s.upTo, () => this, kind === 'solid' && this.homes.has(thing)) : null));
      }));
    }
  }

  /** `screen`: how many dots from top to bottom. */
  draw(list: Iterable<Drawn>, cam: THREE.PerspectiveCamera, screen: number, dt: number): void {
    if (this.fixed === null) this.load();
    else this.welcome(99);
    for (const f of this.families.values()) {
      f.grown = Math.min(f.level, f.grown + dt * 1.4);
      for (const kinds of f.parts.values()) for (const l of kinds) for (const b of l) b?.clear();
    }
    this.view.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const lens = (screen * cam.projectionMatrix.elements[5]) / 2;
    const eye = cam.position;
    this.seen.clear();
    let [homes, lit] = [0, 0];
    for (const d of list) {
      if (d.lights) {
        homes++;
        const [kitchen, parlour] = this.turnUp(d, d.lights, dt); // from upstairs, little light comes down
        lit += Math.max(kitchen, parlour);
      }
      this.one(d, eye, lens);
    }
    this.homely = homes ? lit / homes : 1;
    this.corners = 0;
    for (const f of this.families.values()) {
      for (const kinds of f.parts.values()) {
        for (const l of kinds) {
          for (const b of l) {
            b?.done();
            if (b) this.corners += b.drawn;
          }
        }
      }
    }
  }

  /**
   * Sends what has changed to the graphics chip, before anything is drawn. Three would send each list as it comes to
   * the thing, in the middle of a picture, which Safari then has to put away and take up again.
   */
  send(renderer: THREE.WebGLRenderer, cam: THREE.Camera): void {
    const materials = [this.solid, this.leaf, this.leafClose, ...this.rooms.values()];
    for (const m of materials) m.visible = false; // nothing is drawn, but every list is looked at
    renderer.setRenderTarget(this.nowhere);
    renderer.render(this.group, cam);
    renderer.setRenderTarget(null);
    for (const m of materials) m.visible = true;
    this.parcel.visible = false; // it was only to be sent
  }

  /** Whether the thing last looked at shows in the lake: what is mirrored there looks as if it stood on its head below it. */
  private mirrored(eye: THREE.Vector3): boolean {
    const { ball, lake } = this;
    if (!lake || !onLake(eye, ball, lake)) return false;
    ball.center.y = 2 * lake.max.y - ball.center.y;
    return this.view.intersectsSphere(ball);
  }

  /** However far off, or behind you: a lamp must not wait to be looked at. */
  private turnUp({ at, thing }: Drawn, want: Rooms, dt: number): Rooms {
    this.homes.add(thing.id);
    const was = this.lamps.get(at);
    const now = was ? turnedUp(was, want, dt) : want;
    this.lamps.set(at, now);
    return now;
  }

  private one(d: Drawn, eye: THREE.Vector3, lens: number): void {
    const { thing } = d;
    let { at } = d;
    const scale = Math.sqrt(at[0] ** 2 + at[1] ** 2 + at[2] ** 2);
    const { long = 0, wide = 0, high = 0 } = thing.size;
    const size = (Math.max(long, wide, high) / METRES) * scale;
    const gap = Math.max(0.2, Math.sqrt((at[12] - eye.x) ** 2 + (at[13] - eye.y) ** 2 + (at[14] - eye.z) ** 2) - size * 0.45);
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
    const detail = Math.round(Math.min(want, f.grown) * FINE) / FINE;
    const l = Math.min(levelFor(detail), f.level) as Level;
    const wet = !blooms && this.mirrored(eye);
    const place = near ? 'near' : inView ? 'seen' : wet ? 'wet' : 'round';
    const snow = thing.where ? 0 : 1; // what moves about shakes it off
    const lit = d.lights && this.lamps.get(d.at);
    for (const [name, kinds] of f.parts) {
      const spots = d.pose?.[name];
      for (const batches of kinds) {
        const b = batches[l - 1];
        if (!b) continue;
        if (!d.pose) b.add(at, detail, snow, place, dots, wet, lit);
        else for (const p of spots ?? []) b.add(times(at, p), detail, snow, place, dots, wet, lit);
      }
    }
  }
}
