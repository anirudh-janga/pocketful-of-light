// The few things a painted page asks of the graphics chip.
export type GL = WebGL2RenderingContext;

export interface Program {
  use(): void;
  at: (name: string) => WebGLUniformLocation | null;
  id: WebGLProgram;
}

export function program(gl: GL, vertex: string, fragment: string): Program {
  const id = gl.createProgram();
  for (const [kind, text] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, text);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    gl.attachShader(id, s);
  }
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(id) ?? 'program');
  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    id,
    use: () => gl.useProgram(id),
    at: (name) => {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(id, name));
      return places.get(name)!;
    },
  };
}

/** A picture that can be laid side by side without end. */
export function tiles(gl: GL, picture: ImageBitmap): WebGLTexture {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  picture.close();
  return t;
}

const still = (gl: GL): void => {
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
};

/** Numbers as a picture, read smoothly between its cells. */
export function numbers(gl: GL, wide: number, high: number, cells: Float32Array): WebGLTexture {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, wide, high, 0, gl.RGBA, gl.FLOAT, cells);
  still(gl);
  return t;
}

/** Some rows of those numbers are others now. */
export function renumber(gl: GL, t: WebGLTexture, wide: number, [from, to]: readonly [number, number], cells: Float32Array): void {
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, from, wide, to - from, gl.RGBA, gl.FLOAT, cells, from * wide * 4);
}

/** Something to draw into first and to read from afterward. */
export class Sheet {
  readonly texture: WebGLTexture;
  private readonly frame: WebGLFramebuffer;
  wide = 0;
  high = 0;
  private readonly gl: GL;

  constructor(gl: GL) {
    this.gl = gl;
    this.texture = gl.createTexture();
    this.frame = gl.createFramebuffer();
  }
  /** Draws go here from now on, and it is empty. */
  open(wide: number, high: number): void {
    const { gl } = this;
    if (wide !== this.wide || high !== this.high) {
      this.wide = wide;
      this.high = high;
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, wide, high, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      still(gl);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.viewport(0, 0, wide, high);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
}

/** The corners of a shape, for a program's `p`. */
export function corners(gl: GL, data: number[], id: WebGLProgram): WebGLVertexArrayObject {
  const v = gl.createVertexArray();
  gl.bindVertexArray(v);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(id, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  return v;
}
