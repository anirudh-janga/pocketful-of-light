import type { Model } from '../camera/readers.js';
// A short stretch of track, so that the train stands on something: sleepers, each a little different, and two rails.
type GL = WebGL2RenderingContext;
type RGB = readonly [number, number, number];
/** What a surface is made of, as the camera's shader counts it. */
const WOOD = 1, METAL = 3;
const LONG = 15, STEP = .62, GAUGE = .435;
/** The sun lights the top, and one side more than the other. */
const LIT = [.52, .78, .46, .86, 1, .4];

export function rails(gl: GL): Model {
  const corners: number[][] = [], ends: number[] = [];
  const box = ([x, y, z]: RGB, [w, d, h]: RGB, color: RGB, kind: number, lie: number): void => {
    for (let f = 0; f < 6; f++) {
      const axis = f >> 1, side = f & 1 ? 1 : -1, a = (axis + 1) % 3, b = (axis + 2) % 3, from = corners.length;
      for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const q = [0, 0, 0];
        q[axis] = side; q[a] = s; q[b] = t;
        const lit = LIT[f] * 255;
        corners.push([x + q[0] * w, y + q[1] * d, z + q[2] * h, ...color.map((c) => c * lit), kind, ...color.map((c, k) => c * lit * [.3, .36, .55][k]), lie]);
      }
      ends.push(from, from + 1, from + 2, from, from + 2, from + 3);
    }
  };
  const ALONG = 1, ACROSS = 128; // which way the grain runs
  for (let k = -Math.floor(LONG / STEP); k <= LONG / STEP; k++) {
    const wild = (n: number): number => { const v = Math.sin(k * 12.9 + n * 78.2) * 43758.5; return v - Math.floor(v) - .5; };
    const tone = 1 + wild(1) * .25;
    box([k * STEP + wild(2) * .05, wild(3) * .05, .035], [.12 + wild(4) * .015, .82 + wild(5) * .05, .045], [.50 * tone, .39 * tone, .30 * tone], WOOD, ACROSS);
  }
  for (const y of [-GAUGE, GAUGE]) {
    box([0, y, .10], [LONG, .055, .02], [.42, .31, .26], METAL, ALONG);
    box([0, y, .15], [LONG, .018, .04], [.38, .30, .27], METAL, ALONG);
    box([0, y, .188], [LONG, .034, .012], [.66, .66, .68], METAL, ALONG);
  }
  const data = new ArrayBuffer(corners.length * 16), s = new Int16Array(data), c = new Uint8Array(data);
  corners.forEach((q, i) => {
    for (let k = 0; k < 3; k++) s[i * 8 + k] = Math.round(q[k] * 1024);
    for (let k = 0; k < 8; k++) c[i * 16 + 8 + k] = Math.min(255, q[3 + k]);
  });
  const o = gl.createVertexArray();
  gl.bindVertexArray(o);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.SHORT, false, 16, 0);
  for (const k of [1, 2]) {
    gl.enableVertexAttribArray(k);
    gl.vertexAttribPointer(k, 4, gl.UNSIGNED_BYTE, true, 16, 4 + k * 4);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ends), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { o, ni: ends.length, type: gl.UNSIGNED_SHORT };
}
