import type { GL } from './gpu.ts';
// All pictures of things that stand about, on a few large sheets. So the whole garden is drawn in one go, from far to near.
const SIDE = 2048;
const GAP = 8;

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
  private readonly shelves: Shelf[] = [];
  private readonly used: number[] = [];
  private readonly layers: number;

  constructor(layers: number) {
    this.layers = layers;
  }
  find(w: number, h: number): Cell | null {
    const W = w + GAP;
    const H = h + GAP;
    const fits = this.shelves.filter((s) => s.h >= H && s.h <= H * 1.35 + 24 && s.x + w <= SIDE).sort((a, b) => a.h - b.h)[0];
    const shelf = fits ?? this.build(H);
    if (!shelf || w > SIDE) return null;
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
}

export class Atlas {
  readonly texture: WebGLTexture;
  private room: Room;
  private stale = false;
  private readonly gl: GL;

  constructor(gl: GL, layers: number) {
    this.gl = gl;
    this.texture = gl.createTexture();
    this.room = new Room(layers);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texture);
    // four steps of smaller copies are enough for the farthest view, and keep neighbors on a sheet apart
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 4, gl.RGBA8, SIDE, SIDE, layers);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.CLAMP_TO_EDGE);
  }
  /** Puts a picture on a sheet, or says null when there is no room left. */
  add(picture: ImageBitmap): Cell | null {
    const { gl } = this;
    const cell = this.room.find(picture.width, picture.height);
    if (cell) {
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, cell.x, cell.y, cell.layer, cell.w, cell.h, 1, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      this.stale = true;
    }
    picture.close();
    return cell;
  }
  /** Makes the smaller copies once, after everything that came in since the last picture was drawn. */
  settle(): void {
    if (!this.stale) return;
    this.stale = false;
    this.gl.bindTexture(this.gl.TEXTURE_2D_ARRAY, this.texture);
    this.gl.generateMipmap(this.gl.TEXTURE_2D_ARRAY);
  }
}
export const SHEET = SIDE;
