import type { Atlas } from './atlas.ts';
import { RISE, RX, RY, SLANT, uOf, vOf } from './geo.ts';
import { Sheet, corners, numbers, program, renumber } from './gpu.ts';
import type { GL, Program } from './gpu.ts';
import type { Ground } from './lay.ts';
import { Pictures, camOf } from './pictures.ts';
import type { Eye, Hour, Lamp, Standing } from './pictures.ts';
import type { Place, Round } from './place.ts';
import { GROUND_F, GROUND_V } from './shaders.ts';
// Draws a garden: first its shadows and what the water mirrors, then the ground, and then all that stands on it.

export interface Ring {
  x: number;
  y: number;
  r: number;
  strong: number;
}
const TILES = ['lawn', 'soil', 'path', 'bed'] as const;

export class Painter {
  /** What the last frame drew, for the checks. */
  readonly said = { sprites: 0 };
  private readonly gl: GL;
  private readonly place: Place;
  private readonly lay: Ground;
  /** Where there is water to be seen. */
  ponds: readonly Round[];
  private readonly tiles: Record<(typeof TILES)[number], WebGLTexture>;
  private readonly lamps: readonly Lamp[];
  private readonly pictures: Pictures;
  private readonly ground: Program;
  private readonly shade: Sheet;
  private readonly mirror: Sheet;
  private readonly map: WebGLTexture;
  private readonly shape: WebGLVertexArrayObject;

  constructor(
    gl: GL,
    place: Place,
    ground: Ground,
    tiles: Record<(typeof TILES)[number], WebGLTexture>,
    atlas: Atlas,
    lamps: readonly Lamp[],
  ) {
    this.gl = gl;
    this.place = place;
    this.lay = ground;
    this.ponds = place.water;
    this.tiles = tiles;
    this.lamps = lamps;
    this.pictures = new Pictures(gl, atlas, lamps);
    this.ground = program(gl, GROUND_V, GROUND_F);
    this.shade = new Sheet(gl);
    this.mirror = new Sheet(gl);
    this.map = numbers(gl, ground.wide, ground.high, ground.cells);
    this.shape = corners(gl, [-1, -1, 3, -1, -1, 3], this.ground.id);
  }

  /** The ground was dug up in these rows. */
  dug(rows: readonly [number, number]): void {
    renumber(this.gl, this.map, this.lay.wide, rows, this.lay.cells);
  }

  /** Draws the garden. What stands is given from the farthest to the nearest. */
  frame(
    standing: readonly Standing[],
    eye: Eye,
    hour: Hour,
    rings: readonly Ring[],
    prints: Float32Array<ArrayBuffer>,
    time: number,
  ): void {
    const { gl } = this;
    const wide = gl.drawingBufferWidth;
    const high = gl.drawingBufferHeight;
    const hw = wide / eye.zoom / 2;
    const hh = high / eye.zoom / 2;
    this.pictures.tread(prints);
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
    this.pictures.shade(
      seen(3).filter((s) => !s.flat),
      eye,
      hour,
    );
    this.mirror.open(...half);
    if (this.wet(eye, hw, hh)) this.pictures.mirrored(now.filter((s) => !s.flat && !s.spans).reverse(), eye, hour);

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
    gl.uniform4fv(g.at('cam'), camOf(gl, eye));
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
      this.nearest(eye).map((l) => [l.x, l.y, l.far, l.strong]),
      16,
    );
    many(
      'rings',
      rings.map((r) => [r.x, r.y, r.r, r.strong]),
      8,
    );
    gl.uniform3fv(g.at('prints'), prints);
    gl.bindVertexArray(this.shape);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.pictures.plain(now, eye, hour);
  }

  /** Whether any water can be seen. */
  private wet(eye: Eye, hw: number, hh: number): boolean {
    return this.ponds.some((w) => Math.abs(uOf(...w.at) - eye.u) < hw + w.r && Math.abs(vOf(...w.at) - eye.v) < hh + w.r);
  }
  /** The lamps whose light may be seen: no more than the shader can take. */
  private nearest(eye: Eye): readonly Lamp[] {
    const away = (l: Lamp): number => Math.hypot(uOf(l.x, l.y) - eye.u, vOf(l.x, l.y) - eye.v);
    return this.lamps.length > 16 ? [...this.lamps].sort((a, b) => away(a) - away(b)) : this.lamps;
  }
}
