import type { Picture } from './art.ts';
import { SHEET } from './atlas.ts';
import type { Atlas } from './atlas.ts';
import { RISE, RX, RY, SLANT, farOf, uOf, vOf } from './geo.ts';
import { Sheet, numbers, program } from './gpu.ts';
import type { GL, Program } from './gpu.ts';
import type { Ground } from './lay.ts';
import type { Place } from './place.ts';
import { GROUND_F, GROUND_V, SPRITE_F, SPRITE_V } from './shaders.ts';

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
  ['p', 2, 0],
  ['a', 4, 0],
  ['b', 4, 4],
  ['c', 4, 8],
  ['d', 4, 12],
  ['e', 4, 16],
  ['f', 3, 20],
] as const;
const TILES = ['lawn', 'soil', 'path', 'bed'] as const;
const [PLAIN, SHADE, MIRROR] = [0, 1, 2];

export class Painter {
  private readonly ground: Program;
  private readonly sprite: Program;
  private readonly shade: Sheet;
  private readonly mirror: Sheet;
  private readonly map: WebGLTexture;
  private readonly flatShape: WebGLVertexArrayObject;
  private readonly shape: WebGLVertexArrayObject;
  private readonly buffer: WebGLBuffer;
  private data = new Float32Array(PER * 1024);
  private count = 0;
  /** What the last frame drew, for the checks. */
  readonly said = { sprites: 0 };

  private readonly gl: GL;
  private readonly place: Place;
  private readonly tiles: Record<(typeof TILES)[number], WebGLTexture>;
  private readonly atlas: Atlas;
  private readonly lamps: Lamp[];

  constructor(gl: GL, place: Place, ground: Ground, tiles: Record<(typeof TILES)[number], WebGLTexture>, atlas: Atlas, lamps: Lamp[]) {
    this.gl = gl;
    this.place = place;
    this.tiles = tiles;
    this.atlas = atlas;
    this.lamps = lamps;
    this.ground = program(gl, GROUND_V, GROUND_F);
    this.sprite = program(gl, SPRITE_V, SPRITE_F);
    this.shade = new Sheet(gl);
    this.mirror = new Sheet(gl);
    this.map = numbers(gl, ground.wide, ground.high, ground.cells);
    const corners = (data: number[], id: WebGLProgram): WebGLVertexArrayObject => {
      const v = gl.createVertexArray();
      gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      const at = gl.getAttribLocation(id, 'p');
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      return v;
    };
    this.flatShape = corners([-1, -1, 3, -1, -1, 3], this.ground.id);
    this.shape = corners([0, 0, 1, 0, 0, 1, 1, 1], this.sprite.id);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (const [name, many, from] of PARTS.slice(1)) {
      const at = gl.getAttribLocation(this.sprite.id, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, many, gl.FLOAT, false, PER * 4, from * 4);
      gl.vertexAttribDivisor(at, 1);
    }
    gl.disable(gl.DEPTH_TEST);
  }

  /** The warm light that falls on a spot from all lamps together. */
  private lit(x: number, y: number): number {
    return this.lamps.reduce((sum, l) => sum + Math.max(0, 1 - ((x - l.x) ** 2 + (y - l.y) ** 2) / l.far ** 2) ** 2 * l.strong, 0);
  }

  private put(s: Standing, shadow: boolean): void {
    const p = shadow ? s.picture.shadow! : s.picture;
    const k = s.size / p.ppu;
    const { cell } = p;
    const night = shadow ? undefined : s.picture.night;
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
    d[i + 1] = s.v;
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
    const l = shadow ? 0 : this.lit(s.x, s.y);
    d[i + 20] = l;
    d[i + 21] = l * 0.66;
    d[i + 22] = l * 0.32;
  }

  private draw(what: readonly Standing[], mode: number, cam: number[], hour: Hour): void {
    const { gl } = this;
    this.count = 0;
    for (const s of what) {
      if (mode === SHADE && s.flat) continue;
      this.put(s, mode === SHADE && !!s.picture.shadow);
    }
    if (!this.count) return;
    gl.bindVertexArray(this.shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.count * PER), gl.DYNAMIC_DRAW);
    this.sprite.use();
    gl.uniform4fv(this.sprite.at('cam'), cam);
    gl.uniform1i(this.sprite.at('mode'), mode);
    gl.uniform1f(this.sprite.at('dusk'), hour.dusk);
    gl.uniform3fv(this.sprite.at('day'), hour.day);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.atlas.texture);
    gl.uniform1i(this.sprite.at('art'), 0);
    gl.enable(gl.BLEND);
    // shadows that lie on one another do not add up
    gl.blendEquation(mode === SHADE ? gl.MAX : gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
    gl.blendEquation(gl.FUNC_ADD);
    gl.disable(gl.BLEND);
  }

  /** Draws the garden. What stands is given from the farthest to the nearest. */
  frame(standing: readonly Standing[], eye: Eye, hour: Hour, rings: readonly Ring[], prints: Float32Array, time: number): void {
    const { gl } = this;
    const wide = gl.drawingBufferWidth;
    const high = gl.drawingBufferHeight;
    const hw = wide / eye.zoom / 2;
    const hh = high / eye.zoom / 2;
    const cam = [eye.u, eye.v, 1 / hw, 1 / hh];
    this.atlas.settle();
    this.sprite.use();
    gl.uniform3fv(this.sprite.at('prints'), prints);
    const seen = (more: number): Standing[] =>
      standing.filter((s) => {
        const k = s.size / s.picture.ppu;
        const w = s.picture.cell.w * k + more;
        const h = s.picture.cell.h * k;
        return Math.abs(s.u - eye.u) < hw + w && s.v - eye.v < hh + h * 0.4 + more && s.v - eye.v > -hh - h - more;
      });
    const now = seen(0);
    this.said.sprites = now.length;
    const half = [Math.ceil(wide / 2), Math.ceil(high / 2)] as const;
    this.shade.open(...half);
    this.draw(seen(3), SHADE, cam, hour);
    this.mirror.open(...half);
    if (this.wet(eye, hw, hh)) this.draw(now.filter((s) => !s.flat).reverse(), MIRROR, cam, hour);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, wide, high);
    const g = this.ground;
    g.use();
    const pictures = [
      ['map', this.map],
      ...TILES.map((t) => [t, this.tiles[t]] as const),
      ['shade', this.shade.texture],
      ['mirror', this.mirror.texture],
    ] as const;
    pictures.forEach(([name, texture], k) => {
      gl.activeTexture(gl.TEXTURE0 + k);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(g.at(name), k);
    });
    const { from, to } = this.place;
    gl.uniform4f(g.at('area'), from[0], from[1], to[0] - from[0], to[1] - from[1]);
    gl.uniform4f(g.at('geo'), RX, RY, SLANT, RISE);
    gl.uniform4fv(g.at('cam'), cam);
    gl.uniform1f(g.at('time'), time);
    gl.uniform1f(g.at('dusk'), hour.dusk);
    gl.uniform3fv(g.at('day'), hour.day);
    const many = (name: string, rows: number[][], most: number): void => {
      const all = new Float32Array(most * 4);
      rows.slice(0, most).forEach((r, k) => all.set(r, k * 4));
      gl.uniform4fv(g.at(name), all);
    };
    many(
      'lamps',
      this.lamps.map((l) => [l.x, l.y, l.far, l.strong]),
      16,
    );
    many(
      'rings',
      rings.map((r) => [r.x, r.y, r.r, r.strong]),
      8,
    );
    gl.uniform3fv(g.at('prints'), prints);
    gl.bindVertexArray(this.flatShape);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.draw(now, PLAIN, cam, hour);
  }

  /** Whether any water can be seen. */
  private wet(eye: Eye, hw: number, hh: number): boolean {
    return this.place.water.some((w) => Math.abs(uOf(...w.at) - eye.u) < hw + w.r && Math.abs(vOf(...w.at) - eye.v) < hh + w.r);
  }
}
