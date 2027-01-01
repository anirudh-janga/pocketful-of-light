import * as THREE from 'three';
import { dice } from '../lib/dice.ts';
import { TAU } from '../lib/numbers.ts';
import { adapt, light } from './light.ts';
import { fieldGlsl } from './field.ts';
import type { Field, FieldPictures } from './field.ts';
import { GUST, PARTED, TUFTED } from './shaders/wind.ts';
import { BLADE, BLADE_COLOUR, LEAVES, LENGTH, MOST, TINT, thick } from './shaders/grass.ts';
import { LAWN, TURF_ENDS, turfBlade } from './shaders/turf.ts';
import { TURF_CELL, TURF_SHARES, Turf } from './turf.ts';
import { veins } from './veins.ts';
// The meadow follows you. The ground is divided into squares; every square in view draws
// the same handful of blades, which look up their own height, colour and length from the
// land. Nothing is made while you walk.
//
// Every blade belongs to a CELL of ground, and stands in the same spot whether it is drawn
// as part of a small square or a large one. So squares can be split and joined as you
// move and nothing is seen to change.
const CELL = 2; // the smallest square; larger ones are made of these
const SIZES = [2, 4, 8, 16] as const;
const BIG = 16;
const REACH = 62;
const [BENT, CURVED] = [6, 20]; // so near, a blade has five joints, then three, then two
const LANE = 1.4; // so near a lane, grass is a little thicker
const PER_BLADE = 8; // numbers each blade has of its own

interface Set { many: number; cells: number; p: THREE.InterleavedBufferAttribute; q: THREE.InterleavedBufferAttribute }

export class Meadow {
  /** how many blades were drawn last time */
  blades = 0;
  private readonly parent: THREE.Object3D;
  private readonly field: Field;
  private readonly sets: Set[];
  private readonly shapes: { pos: THREE.BufferAttribute; nor: THREE.BufferAttribute; ix: THREE.BufferAttribute }[];
  private readonly materials: THREE.Material[];
  private readonly pool: THREE.Mesh<THREE.InstancedBufferGeometry>[] = [];
  private readonly turf: Turf;
  /** the smallest squares that are lawn all over, once asked for */
  private readonly lawns = new Map<number, boolean>();
  private readonly frustum = new THREE.Frustum();
  private readonly m = new THREE.Matrix4();
  private readonly box = new THREE.Box3();
  private density = 1;
  private goal = 1;
  private begun = false;

  constructor(parent: THREE.Object3D, field: Field, pictures: FieldPictures) {
    this.parent = parent;
    this.field = field;
    const d = dice(11);
    const full = MOST * CELL * CELL;
    const all = new Float32Array(full * PER_BLADE);
    for (let i = 0; i < full; i++) {
      const own = [d.next(), d.next(), (i + d.next()) / full, d.next(), d.next(), d.next(), d.next(), d.next() * TAU];
      all.set(own, i * PER_BLADE);
    }
    this.sets = SIZES.map((size, k) => {
      const cells = (size / CELL) ** 2;
      const many = Math.ceil(thick(k ? size * 0.9 : 0, 1) * CELL * CELL);
      const b = new THREE.InstancedInterleavedBuffer(all.slice(0, many * PER_BLADE), PER_BLADE, cells);
      return { many, cells, p: new THREE.InterleavedBufferAttribute(b, 4, 0), q: new THREE.InterleavedBufferAttribute(b, 4, 4) };
    });
    this.shapes = [5, 3, 2].map(blade);
    this.materials = SIZES.map((size) => bladeMaterial(size, CELL, field, pictures));
    this.turf = new Turf(parent, field, TURF_SHARES.map((share) => bladeMaterial(share * TURF_CELL, TURF_CELL, field, pictures, true)));
  }

  /** How full it is, 0 to 1. It gets there over a few seconds, so it is not seen; before the first picture, at once. */
  ease(goal: number): void {
    this.goal = goal;
    if (!this.begun) this.fill(goal);
  }
  /** Draws none, until it is brought up to date again. */
  hide(): void {
    for (const m of this.pool) m.visible = false;
    this.turf.hide();
    this.blades = 0;
  }
  /** After the land has changed. */
  relay(): void {
    this.lawns.clear();
  }
  private fill(density: number): void {
    this.density = density;
    light.uThick.value = density;
    light.uWide.value = 1 / Math.sqrt(density); // fewer blades, each a little wider
  }

  private square(k: number, lod: number): THREE.Mesh {
    const key = k * 3 + lod;
    let m = this.pool.find((q) => !q.visible && q.userData.key === key);
    if (!m) {
      const g = new THREE.InstancedBufferGeometry();
      const { pos, nor, ix } = this.shapes[lod];
      g.setIndex(ix);
      g.setAttribute('position', pos);
      g.setAttribute('normal', nor);
      g.setAttribute('aP', this.sets[k].p);
      g.setAttribute('aQ', this.sets[k].q);
      m = new THREE.Mesh(g, this.materials[k]);
      m.frustumCulled = false;
      m.receiveShadow = true;
      m.userData.key = key;
      this.parent.add(m);
      this.pool.push(m);
    }
    m.visible = true;
    return m;
  }

  update(cam: THREE.PerspectiveCamera): void {
    this.begun = true;
    if (this.density !== this.goal) {
      const step = this.goal - this.density;
      this.fill(this.density + Math.sign(step) * Math.min(Math.abs(step), 0.002));
    }
    this.hide();
    if (light.uSnow.value > 0.8) return; // all of it is under the snow
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const around = Math.ceil(REACH / BIG);
    const [i0, j0] = [Math.floor(cam.position.x / BIG), Math.floor(cam.position.z / BIG)];
    const edge = this.field.wide / 2;
    for (let j = -around; j <= around; j++) {
      for (let i = -around; i <= around; i++) {
        const [x, z] = [(i0 + i) * BIG, (j0 + j) * BIG];
        if (Math.max(Math.abs(x + BIG / 2), Math.abs(z + BIG / 2)) < edge + BIG / 2) this.put(cam.position, x, z, SIZES.length - 1);
      }
    }
    this.turf.update(cam.position, this.frustum, this.density);
    this.blades += this.turf.blades;
  }

  /** Whether it is lawn all over, where turf.ts draws all there is close by. */
  private lawn(x: number, z: number): boolean {
    const { kept } = this.field;
    if (!kept) return false;
    const key = x * 65536 + z;
    let all = this.lawns.get(key);
    if (all === undefined) {
      all = true;
      for (let a = 0; a <= CELL; a += 0.5) for (let b = 0; b <= CELL; b += 0.5) all &&= kept(x + a, z + b) < LAWN;
      this.lawns.set(key, all);
    }
    return all;
  }

  private put(eye: THREE.Vector3, x: number, z: number, k: number): void {
    const size = SIZES[k];
    const away = Math.hypot(Math.max(x - eye.x, 0, eye.x - x - size), Math.max(z - eye.z, 0, eye.z - z - size));
    if (away > REACH) return;
    const spots = [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]].map(([a, b]) => this.field.at(x + a * size, z + b * size));
    this.box.min.set(x, Math.min(...spots) - size * 0.15, z);
    this.box.max.set(x + size, Math.max(...spots) + 0.6 + size * 0.15, z + size);
    if (!this.frustum.intersectsBox(this.box)) return;
    if (k && away < size * 0.9) {
      const half = size / 2;
      for (const [a, b] of [[0, 0], [half, 0], [0, half], [half, half]]) this.put(eye, x + a, z + b, k - 1);
      return;
    }
    if (!k && away + size * Math.SQRT2 < TURF_ENDS[0] && this.lawn(x, z)) return;
    const set = this.sets[k];
    const lane = this.field.lane?.(x + size / 2, z + size / 2) ?? 0;
    const rim = lane < size * 0.71 + LANE ? 1 : 0;
    const many = Math.min(set.many, Math.ceil(thick(away, rim) * CELL * CELL * this.density)) * set.cells;
    if (many < 4) return;
    const m = this.square(k, away < BENT * this.density ** 2 ? 0 : away < CURVED * this.density ? 1 : 2) as THREE.Mesh<THREE.InstancedBufferGeometry>;
    m.position.set(x, 0, z);
    m.updateMatrixWorld();
    m.geometry.instanceCount = many;
    this.blades += many;
  }
}

/** One blade: `joints` pairs of corners and a tip. */
function blade(joints: number): { pos: THREE.BufferAttribute; nor: THREE.BufferAttribute; ix: THREE.BufferAttribute } {
  const v: number[] = [];
  const ix: number[] = [];
  for (let k = 0; k < joints; k++) v.push(-1, k / joints, 0, 1, k / joints, 0);
  v.push(0, 1, 0);
  for (let k = 0; k < joints - 1; k++) {
    const a = k * 2;
    ix.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  ix.push(joints * 2 - 2, joints * 2 - 1, joints * 2);
  return {
    pos: new THREE.Float32BufferAttribute(v, 3), nor: new THREE.Float32BufferAttribute(new Float32Array(v.length), 3),
    ix: new THREE.Uint16BufferAttribute(ix, 1),
  };
}

/** Each clump is turned its own way, and each blade in it stands on its own spot. */
const CLUMP = 'float ca=cos(aP.w*6.2832),sa=sin(aP.w*6.2832); xz+=vec2(aB.x*ca-aB.y*sa,aB.x*sa+aB.y*ca); ';
/** For squares made of cells of ground. `short`: the packed clumps of a lawn, not the blades of the meadow. */
function bladeMaterial(size: number, cell: number, field: Field, pictures: FieldPictures, short = false): THREE.Material {
  const across = size / cell;
  const place = `int part=gl_InstanceID%${across * across};
    vec2 org=vec2(modelMatrix[3].x,modelMatrix[3].z)+${cell.toFixed(1)}*vec2(float(part%${across}),float(part/${across}));
    vec2 xz=org+fract(aP.xy+vec2(hs(org),hs(org+7.)))*${cell.toFixed(1)};
    ${short ? CLUMP : ''}float G=gust(xz); vec3 objectNormal; ${short ? turfBlade(LENGTH, TINT, LEAVES) : BLADE}`;
  const uniforms = {
    ...pictures, uTime: light.uTime, uWide: light.uWide, uFeet: light.uFeet, uThick: light.uThick, uLamp: light.uLamp, uHomes: light.uHomes,
    uSnow: light.uSnow, uAutumn: light.uAutumn, tVeins: { value: veins() },
  };
  return adapt(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }),
    `${short ? 'turf' : 'grass'}${size}/${field.count}/${field.cell}/${field.start}`, uniforms, [
    ['vertexShader', '#include <common>', `#include <common>\n${GUST}\n${TUFTED}\n${PARTED}\n${fieldGlsl(field)}
      varying vec4 vG; varying vec3 vTint; uniform float uWide,uThick,uLamp,uHomes,uSnow,uAutumn; attribute vec4 aP,${short ? 'aB' : 'aQ'};
      const float MOST=${MOST}.;
      float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`],
    ['vertexShader', '#include <beginnormal_vertex>', place],
    ['vertexShader', '#include <begin_vertex>', 'vec3 transformed=P;'],
    ['fragmentShader', '#include <common>', '#include <common>\nvarying vec4 vG; varying vec3 vTint; uniform sampler2D tVeins;'],
    ['fragmentShader', '#include <color_fragment>', `${BLADE_COLOUR}\n diffuseColor.rgb=c;`],
    // both faces of a blade are lit from above: turned over, the back of it would be black
    ['fragmentShader', '#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'],
    ['fragmentShader', '#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a=0.;'], // no pencil line on grass
  ]);
}
