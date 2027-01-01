import { HEAD } from '../camera/shaders.js';
import { artOf, part } from '../camera/readers.js';
import { hang, program, UNIT } from './chip.ts';
import type { Box, Eye } from './look.ts';
import type { Look } from './list.ts';
// A neighbor: a flat drawing that turns to face you, drawn anew from each side. Faces lie over the body as patches.
type GL = WebGL2RenderingContext;
/** x, y, width and height in the drawing, then left and top as they stand, and dots to a unit. */
type Cut = readonly [number, number, number, number, number, number, number];
interface View { file: string; size: [number, number]; body: Cut; moods: Record<string, Cut> }

export const MOODS = ['Calm', 'Smiling', 'Laughing', 'Surprised'] as const;
const FACE: Record<(typeof MOODS)[number], string | null> = { Calm: null, Smiling: 'smile', Laughing: 'laugh', Surprised: 'surprised' };

const V = `${HEAD}layout(location=0) in vec2 p;uniform vec4 cut,put;uniform vec2 size;uniform float turned;out vec2 t;out float z;
void main(){vec2 k=p*.5+.5;t=(cut.xy+vec2(k.x,1.-k.y)*cut.zw)/size;float x=mix(put.x,put.y,k.x);gl_Position=seen(vec3(x*cos(turned),-x*sin(turned),mix(put.w,put.z,k.y)));z=gl_Position.w;}`;
const F = `${HEAD}in vec2 t;in float z;uniform sampler2D face;uniform float soft;out vec4 o;
void main(){vec4 c=texture(face,t,-.6);if(soft<.5&&c.a<.5||c.a<.02)discard;vec3 n=c.rgb*vec3(.55,.52,.58);vec3 d=c.rgb*vec3(1.05,1.01,.96);
d=light(d,n);d*=mix(vec3(1.,.965,1.02),vec3(1),dusk);float m=max(d.r,max(d.g,d.b));if(m>.78*c.a)d*=(.78*c.a+.21*c.a*(1.-exp(-(m-.78*c.a)/(.21*c.a))))/m;
o=soft<.5?vec4(air(d/max(c.a,.01),z),far(z)):vec4(d,c.a);}`;
/** A soft shadow under the feet, as there is no model that could throw one. */
const SPOT_V = `${HEAD}layout(location=0) in vec2 p;uniform vec2 sun;out vec2 t;void main(){t=p;vec2 a=normalize(sun),b=vec2(-a.y,a.x);vec2 w=-a*(p.y*.62+.46)+b*p.x*.20;gl_Position=seen(vec3(w,.012));}`;
const SPOT_F = `${HEAD}in vec2 t;out vec4 o;void main(){float r=length(t*vec2(1.,1.+.35*max(t.y,0.)));o=vec4(0,0,0,.50*smoothstep(1.,.25,r)*(1.-.75*dusk));}`;

/** Which drawing to show: eight sides, and two more in front. Only some poses are drawn all the way round. */
export function viewFor(pose: string, toward: number, has: (view: string) => boolean): string {
  const k = ((toward / (Math.PI / 4)) % 8 + 8) % 8, half = Math.round(k * 2) / 2 % 8;
  for (const side of [half, Math.round(k) % 8]) if (has(`${side}_${pose}`)) return `${side}_${pose}`;
  // from behind, a pose that is drawn from the front alone shows its nearest side
  const near = k > 2 && k < 5 ? 5 : 7;
  return has(`${near}_${pose}`) ? `${near}_${pose}` : '6_idle';
}

export function makePerson(gl: GL, redraw: () => void) {
  const P = program(gl, V, F), S = program(gl, SPOT_V, SPOT_F), quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  let views: Record<string, View> = {};
  let held = new Map<string, WebGLTexture | null>();
  let last: string | null = null;
  let bytes = 0;
  const fetchView = async (name: string): Promise<void> => {
    if (held.has(name)) return;
    const mine = held;
    mine.set(name, null);
    try {
      const raw = await part(views[name].file, 'folk/');
      const im = await createImageBitmap(new Blob([raw], { type: 'image/webp' }), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
      if (mine !== held) { im.close(); return; }
      bytes += raw.byteLength;
      const t = gl.createTexture();
      hang(gl, UNIT.face, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
      im.close();
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      mine.set(name, t);
      redraw();
    } catch (e) {
      mine.delete(name);
      throw e;
    }
  };
  /** What is seen from here. */
  const wanted = (e: Eye, pose: string): string => viewFor(pose, -Math.PI / 2 + e.yaw, (v) => v in views);
  const now = (e: Eye, pose: string): string | null => {
    const name = wanted(e, pose);
    if (!held.has(name)) fetchView(name).catch(console.error);
    return last = held.get(name) ? name : last && held.get(last) ? last : null;
  };
  return {
    get bytes() { return bytes; },
    async meet(id: string, e: Eye, look: Look | undefined): Promise<Box> {
      this.leave();
      const mine = held, r = await fetch(artOf(`folk/${id}-fine.json`));
      if (!r.ok) throw new Error(`The drawings of ${id} did not come`);
      const list = await r.json() as { views: Record<string, View> };
      if (mine !== held) return { low: [0, 0, 0], high: [0, 0, 0] };
      views = list.views;
      const pose = look?.pose ?? 'idle';
      await fetchView(wanted(e, pose));
      const tops = Object.entries(views).filter(([k]) => k.endsWith(`_${pose}`)).map(([, v]) => v.body);
      const wide = Math.max(...tops.map((b) => Math.max(-b[4], b[4] + b[2] / b[6])));
      return { low: [-wide, -.1, 0], high: [wide, .1, Math.max(...tops.map((b) => b[5]))] };
    },
    leave(): void {
      for (const t of held.values()) gl.deleteTexture(t);
      held = new Map();
      views = {};
      last = null;
      bytes = 0;
    },
    /** True once the drawing for this side is here. */
    ready: (e: Eye, pose: string): boolean => !!held.get(wanted(e, pose)),
    shadow(set: (p: typeof S) => void, sun: readonly [number, number]): void {
      set(S);
      gl.uniform2f(S.at('sun'), ...sun);
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    draw(set: (p: typeof P) => void, e: Eye, pose: string, mood: (typeof MOODS)[number], soft: boolean): void {
      const name = now(e, pose);
      if (!name) return;
      const v = views[name];
      set(P);
      hang(gl, UNIT.face, held.get(name)!);
      gl.uniform2f(P.at('size'), ...v.size);
      gl.uniform1f(P.at('turned'), e.yaw);
      gl.uniform1f(P.at('soft'), soft ? 1 : 0);
      gl.bindVertexArray(quad);
      const patch = v.moods[FACE[mood] ?? ''];
      for (const c of patch ? [v.body, patch] : [v.body]) {
        gl.uniform4f(P.at('cut'), c[0], c[1], c[2], c[3]);
        gl.uniform4f(P.at('put'), c[4], c[4] + c[2] / c[6], c[5], c[5] - c[3] / c[6]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    },
  };
}
