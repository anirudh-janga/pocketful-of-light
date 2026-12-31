import * as THREE from 'three';
// A piece of land, as the style needs to know it: how high it is, and what grows where. Any
// project can hand one over, and gets our ground, grass and water on it.
export interface Field {
  /** heights stand on a square net: how many to a side, how far apart, and where the first one is */
  count: number;
  cell: number;
  start: number;
  /** how far across the land is */
  wide: number;
  /** row by row, along x */
  height: Float32Array;
  /** how high the land is at any spot */
  at(x: number, z: number): number;
  /** how far a spot is from the nearest lane, where grass is thicker. Without it, all of it may be. */
  lane?(x: number, z: number): number;
  /** how long the grass is left there, 0 to 1, the same as in the cover's `kept`. Without it, all of it is left to grow. */
  kept?(x: number, z: number): number;
}
/** Four numbers from 0 to 255 for each height. */
export interface FieldCover {
  /** the colour of the grass: red, green, blue; and 255, or less where leaves come down in autumn */
  grass: Uint8Array;
  /** how far to a lane, to a railway and to a home (255 is 8 units or more), and how long the grass is */
  map: Uint8Array;
  /**
   * Where lanes and built floors end. A square net of any fineness over the same land, two numbers to a
   * spot: how far to a lane (255 is 3 units or more), and to a floor that nothing grows through (1.5).
   */
  edge: Uint8Array;
  /** how long the grass is left by whoever mows or grazes it: 255 where nobody does. Without it, nobody does anywhere. */
  kept?: Uint8Array;
}
type Name = 'tH' | 'tCol' | 'tMap' | 'tEdge' | 'tKept';
export type FieldPictures = Record<Name, { value: THREE.Texture }>;

/** Looks up the height and the pictures of a field on the graphics chip. Needs GUST. */
export const fieldGlsl = ({ start, count, cell }: Field): string => {
  const from = start.toFixed(3);
  return `uniform highp sampler2D tH; uniform sampler2D tCol,tMap,tEdge,tKept;
  float ground(vec2 p){ vec2 g=clamp((p-vec2(${from}))/${cell},vec2(0.),vec2(${count - 1}.)-.001);
  ivec2 i=ivec2(g); vec2 f=g-vec2(i);
  float a=texelFetch(tH,i,0).r,b=texelFetch(tH,i+ivec2(1,0),0).r;
  float c=texelFetch(tH,i+ivec2(0,1),0).r,d=texelFetch(tH,i+ivec2(1,1),0).r;
  return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }
  vec2 edges(vec2 p){ // how far to a lane, whose edge wanders a little, and to a floor
    vec2 e=textureLod(tEdge,(p-vec2(${from}))/${((count - 1) * cell).toFixed(3)},0.).rg*vec2(3.,1.5);
    e.x+=(gn(p*1.1)-.5)*.24+(gn(p*3.5)-.5)*.05;
    return e; }
  vec2 landUv(vec2 p){ return ((p-vec2(${from}))/${cell}+.5)/${count}.; }`;
};

export function fieldPictures({ count: n, height }: Field, cover: FieldCover): FieldPictures {
  const soft = (d: Uint8Array): THREE.DataTexture => {
    const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  };
  const tall = new THREE.DataTexture(height as Float32Array<ArrayBuffer>, n, n, THREE.RedFormat, THREE.FloatType);
  tall.minFilter = tall.magFilter = THREE.NearestFilter;
  tall.needsUpdate = true;
  const side = Math.sqrt(cover.edge.length / 2);
  const edge = new THREE.DataTexture(cover.edge as Uint8Array<ArrayBuffer>, side, side, THREE.RGFormat, THREE.UnsignedByteType);
  edge.minFilter = edge.magFilter = THREE.LinearFilter;
  edge.unpackAlignment = 1;
  edge.needsUpdate = true;
  const tCol = soft(cover.grass);
  tCol.colorSpace = THREE.SRGBColorSpace;
  const one = cover.kept ? n : 1;
  const kept = new THREE.DataTexture((cover.kept ?? new Uint8Array([255])) as Uint8Array<ArrayBuffer>, one, one, THREE.RedFormat, THREE.UnsignedByteType);
  kept.minFilter = kept.magFilter = THREE.LinearFilter;
  kept.unpackAlignment = 1;
  kept.needsUpdate = true;
  return { tKept: { value: kept }, tH: { value: tall }, tCol: { value: tCol }, tMap: { value: soft(cover.map) }, tEdge: { value: edge } };
}
