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
}
/** Four numbers from 0 to 255 for each height. */
export interface FieldCover {
  /** the colour of the grass: red, green, blue; and 255, or less where leaves come down in autumn */
  grass: Uint8Array;
  /** how far to a lane, to a railway and to a home (255 is 8 units or more), and how long the grass is */
  map: Uint8Array;
}
export interface FieldPictures { tH: { value: THREE.Texture }; tCol: { value: THREE.Texture }; tMap: { value: THREE.Texture } }

/** Looks up the height and the pictures of a field on the graphics chip. */
export const fieldGlsl = ({ start, count, cell }: Field): string => {
  const from = start.toFixed(3);
  return `uniform highp sampler2D tH; uniform sampler2D tCol,tMap;
  float ground(vec2 p){ vec2 g=clamp((p-vec2(${from}))/${cell},vec2(0.),vec2(${count - 1}.)-.001);
  ivec2 i=ivec2(g); vec2 f=g-vec2(i);
  float a=texelFetch(tH,i,0).r,b=texelFetch(tH,i+ivec2(1,0),0).r;
  float c=texelFetch(tH,i+ivec2(0,1),0).r,d=texelFetch(tH,i+ivec2(1,1),0).r;
  return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }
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
  const tCol = soft(cover.grass);
  tCol.colorSpace = THREE.SRGBColorSpace;
  return { tH: { value: tall }, tCol: { value: tCol }, tMap: { value: soft(cover.map) } };
}
