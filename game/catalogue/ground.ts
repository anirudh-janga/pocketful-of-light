import { FULL_V, NOISE } from '../camera/shaders.js';
import { hang, program, sheet, UNIT } from './chip.ts';
import type { Sheet } from './chip.ts';
import { PAINTED_SUN, village } from './look.ts';
import type { V3 } from './look.ts';
import type { Piece } from './pieces.ts';
// The patch of meadow that everything stands on. The camera's own ground and grass are drawn from pictures of the land,
// so this paints such pictures: the shadow of the thing first, then a lawn with that shadow on it.
type GL = WebGL2RenderingContext;

/** How far the stones of a track reach to each side, and how tall the grass is, from 0 to 1. */
export interface Lawn { bed: number; tall: number }

/** How wide the land is that the camera's shaders know, and the patch around the thing that is painted finely. */
const LAND = 104;
const SHADE = 1024, FINE = 2048;

/** Lays a model flat: red is where it keeps the sun off, green where it is close above the ground, blue where it touches it. */
const SHADE_V = `#version 300 es
layout(location=0) in vec3 p;uniform vec3 org,sun;uniform vec4 way;uniform float scale,size;uniform vec2 yaw;out float z;
void main(){vec3 q=p/scale;q.xy*=way.z;q.y*=way.w;q=vec3(q.x*way.x-q.z*way.y,q.y,q.x*way.y+q.z*way.x);q.xy=vec2(q.x*yaw.x-q.y*yaw.y,q.x*yaw.y+q.y*yaw.x);q+=org;
z=max(q.z,0.);gl_Position=vec4((q.xy-sun.xy*z)/size*2.,0.,1.);}`;
const SHADE_F = `#version 300 es
precision highp float;in float z;uniform float high;out vec4 o;void main(){o=high>.5?vec4(1,0,0,1):vec4(0,exp(-z*2.2),step(z,.16),1);}`;

/** Paints the lawn by day (upper half) and by lamplight (lower half), for the square that starts at has.xy and is has.z wide. */
const LAWN_F = `#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D mask;uniform vec3 has;uniform float size,bed,cut,tall;${NOISE}
vec4 shade(vec2 w,float soft){vec2 m=w/size+.5;vec4 s=vec4(0);if(m.x<0.||m.y<0.||m.x>1.||m.y>1.)return s;for(int i=0;i<12;i++){float a=float(i)*2.4,r=sqrt(float(i)+.5)/3.5;s+=textureLod(mask,m+vec2(cos(a),sin(a))*r*soft/size,2.);}return s/12.;}
void main(){vec2 t=q*.5+.5;bool night=t.y>.5;vec2 w=has.xy+vec2(t.x,1.-fract(t.y*2.))*has.z;
 if(cut>.5){vec2 v=(t-.5)*${LAND}.;vec4 s=shade(v,.16);float h=.11+.09*vn(v*.7)+.06*vn(v*2.3);h*=tall*(1.-smoothstep(.02,.30,s.b));if(bed>0.)h*=smoothstep(bed,bed+.5,abs(v.y)+.25*vn(v*2.));o=vec4(36./255.,h*420./255.,0,1);return;}
 vec3 c=mix(vec3(.37,.47,.20),vec3(.49,.55,.26),fb(w*.55));c*=.86+.28*fb(w*2.7+4.);c=mix(c,vec3(.55,.56,.30),.35*smoothstep(.55,.8,vn(w*.33+9.)));
 if(bed>0.){float e=1.-smoothstep(bed-.25,bed+.12,abs(w.y)+.22*(vn(w*3.)-.5));vec3 g=vec3(.50,.46,.42)*(.72+.45*vn(w*17.)*vn(w*31.+3.)+.2*vn(w*9.));c=mix(c,g,e);}
 vec4 s=shade(w,.10),n=shade(w,.7);float sun=max(smoothstep(.08,.85,s.r),.0),near_=max(n.g,s.b);
 o=night?vec4(c*vec3(.56,.80,.86)*(1.-.62*near_),1):vec4(c*mix(vec3(1),vec3(.44,.50,.62),sun)*(1.-.42*near_),1);}`;

export function makeGround(gl: GL) {
  const P = { shade: program(gl, SHADE_V, SHADE_F), lawn: program(gl, FULL_V, LAWN_F) };
  const steps = Math.log2(SHADE) + 1;
  const mask = sheet(gl, UNIT.mask, SHADE, SHADE, gl.RGBA8, steps);
  const fine = sheet(gl, UNIT.near_, FINE, FINE * 2, gl.RGBA8, 12);
  const wide = sheet(gl, UNIT.whole, 1040, 2080, gl.RGBA8, 11);
  const land = sheet(gl, UNIT.land, 1024, 1024, gl.RGBA8);
  const river = sheet(gl, UNIT.river, 1, 1, gl.RGBA8);
  gl.bindFramebuffer(gl.FRAMEBUFFER, river.frame);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  let size = 20;

  function shadows(pieces: readonly Piece[], all: WebGLVertexArrayObject): void {
    gl.bindFramebuffer(gl.FRAMEBUFFER, mask.frame);
    gl.viewport(0, 0, SHADE, SHADE);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    const p = P.shade, [x, y, z] = village(PAINTED_SUN);
    gl.useProgram(p.g);
    gl.uniform1f(p.at('size'), size);
    for (const sun of [[x / z, y / z, 1], [0, 0, 0]]) {
      gl.uniform3f(p.at('sun'), sun[0], sun[1], 0);
      gl.uniform1f(p.at('high'), sun[2]);
      for (const q of pieces) {
        gl.uniform3f(p.at('org'), ...q.at);
        gl.uniform1f(p.at('scale'), q.scale);
        gl.uniform4f(p.at('way'), Math.cos(q.roll), Math.sin(q.roll), q.turn, q.mirror);
        gl.uniform2f(p.at('yaw'), Math.cos(q.yaw), Math.sin(q.yaw));
        gl.bindVertexArray(q.model.o);
        // a tree is made to stand in many places at once, and one is enough here
        gl.drawElementsInstanced(gl.TRIANGLES, q.model.ni, q.model.type, 0, 1);
      }
    }
    gl.blendEquation(gl.FUNC_ADD);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(all);
    hang(gl, UNIT.mask, mask.picture);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  function paint(s: Sheet, unit: number, has: V3, { bed, tall }: Lawn, cut: boolean): void {
    const p = P.lawn;
    gl.useProgram(p.g);
    gl.bindFramebuffer(gl.FRAMEBUFFER, s.frame);
    gl.viewport(0, 0, s.w, s.h);
    gl.uniform3f(p.at('has'), ...has);
    gl.uniform1f(p.at('size'), size);
    gl.uniform1f(p.at('bed'), bed);
    gl.uniform1f(p.at('tall'), tall);
    gl.uniform1f(p.at('cut'), cut ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!cut) {
      hang(gl, unit, s.picture);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
  }
  return {
    /** The square with the fine picture: where it starts, and how wide it is. */
    get has(): readonly [number, number, number, number] { return [-size / 2, -size / 2, size, 1]; },
    /** Paints the meadow under these pieces. `all` is a triangle over the whole picture; `wide` how far the thing reaches. */
    lay(pieces: readonly Piece[], all: WebGLVertexArrayObject, reachOut: number, lawn: Lawn): void {
      size = Math.max(7, Math.min(44, reachOut));
      shadows(pieces, all);
      paint(fine, UNIT.near_, [-size / 2, -size / 2, size], lawn, false);
      paint(wide, UNIT.whole, [-LAND / 2, -LAND / 2, LAND], lawn, false);
      paint(land, UNIT.land, [0, 0, 0], lawn, true);
    },
    hang(): void {
      for (const [s, unit] of [[fine, UNIT.near_], [wide, UNIT.whole], [land, UNIT.land], [river, UNIT.river]] as const) hang(gl, unit, s.picture);
    },
  };
}
