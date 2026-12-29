import * as THREE from 'three';
import { dice } from '../lib/dice.ts';
import { TAU } from '../lib/numbers.ts';
import { adapt, light } from './light.ts';
import { fieldGlsl } from './field.ts';
import type { Field, FieldPictures } from './field.ts';
import { GUST, PARTED, TUFTED } from './shaders/wind.ts';
import { BLADE, BLADE_COLOUR, MOST, TUFT, thickBlades, thickTufts } from './shaders/grass.ts';
import { TUFTS, tuftPicture } from './strokes.ts';
// The meadow follows you. The ground is divided into squares; every square in view draws
// the same handful of blades, which look up their own height, colour and length from the
// land. Nothing is made while you walk.
//
// Every blade belongs to a CELL of ground, and stands in the same spot whether it is drawn
// as part of a small square or a large one. So squares can be split and joined as you
// move and nothing is seen to change.
//
// It has two layers. Blades stand as far as grass can be made out. Tufts, each a sheet with
// many blades painted on it, fill the gaps between them close by, for far fewer corners.
const CELL = 4; // the smallest square; larger ones are made of these
const SIZES = [4, 8, 16] as const;
const BIG = 16;
const REACH = 62;
const LANE = 3.1; // so near a lane, grass is thicker
const PER_BLADE = 8; // numbers each blade has of its own
interface Shape { pos: THREE.BufferAttribute; nor: THREE.BufferAttribute; ix: THREE.BufferAttribute }
interface Kind {
  name: string;
  /** how many to a square unit, so far off, and so near the edge of a lane: 0 to 1 */
  thick(this: void, away: number, rim: number): number;
  piece: string;
  /** its shape: close by, further off, and far away */
  shapes: readonly Shape[];
  /** a picture to cut it out by */
  picture: THREE.Texture | null;
}

interface Set { many: number; cells: number; p: THREE.InterleavedBufferAttribute; q: THREE.InterleavedBufferAttribute }

class Layer {
  private density = 1;
  /** how many blades were drawn last time */
  blades = 0;
  private readonly parent: THREE.Object3D;
  private readonly field: Field;
  private readonly kind: Kind;
  private readonly sets: Set[];
  private readonly materials: THREE.Material[];
  private readonly pool: THREE.Mesh<THREE.InstancedBufferGeometry>[] = [];
  private readonly frustum = new THREE.Frustum();
  private readonly m = new THREE.Matrix4();
  private readonly box = new THREE.Box3();

  constructor(parent: THREE.Object3D, field: Field, pictures: FieldPictures, all: Float32Array, kind: Kind) {
    this.kind = kind;
    this.parent = parent;
    this.field = field;
    this.sets = SIZES.map((size, k) => {
      const cells = (size / CELL) ** 2;
      const many = Math.ceil(kind.thick(k ? size * 0.9 : 0, 1) * CELL * CELL);
      const b = new THREE.InstancedInterleavedBuffer(all.slice(0, many * PER_BLADE), PER_BLADE, cells);
      return { many, cells, p: new THREE.InterleavedBufferAttribute(b, 4, 0), q: new THREE.InterleavedBufferAttribute(b, 4, 4) };
    });
    this.materials = SIZES.map((size) => materialOf(kind, size, field, pictures));
  }

  private square(k: number, lod: number): THREE.Mesh {
    const key = k * 3 + lod;
    let m = this.pool.find((q) => !q.visible && q.userData.key === key);
    if (!m) {
      const g = new THREE.InstancedBufferGeometry();
      const { pos, nor, ix } = this.kind.shapes[lod];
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

  hide(): void {
    for (const m of this.pool) m.visible = false;
    this.blades = 0;
  }

  update(cam: THREE.PerspectiveCamera, density: number): void {
    this.hide();
    this.density = density;
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const around = Math.ceil(REACH / BIG);
    const [i0, j0] = [Math.floor(cam.position.x / BIG), Math.floor(cam.position.z / BIG)];
    const edge = this.field.wide / 2;
    for (let j = -around; j <= around; j++) {
      for (let i = -around; i <= around; i++) {
        const [x, z] = [(i0 + i) * BIG, (j0 + j) * BIG];
        if (Math.max(Math.abs(x + BIG / 2), Math.abs(z + BIG / 2)) < edge + BIG / 2) this.put(cam.position, x, z, 2);
      }
    }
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
    const set = this.sets[k];
    const lane = this.field.lane?.(x + size / 2, z + size / 2) ?? 0;
    const thick = this.kind.thick(away, lane < size * 0.71 + LANE ? 1 : 0);
    const many = Math.min(set.many, Math.ceil(thick * CELL * CELL * this.density)) * set.cells;
    if (many < 4) return;
    const m = this.square(k, away < 6 ? 0 : away < 20 ? 1 : 2) as THREE.Mesh<THREE.InstancedBufferGeometry>;
    m.position.set(x, 0, z);
    m.updateMatrixWorld();
    m.geometry.instanceCount = many;
    this.blades += many;
  }
}

export class Meadow {
  private readonly layers: readonly Layer[];
  private density = 1;
  private goal = 1;

  constructor(parent: THREE.Object3D, field: Field, pictures: FieldPictures) {
    const d = dice(11);
    const full = MOST * CELL * CELL;
    const all = new Float32Array(full * PER_BLADE);
    for (let i = 0; i < full; i++) {
      const own = [d.next(), d.next(), (i + d.next()) / full, d.next(), d.next(), d.next(), d.next(), d.next() * TAU];
      all.set(own, i * PER_BLADE);
    }
    const kinds: Kind[] = [
      { name: 'blade', thick: thickBlades, piece: BLADE, shapes: [5, 3, 2].map(blade), picture: null },
      { name: 'tuft', thick: thickTufts, piece: TUFT, shapes: [4, 3, 2].map(sheet), picture: tuftPicture() },
    ];
    this.layers = kinds.map((kind) => new Layer(parent, field, pictures, all, kind));
  }

  /** how many blades and tufts were drawn last time */
  get blades(): number {
    return this.layers.reduce((n, l) => n + l.blades, 0);
  }

  /** How full it is, 0 to 1. It gets there over a few seconds, so it is not seen. */
  ease(goal: number): void {
    this.goal = goal;
  }

  update(cam: THREE.PerspectiveCamera): void {
    if (this.density !== this.goal) {
      const step = this.goal - this.density;
      this.density += Math.sign(step) * Math.min(Math.abs(step), 0.002);
      light.uThick.value = this.density;
      light.uWide.value = 1 / Math.sqrt(this.density); // fewer blades, each a little wider
    }
    for (const l of this.layers) {
      if (light.uSnow.value > 0.8) l.hide(); // all of it is under the snow
      else l.update(cam, this.density);
    }
  }
}

const shapeOf = (corners: number[], ix: number[]): Shape => ({
  pos: new THREE.Float32BufferAttribute(corners, 3), nor: new THREE.Float32BufferAttribute(new Float32Array(corners.length), 3),
  ix: new THREE.Uint16BufferAttribute(ix, 1),
});
/** A sheet that stands up, to have a tuft on it. */
function sheet(rows: number): Shape {
  const v: number[] = [];
  const ix: number[] = [];
  for (let k = 0; k <= rows; k++) v.push(-1, k / rows, 0, 1, k / rows, 0);
  for (let a = 0; a < rows * 2; a += 2) ix.push(a, a + 1, a + 3, a, a + 3, a + 2);
  return shapeOf(v, ix);
}
/** One blade: `joints` pairs of corners and a tip. */
function blade(joints: number): Shape {
  const v: number[] = [];
  const ix: number[] = [];
  for (let k = 0; k < joints; k++) v.push(-1, k / joints, 0, 1, k / joints, 0);
  v.push(0, 1, 0);
  for (let k = 0; k < joints - 1; k++) {
    const a = k * 2;
    ix.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  ix.push(joints * 2 - 2, joints * 2 - 1, joints * 2);
  return shapeOf(v, ix);
}

// A tuft is cut out by its picture. Each dot of the screen is covered in part, so its edges are soft.
const SOFT = {
  alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor,
} as const;
const CUT = `vec2 cut=texture2D(tTuft,vAt).rg;
  float cover=clamp((cut.r-.42)/max(fwidth(cut.r),.02)+.5,0.,1.);
  if(cover<.1) discard;
  ${BLADE_COLOUR}
  c*=.66+.68*cut.g;`;

function materialOf({ name, piece, picture }: Kind, size: number, field: Field, pictures: FieldPictures): THREE.Material {
  const across = size / CELL;
  const place = `int part=gl_InstanceID%${across * across};
    vec2 org=vec2(modelMatrix[3].x,modelMatrix[3].z)+${CELL}.*vec2(float(part%${across}),float(part/${across}));
    vec2 xz=org+fract(aP.xy+vec2(hs(org),hs(org+7.)))*${CELL}.; float G=gust(xz); vec3 objectNormal; ${piece}`;
  const uniforms = {
    ...pictures, uTime: light.uTime, uWide: light.uWide, uFeet: light.uFeet, uThick: light.uThick, uLamp: light.uLamp,
    uSnow: light.uSnow, uAutumn: light.uAutumn, tTuft: { value: picture },
  };
  const surface = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, ...(picture ? SOFT : {}) });
  return adapt(surface, `${name}${size}/${field.count}/${field.cell}/${field.start}`, uniforms, [
    ['vertexShader', '#include <common>', `#include <common>\n${GUST}\n${TUFTED}\n${PARTED}\n${fieldGlsl(field)}
      varying vec4 vG; varying vec3 vTint; varying vec2 vAt; uniform float uWide,uThick,uLamp,uSnow,uAutumn; attribute vec4 aP,aQ;
      const float MOST=${MOST}., TUFTS=${TUFTS}.;
      float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`],
    ['vertexShader', '#include <beginnormal_vertex>', place],
    ['vertexShader', '#include <begin_vertex>', 'vec3 transformed=P;'],
    ['fragmentShader', '#include <common>', '#include <common>\nvarying vec4 vG; varying vec3 vTint; varying vec2 vAt; uniform sampler2D tTuft;'],
    ['fragmentShader', '#include <color_fragment>', `${picture ? CUT : BLADE_COLOUR}\n diffuseColor.rgb=c;`],
    // both faces of a blade are lit from above: turned over, the back of it would be black
    ['fragmentShader', '#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'],
    // no pencil line on grass
    ['fragmentShader', '#include <opaque_fragment>', `#include <opaque_fragment>\n gl_FragColor.a=${picture ? 'cover' : '0.'};`],
  ]);
}
