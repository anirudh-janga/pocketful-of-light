import * as THREE from 'three';
import { light } from './light.ts';
import { BASE, COPY, EVEN, NOISE, PENCIL, SHADE } from './shaders/finish.ts';
// Finishes the 3D view like a drawing: soft pencil outlines in a warm brown, and a little
// glow. No filter ever blurs the picture: what is drawn stays sharp.
export interface Finish { w: number; h: number; lamp: number }
type Pass = 'shade' | 'even' | 'base' | 'pencil' | 'copy';

export class Painter {
  /** soft shade in corners; the first thing to go on a slow machine */
  shade = true;
  /** edges smoothed while they are drawn, or after. An iPhone's chip slows down badly when it has to do the first with many triangles */
  whole = true;
  /** nothing is done to the picture after it is drawn: to find out what that costs */
  bare = false;
  /** true for things smaller than a table */
  small = false;
  readonly clouds = { value: 1 };
  private readonly r: THREE.WebGLRenderer;
  private readonly cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private readonly scene = new THREE.Scene();
  private readonly u;
  private readonly pass: Record<Pass, THREE.ShaderMaterial>;
  private to: Record<'src' | 'base' | 'out' | 'dim' | 'dim2', THREE.WebGLRenderTarget> | null = null;
  private samples = 4;
  private w = 0;
  private h = 0;

  constructor(renderer: THREE.WebGLRenderer) {
    this.r = renderer;
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    const none = (): { value: THREE.Texture | null } => ({ value: null });
    this.u = {
      tSrc: none(), tDepth: none(), tBase: none(), tInk: none(), tAO: none(), uAO: { value: 1 }, uR: { value: 1 },
      uPx: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2(0.1, 1500) }, uTan: { value: new THREE.Vector2() },
      uOff: { value: new THREE.Vector2() }, uSmooth: { value: 0 }, uDark: { value: 0 }, uDay: { value: 0 }, uExp: { value: 1 },
      uInv: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uMistC: { value: new THREE.Color() },
      uMist: light.uMist, uTime: light.uTime, uClouds: this.clouds,
    };
    const make = (body: string): THREE.ShaderMaterial => new THREE.ShaderMaterial({
      uniforms: this.u, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc,tDepth,tBase,tInk; uniform vec2 uPx,uNF;
        uniform float uDark,uDay,uExp; ${NOISE}\n${body}`,
    });
    this.pass = { shade: make(SHADE), even: make(EVEN), base: make(BASE), pencil: make(PENCIL), copy: make(COPY) };
  }

  private size(w: number, h: number): NonNullable<typeof this.to> {
    const samples = this.whole ? 4 : 0;
    if (this.to && this.w === w && this.h === h && this.samples === samples) return this.to;
    [this.w, this.h, this.samples] = [w, h, samples];
    for (const t of Object.values(this.to ?? {})) t.dispose();
    const type = THREE.HalfFloatType;
    const plain = (o = {}): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, ...o });
    const half = (): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2), { depthBuffer: false, type });
    this.to = {
      src: plain({ type, depthBuffer: true, samples, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }),
      base: plain({ type, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), out: plain(), dim: half(), dim2: half(),
    };
    this.u.uPx.value.set(1 / w, 1 / h);
    return this.to;
  }

  private run(p: Pass, to: THREE.WebGLRenderTarget | null): void {
    this.quad.material = this.pass[p];
    this.r.setRenderTarget(to);
    this.r.render(this.scene, this.cam);
  }

  /** Paints onto the screen. */
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, { w, h, lamp }: Finish): void {
    const { u, r } = this;
    const t = this.size(w, h);
    // how a picture is developed for the hour: by day a little darker, so colours keep their depth
    u.uExp.value = 0.92 - 0.15 * Math.max(0, 1 - lamp / 0.6);
    u.uDay.value = Math.max(0, 1 - lamp / 0.9);
    u.uDark.value = Math.min(1, lamp / 2.2);
    u.uNF.value.set(cam.near, cam.far);
    u.uInv.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse);
    u.uEye.value.copy(cam.position);
    u.uMistC.value.copy(light.uFog.value).lerp(light.uLit.value, 0.4).multiplyScalar(0.95);
    u.uR.value = this.small ? 0.3 : 1;
    r.setRenderTarget(t.src);
    r.render(scene, cam);
    u.tSrc.value = t.src.texture;
    u.tDepth.value = t.src.depthTexture;
    u.uSmooth.value = this.whole ? 0 : 1;
    if (this.bare) {
      u.tInk.value = t.src.texture;
      this.run('copy', null);
      return;
    }
    u.uAO.value = this.shade ? 0.9 : 0;
    if (this.shade) {
      const e = cam.projectionMatrixInverse.elements;
      u.uTan.value.set(e[0], e[5]);
      u.uOff.value.set(e[12], e[13]);
      this.run('shade', t.dim);
      u.tInk.value = t.dim.texture;
      this.run('even', t.dim2);
      u.tAO.value = t.dim2.texture;
    }
    this.run('base', t.base);
    u.tBase.value = t.base.texture;
    this.run('pencil', t.out);
    u.tInk.value = t.out.texture;
    this.run('copy', null);
    r.setRenderTarget(null);
  }
}
