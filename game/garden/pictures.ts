import type { Picture } from './art.ts';
import { SHEET } from './atlas.ts';
import type { Atlas } from './atlas.ts';
import { RISE, farOf, uOf, vOf } from './geo.ts';
import { corners, program } from './gpu.ts';
import type { GL, Program } from './gpu.ts';
import { SPRITE_F, SPRITE_V } from './shaders.ts';
// Draws pictures of whatever stands about, from far to near: each as itself, as its shadow, or as its likeness in the water.

/** Something that stands in the garden and is drawn as a picture. */
export interface Standing {
  x: number;
  y: number;
  z?: number;
  picture: Picture;
  /** Its size against the picture's own. */
  size: number;
  other?: boolean;
  /** 0 is not there, 1 is solid. */
  solid?: number;
  /** Leans away from whoever walks through it. */
  bends?: boolean;
  /** Stretches over the water, so that its likeness is not simply itself turned over. */
  spans?: boolean;
  /** Shines by itself, however dark it is. */
  glow?: number;
  /** Lies flat on the ground, below everybody. */
  flat?: boolean;
  /** Its foot in the picture, and how far off it is. Worked out when it is put down. */
  u: number;
  v: number;
  far: number;
}
export interface Eye {
  u: number;
  v: number;
  zoom: number;
}
export interface Lamp {
  x: number;
  y: number;
  far: number;
  strong: number;
  /** What it belongs to, if it was set up later. */
  of?: object;
}
export interface Ring {
  x: number;
  y: number;
  r: number;
  strong: number;
}
export interface Hour {
  dusk: number;
  day: readonly [number, number, number];
}

/** Puts something down: the numbers it is sorted and drawn by. */
export function stand<T extends Omit<Standing, 'u' | 'v' | 'far'>>(s: T): T & Standing {
  return { ...s, u: uOf(s.x, s.y), v: vOf(s.x, s.y, s.z ?? 0), far: farOf(s.x, s.y) };
}

const PER = 23;
const PARTS = [
  ['a', 4, 0],
  ['b', 4, 4],
  ['c', 4, 8],
  ['d', 4, 12],
  ['e', 4, 16],
  ['f', 3, 20],
] as const;
const [PLAIN, SHADE, MIRROR] = [0, 1, 2];

/** What the graphics chip needs to know of the eye. */
export const camOf = (gl: GL, eye: Eye): number[] => [
  eye.u,
  eye.v,
  (2 * eye.zoom) / gl.drawingBufferWidth,
  (2 * eye.zoom) / gl.drawingBufferHeight,
];

export class Pictures {
  private readonly gl: GL;
  private readonly atlas: Atlas;
  private readonly lamps: readonly Lamp[];
  private readonly how: Program;
  private readonly shape: WebGLVertexArrayObject;
  private readonly buffer: WebGLBuffer;
  private data = new Float32Array(PER * 1024);
  private count = 0;
  private prints = new Float32Array(0);

  constructor(gl: GL, atlas: Atlas, lamps: readonly Lamp[]) {
    this.gl = gl;
    this.atlas = atlas;
    this.lamps = lamps;
    this.how = program(gl, SPRITE_V, SPRITE_F);
    this.shape = corners(gl, [0, 0, 1, 0, 0, 1, 1, 1], this.how.id);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (const [name, many, from] of PARTS) {
      const at = gl.getAttribLocation(this.how.id, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, many, gl.FLOAT, false, PER * 4, from * 4);
      gl.vertexAttribDivisor(at, 1);
    }
    gl.disable(gl.DEPTH_TEST);
  }

  /** Begins a picture with nothing but one color. */
  clear(color: readonly [number, number, number]): void {
    const { gl } = this;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(...color, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  /** Where somebody walked just now: whatever has a stalk leans away from there. */
  tread(prints: Float32Array<ArrayBuffer>): void {
    this.prints = prints;
  }

  /** Draws them as they are. They are given from the farthest to the nearest. */
  plain(what: readonly Standing[], eye: Eye, hour: Hour): void {
    this.draw(what, PLAIN, eye, hour);
  }
  /** Their shadows by themselves, for the ground to read. Shadows that lie on one another do not add up. */
  shade(what: readonly Standing[], eye: Eye, hour: Hour): void {
    this.gl.blendEquation(this.gl.MAX);
    this.draw(what, SHADE, eye, hour);
    this.gl.blendEquation(this.gl.FUNC_ADD);
  }
  /** Their shadows over what is already drawn. */
  shadows(what: readonly Standing[], eye: Eye, hour: Hour, strong: number): void {
    this.draw(
      what.map((s) => ({ ...s, solid: (s.solid ?? 1) * strong })),
      SHADE,
      eye,
      hour,
      true,
    );
  }
  mirrored(what: readonly Standing[], eye: Eye, hour: Hour): void {
    this.draw(what, MIRROR, eye, hour);
  }

  /** The warm light that falls on a spot from all lamps together. */
  private lit(x: number, y: number): number {
    return this.lamps.reduce((sum, l) => sum + Math.max(0, 1 - ((x - l.x) ** 2 + (y - l.y) ** 2) / l.far ** 2) ** 2 * l.strong, 0);
  }

  private put(s: Standing, mode: number): void {
    const shadow = mode === SHADE && !!s.picture.shadow;
    const p = shadow ? s.picture.shadow! : s.picture;
    const k = s.size / p.ppu;
    const { cell } = p;
    const night = shadow ? undefined : s.picture.night;
    this.atlas.look(cell.layer);
    if ((this.count + 1) * PER > this.data.length) {
      const more = new Float32Array(this.data.length * 2);
      more.set(this.data);
      this.data = more;
    }
    const d = this.data;
    const i = this.count++ * PER;
    const wide = cell.w * k;
    const flip = s.other && !shadow;
    d[i] = s.u;
    // the shadow of what is in the air lies on the ground, and its likeness is as deep in the water
    d[i + 1] = s.v - (s.z ?? 0) * RISE * (mode === SHADE ? 1 : mode === MIRROR ? 2 : 0);
    d[i + 2] = s.bends ? s.x : 1e5;
    d[i + 3] = s.y;
    d[i + 4] = flip ? p.x * k : -p.x * k;
    d[i + 5] = (p.y - cell.h) * k;
    d[i + 6] = flip ? -wide : wide;
    d[i + 7] = cell.h * k;
    d[i + 8] = cell.x / SHEET;
    d[i + 9] = cell.y / SHEET;
    d[i + 10] = cell.w / SHEET;
    d[i + 11] = cell.h / SHEET;
    d[i + 12] = cell.layer;
    d[i + 13] = night ? night.layer : -1;
    d[i + 14] = s.solid ?? 1;
    d[i + 15] = shadow ? 1 : 0;
    d[i + 16] = (night?.x ?? 0) / SHEET;
    d[i + 17] = (night?.y ?? 0) / SHEET;
    d[i + 18] = 0;
    d[i + 19] = 0;
    const l = shadow ? 0 : (s.glow ?? this.lit(s.x, s.y));
    d[i + 20] = l;
    d[i + 21] = l * (s.glow ? 1 : 0.66);
    d[i + 22] = l * (s.glow ? 1 : 0.32);
  }

  private draw(what: readonly Standing[], mode: number, eye: Eye, hour: Hour, darken = false): void {
    const { gl, how } = this;
    this.count = 0;
    for (const s of what) this.put(s, mode);
    if (!this.count) return;
    gl.bindVertexArray(this.shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.count * PER), gl.DYNAMIC_DRAW);
    how.use();
    gl.uniform4fv(how.at('cam'), camOf(gl, eye));
    gl.uniform1i(how.at('mode'), mode);
    gl.uniform1f(how.at('dusk'), hour.dusk);
    gl.uniform3fv(how.at('day'), hour.day);
    if (this.prints.length) gl.uniform3fv(how.at('prints'), this.prints);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.atlas.texture);
    gl.uniform1i(how.at('art'), 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(darken ? gl.ZERO : gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
    gl.disable(gl.BLEND);
  }
}
