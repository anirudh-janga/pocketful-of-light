import { program } from '../garden/gpu.ts';
import type { GL, Program } from '../garden/gpu.ts';
import type { Hour } from '../garden/pictures.ts';
import type { Eye } from '../garden/pictures.ts';
import { LIGHT } from '../garden/shaders.ts';
import { fileOf } from './album.ts';
import type { Shot } from './album.ts';
import { cornersOf, fill } from './frames.ts';
import type { Walls } from './frames.ts';
// Draws the player's pictures into the frames, leaning with the wall, lit by the same hour as the room.
const MOST = 768; // dots along the longer side: more cannot be seen from across the room

const V = `#version 300 es
in vec2 p;uniform vec2 corner[4];uniform vec4 cam,part;out vec2 uv,at;
void main(){int k=int(p.x+2.*p.y+.5);at=p;uv=part.xy+p*part.zw;gl_Position=vec4((corner[k]-cam.xy)*cam.zw,0,1);}`;
const F = `#version 300 es
precision highp float;
in vec2 uv,at;out vec4 o;uniform sampler2D print;
${LIGHT}
void main(){vec3 c=texture(print,uv).rgb;
 // the frame's own shade along its top and left, and a breath of the window on the glass
 float edge=min(1.,min(at.x*14.,at.y*14.)+.55);float glass=smoothstep(.16,.0,abs(at.x+at.y*.6-.62))*.07*(1.-dusk);
 vec3 d=c*.90*edge+glass;o=vec4(light(d,c*vec3(.62,.50,.40)*edge),1);}`;

export class Hanging {
  private readonly gl: GL;
  private readonly walls: Walls;
  private readonly how: Program;
  private readonly shape: WebGLVertexArrayObject;
  private readonly prints: ({ texture: WebGLTexture; part: number[] } | null)[];

  constructor(gl: GL, walls: Walls) {
    this.gl = gl;
    this.walls = walls;
    this.prints = walls.frames.map(() => null);
    this.how = program(gl, V, F);
    this.shape = gl.createVertexArray();
    gl.bindVertexArray(this.shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(this.how.id, 'p');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  }

  has(frame: number): boolean {
    return !!this.prints[frame];
  }

  /** Puts a picture into a frame, or takes out what was there. */
  async hang(frame: number, shot: Shot | null): Promise<void> {
    const { gl } = this;
    let next: (typeof this.prints)[number] = null;
    if (shot) {
      const k = Math.min(1, MOST / Math.max(shot.w, shot.h));
      const small = { resizeWidth: Math.round(shot.w * k), resizeHeight: Math.round(shot.h * k), resizeQuality: 'high' } as const;
      const picture = await createImageBitmap(fileOf(shot), small);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
      next = { texture, part: fill(picture.width, picture.height, this.walls.frames[frame]) };
      picture.close();
    }
    const before = this.prints[frame];
    this.prints[frame] = next;
    if (before) gl.deleteTexture(before.texture);
  }

  draw(eye: Eye, hour: Hour): void {
    const { gl, how } = this;
    how.use();
    gl.bindVertexArray(this.shape);
    gl.uniform4f(how.at('cam'), eye.u, eye.v, (2 * eye.zoom) / gl.drawingBufferWidth, (2 * eye.zoom) / gl.drawingBufferHeight);
    gl.uniform1f(how.at('dusk'), hour.dusk);
    gl.uniform3fv(how.at('day'), hour.day);
    gl.uniform1i(how.at('print'), 0);
    gl.activeTexture(gl.TEXTURE0);
    this.prints.forEach((p, k) => {
      if (!p) return;
      gl.bindTexture(gl.TEXTURE_2D, p.texture);
      gl.uniform4fv(how.at('part'), p.part);
      gl.uniform2fv(how.at('corner'), cornersOf(this.walls, this.walls.frames[k]).flat());
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }
}
