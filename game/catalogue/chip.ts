import type { Model } from '../camera/readers.js';
import type { Box, V3 } from './look.ts';
// Small helpers for the graphics chip.
type GL = WebGL2RenderingContext;

/** Which picture hangs on which hook. The camera's shaders know them by these names. */
export const UNIT = {
  face: 11, shot: 12, near_: 13, whole: 14, land: 15, hills: 16, hillsB: 17, skinD: 18, skinN: 19, skinS: 20, real: 21, leaves: 22, deepness: 23, river: 24, mask: 25,
} as const;

export interface Program { g: WebGLProgram; at(name: string): WebGLUniformLocation | null }
export function program(gl: GL, vertex: string, fragment: string): Program {
  const g = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, text);
    gl.compileShader(s);
    gl.attachShader(g, s);
  }
  gl.bindAttribLocation(g, 0, 'p');
  gl.linkProgram(g);
  if (!gl.getProgramParameter(g, gl.LINK_STATUS)) {
    throw new Error((gl.getAttachedShaders(g) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n') || (gl.getProgramInfoLog(g) ?? ''));
  }
  const known = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string): WebGLUniformLocation | null => {
    if (!known.has(name)) known.set(name, gl.getUniformLocation(g, name));
    return known.get(name)!;
  };
  gl.useProgram(g);
  for (const [name, unit] of Object.entries(UNIT)) gl.uniform1i(at(name), unit);
  return { g, at };
}

export function hang(gl: GL, unit: number, picture: WebGLTexture, kind: number = gl.TEXTURE_2D): void {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(kind, picture);
}

/** An empty picture to draw on, and the frame that draws on it. */
export interface Sheet { w: number; h: number; picture: WebGLTexture; frame: WebGLFramebuffer }
export function sheet(gl: GL, unit: number, w: number, h: number, kind: number, steps = 1, smooth = true): Sheet {
  const picture = gl.createTexture(), frame = gl.createFramebuffer();
  hang(gl, unit, picture);
  gl.texStorage2D(gl.TEXTURE_2D, steps, kind, w, h);
  const set = (k: number, v: number): void => gl.texParameteri(gl.TEXTURE_2D, k, v);
  set(gl.TEXTURE_MIN_FILTER, smooth ? (steps > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR) : gl.NEAREST);
  set(gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST);
  set(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  set(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  const deep = kind === gl.DEPTH_COMPONENT24;
  gl.framebufferTexture2D(gl.FRAMEBUFFER, deep ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
  return { w, h, picture, frame };
}

const buffersOf = (gl: GL, m: Model): WebGLBuffer[] => {
  gl.bindVertexArray(m.o);
  const all = new Set<WebGLBuffer>();
  for (let k = 0; k < 8; k++) {
    const b = gl.getVertexAttrib(k, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer | null;
    if (b) all.add(b);
  }
  const ends = gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING) as WebGLBuffer | null;
  if (ends) all.add(ends);
  gl.bindVertexArray(null);
  return [...all];
};
/** Gives back a model and what it held, apart from what another model still needs. */
export function drop(gl: GL, m: Model, kept?: Model): void {
  const keep = kept ? buffersOf(gl, kept) : [];
  for (const b of buffersOf(gl, m)) if (!keep.includes(b)) gl.deleteBuffer(b);
  gl.deleteVertexArray(m.o);
}

/** How far a model reaches, read back from its corners. They are whole numbers, `scale` of them to a unit. */
export function reach(gl: GL, m: Model, scale: number): Box {
  gl.bindVertexArray(m.o);
  const corners = gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING) as WebGLBuffer;
  const step = (gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_STRIDE) as number) / 2;
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  const all = new Int16Array((gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE) as number) / 2);
  gl.getBufferSubData(gl.ARRAY_BUFFER, 0, all);
  const low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9];
  for (let i = 0; i < all.length; i += step) {
    for (let k = 0; k < 3; k++) {
      const v = all[i + k] / scale;
      if (v < low[k]) low[k] = v;
      if (v > high[k]) high[k] = v;
    }
  }
  return { low: low as unknown as V3, high: high as unknown as V3 };
}
