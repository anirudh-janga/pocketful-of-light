import type { GL } from './gpu.ts';
// All pictures of things that stand about, on a few large sheets. So the whole garden is drawn in one go, from far to near.
const SIDE = 2048;
const GAP = 8;
const STEPS = 3; // smaller copies of each picture, for the view from farther away: enough for the farthest, and neighbors stay apart
const REST = 2; // seconds that a sheet was not looked at before it may be cleared
const even = (n: number): number => Math.ceil(n / GAP) * GAP;

/** Where a picture lies: its sheet, its corner and its size, in dots. */
export interface Cell {
  layer: number;
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Shelf {
  layer: number;
  y: number;
  h: number;
  x: number;
}

/** Finds room for pictures: they stand on shelves, each as high as the first that was put there. */
export class Room {
  private shelves: Shelf[] = [];
  private readonly used: number[] = [];
  private readonly layers: number;

  constructor(layers: number) {
    this.layers = layers;
  }
  find(w: number, h: number): Cell | null {
    const W = even(w + GAP);
    const H = even(h + GAP);
    const fits = this.shelves.filter((s) => s.h >= H && s.h <= H * 1.35 + 24 && s.x + w <= SIDE).sort((a, b) => a.h - b.h)[0];
    const shelf = w > SIDE ? null : (fits ?? this.build(H));
    if (!shelf) return null;
    const cell = { layer: shelf.layer, x: shelf.x, y: shelf.y, w, h };
    shelf.x += W;
    return cell;
  }
  private build(h: number): Shelf | null {
    for (let layer = 0; layer < this.layers; layer++) {
      const y = this.used[layer] ?? 0;
      if (y + h > SIDE) continue;
      this.used[layer] = y + h;
      const s = { layer, y, h, x: 0 };
      this.shelves.push(s);
      return s;
    }
    return null;
  }
  /** Everything on a sheet may go. */
  clear(layer: number): void {
    this.shelves = this.shelves.filter((s) => s.layer !== layer);
    this.used[layer] = 0;
  }
}

export class Atlas {
  readonly texture: WebGLTexture;
  private readonly room: Room;
  private readonly gl: GL;
  private readonly from: WebGLFramebuffer;
  private readonly to: WebGLFramebuffer;
  /** When each sheet was last drawn from. */
  private readonly seen: number[];
  /** Whose pictures lie on a sheet that may be cleared, or null for a sheet that has to stay. */
  private readonly owners: (Set<() => void> | null)[];

  constructor(gl: GL, layers: number) {
    this.gl = gl;
    this.texture = gl.createTexture();
    this.from = gl.createFramebuffer();
    this.to = gl.createFramebuffer();
    this.room = new Room(layers);
    this.seen = Array<number>(layers).fill(0);
    this.owners = Array.from({ length: layers }, () => new Set<() => void>());
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texture);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, STEPS + 1, gl.RGBA8, SIDE, SIDE, layers);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.CLAMP_TO_EDGE);
  }

  /** Puts a picture on a sheet, or says null when there is no room left. With `gone`, the picture may be thrown out when it
   *  was not seen for a while and others need its room: then `gone` is called. */
  add(picture: ImageBitmap, gone?: () => void): Cell | null {
    const { width: w, height: h } = picture;
    let cell = this.room.find(w, h);
    if (!cell && this.makeRoom()) cell = this.room.find(w, h);
    if (cell) {
      this.copy(picture, cell);
      if (gone) this.owners[cell.layer]?.add(gone);
      else this.owners[cell.layer] = null;
      this.look(cell.layer);
    }
    picture.close();
    return cell;
  }
  /** A sheet is being drawn from. */
  look(layer: number): void {
    this.seen[layer] = performance.now() / 1000;
  }

  /** Clears the sheet that was not looked at for the longest time. */
  private makeRoom(): boolean {
    const before = performance.now() / 1000 - REST;
    const free = this.owners
      .flatMap((o, layer) => (o && this.seen[layer] < before ? [layer] : []))
      .sort((a, b) => this.seen[a] - this.seen[b]);
    if (!free.length) return false;
    const [layer] = free;
    const gone = this.owners[layer]!;
    this.owners[layer] = new Set();
    this.room.clear(layer);
    for (const tell of gone) tell();
    return true;
  }

  /** Lays a picture on its sheet, with clear space about it, and its smaller copies with it. */
  private copy(picture: ImageBitmap, c: Cell): void {
    const { gl } = this;
    const attach = (fb: WebGLFramebuffer, target: GLenum, step: number): void => {
      gl.bindFramebuffer(target, fb);
      gl.framebufferTextureLayer(target, gl.COLOR_ATTACHMENT0, this.texture, step, c.layer);
    };
    const [w, h] = [even(c.w + GAP), even(c.h + GAP)];
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(c.x, c.y, w, h);
    gl.clearColor(0, 0, 0, 0);
    attach(this.to, gl.DRAW_FRAMEBUFFER, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.SCISSOR_TEST);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, c.x, c.y, c.layer, c.w, c.h, 1, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    for (let step = 1; step <= STEPS; step++) {
      const at = (by: number): [number, number, number, number] => [c.x >> by, c.y >> by, (c.x + w) >> by, (c.y + h) >> by];
      attach(this.from, gl.READ_FRAMEBUFFER, step - 1);
      attach(this.to, gl.DRAW_FRAMEBUFFER, step);
      gl.blitFramebuffer(...at(step - 1), ...at(step), gl.COLOR_BUFFER_BIT, gl.LINEAR);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}
export const SHEET = SIDE;
