import { Color, Vector3 } from 'three';

/** What a surface is, so that the studio can paint it: petals have streaks, leaves have veins, stems neither. */
const KIND = { plain: 0, petal: 1, broad: 2, strap: 3, stem: 4, grain: 5 } as const;
export type KindName = keyof typeof KIND;

/** One corner: where it is, how bright, how far to the flower's second color, and a color of its own with its strength. */
export interface Corner {
  p: Vector3;
  shade: number;
  edge?: number;
  own?: Color;
  mix?: number;
  t?: number;
  w?: number;
  photo?: [number, number];
}
/** What moves with the corner as the flower opens: `petal` is tinted by the flower's color; the rest is turned about its hinge. */
export interface Hold {
  petal?: boolean;
  color?: Color;
  hinge?: Vector3;
  axis?: Vector3;
  close?: number;
  kind?: KindName;
}

type Three<T> = [T, T, T];
export interface TriOptions {
  color: Color;
  petal?: boolean;
  shade?: Three<number>;
  edge?: Three<number>;
  own?: [Color?, Color?, Color?];
  n?: Vector3;
  ns?: Three<Vector3>;
  hinge?: Vector3;
  axis?: Vector3;
  close?: number;
  uvs?: Three<[number, number]>;
  glow?: number;
}
const UP = new Vector3(0, 1, 0);
const WHITE = new Color('#ffffff');
/** Numbers kept for each corner: color 3, tint, shade, edge, t, w, kind, photo 2, hinge 3, axis 3, close, petal, and which piece it is of. */
export const WIDE = 20;

/** Gathers a plant's surfaces, with what the painter and the game need at every corner. */
export class PlantMesh {
  pos: number[] = [];
  info: number[] = [];
  tris: number[] = [];
  /** Its leaves have their veins side by side (lilies, irises, grasses). */
  parallel = false;
  /** Grown for its leaves: what is drawn in plain white takes the plant's own color. */
  leafy = false;
  private piece = 0;
  private welded = new Map<string, number>();

  corner(c: Corner, h: Hold): number {
    const white = h.color === undefined || h.color.r + h.color.g + h.color.b > 2.999;
    const petal = h.petal ?? true;
    const tint = petal ? 1 - (c.own ? (c.mix ?? 1) : 0) : this.leafy && white ? 1 : 0;
    const own = petal ? (c.own ?? WHITE) : (h.color ?? WHITE);
    const at = h.hinge ?? c.p;
    const ax = h.axis ?? UP;
    this.pos.push(c.p.x, c.p.y, c.p.z);
    this.info.push(
      own.r,
      own.g,
      own.b,
      tint,
      c.shade,
      c.edge ?? 0,
      c.t ?? 0.5,
      c.w ?? 0,
      KIND[h.kind ?? (petal ? 'petal' : 'plain')],
    );
    this.info.push(...(c.photo ?? [-1, -1]), at.x, at.y, at.z, ax.x, ax.y, ax.z, h.close ?? 0, petal ? 1 : 0, this.piece);
    return this.pos.length / 3 - 1;
  }

  /** A smooth sheet through rows of corners. Rows that come round to where they began are joined with `round`. */
  sheet(rows: Corner[][], h: Hold, round = false) {
    this.piece++;
    const at = rows.map((row) => row.map((c) => this.corner(c, h)));
    for (let i = 0; i + 1 < at.length; i++) {
      const n = at[i].length;
      for (let j = 0; j < (round ? n : n - 1); j++) {
        const k = (j + 1) % n;
        this.tris.push(at[i][j], at[i + 1][j], at[i + 1][k], at[i][j], at[i + 1][k], at[i][k]);
      }
    }
  }

  /** One triangle, for the recipes that set their own. Corners that meet in one place and one color are one. */
  tri(a: Vector3, b: Vector3, c: Vector3, o: TriOptions) {
    const petal = o.petal ?? false;
    [a, b, c].forEach((p, i) => {
      const own = petal ? o.own?.[i] : undefined;
      const key = [p.x, p.y, p.z].map((v) => Math.round(v * 2e5)).join() + (own ?? o.color).getHexString() + petal;
      let at = this.welded.get(key);
      if (at === undefined) {
        const corner = { p, shade: o.shade?.[i] ?? 1, edge: o.edge?.[i], own, t: 0.5, w: 0.3 };
        at = this.corner(corner, {
          petal,
          color: o.color,
          hinge: o.hinge,
          axis: o.axis,
          close: o.close,
          kind: petal ? 'petal' : 'plain',
        });
        this.welded.set(key, at);
      }
      this.tris.push(at);
    });
  }

  get triangles() {
    return this.tris.length / 3;
  }
}
