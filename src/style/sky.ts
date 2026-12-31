import * as THREE from 'three';
import { dice } from '../lib/dice.ts';
import { TAU, mix } from '../lib/numbers.ts';
import type { V3 } from '../lib/matrix.ts';
import { light } from './light.ts';
import { TILT, daylight, moonAt, sunAt } from './hours.ts';
import type { Daylight } from './hours.ts';
import { DOME, DOME_VERTEX } from './shaders/dome.ts';
import { steady } from './steady.ts';
import { cloudCards } from './clouds.ts';
// Sky, sun, moon and the shadows they throw.
const FAR = 300; // how deep their pictures look, from the sun
/** A picture of the shadows round you: how far it reaches, how many dots across it is, and how far behind a thing
 * its shadow starts: enough to keep speckles off, too little to see. */
export interface Shade { reach: number; dots: number; gap: number }
export const WIDE: Shade = { reach: 50, dots: 3072, gap: 0.012 }; // about 10 cm to a dot
export const CLOSE: Shade = { reach: 8, dots: 2048, gap: 0.002 }; // about 2 cm: ears, posts, railings

const CLOSE_BY = 'close by';
/** Whether shadows are being drawn into the fine picture just now, which holds only what is near you. */
export const closeBy = (camera: THREE.Camera): boolean => camera.name === CLOSE_BY;
/** Whether a thing may throw a shadow into the fine picture. However far off, it may, if it stands between you and the sun. */
export function shadesNear(x: number, y: number, z: number, size: number): boolean {
  const s = light.uSun.value;
  const you = light.uMiddle.value;
  const off = [x - you.x, y - you.y, z - you.z];
  const along = off[0] * s.x + off[1] * s.y + off[2] * s.z;
  const aside = off[0] ** 2 + off[1] ** 2 + off[2] ** 2 - along ** 2;
  return aside < (CLOSE.reach * Math.SQRT2 + size) ** 2;
}

function shadeOf(from: THREE.DirectionalLight, { reach, dots, gap }: Shade): { light: THREE.DirectionalLight; dot: number; middle: V3 } {
  from.castShadow = true;
  const { shadow } = from;
  shadow.mapSize.set(dots, dots);
  shadow.bias = -gap / FAR;
  shadow.normalBias = gap;
  Object.assign(shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: FAR });
  shadow.camera.updateProjectionMatrix();
  return { light: from, dot: (2 * reach) / dots, middle: [0, 0, 0] };
}

export class Sky {
  readonly clouds: THREE.Mesh;
  readonly dome: THREE.Mesh;
  now: Daylight = daylight(11, TILT[1]);
  /** told the strength of the lamps, 0 by day */
  onLamp: (lamp: number) => void = () => {};
  private readonly sun = new THREE.DirectionalLight();
  private readonly round = new THREE.HemisphereLight();
  private readonly fog = new THREE.FogExp2('#fff', 0.004);
  private readonly side = new THREE.Vector3();
  private readonly up = new THREE.Vector3();
  private readonly shades: readonly { light: THREE.DirectionalLight; dot: number; middle: V3 }[];

  constructor(scene: THREE.Scene) {
    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: light, vertexShader: DOME_VERTEX, fragmentShader: DOME,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 40, 24), material);
    this.dome.renderOrder = -1;
    this.dome.frustumCulled = false;
    this.clouds = cloudCards(cumulus());
    this.clouds.renderOrder = 1;
    const { sun } = this;
    // the second one gives no light. It is there for its picture, which light.ts lays over the first near you
    const close = new THREE.DirectionalLight('#000');
    close.shadow.camera.name = CLOSE_BY;
    this.shades = [shadeOf(sun, WIDE), shadeOf(close, CLOSE)];
    scene.add(this.dome, this.clouds, sun, sun.target, close, close.target, this.round);
    for (const o of [this.dome, this.clouds, sun, close, this.round]) o.layers.enable(1);
    scene.fog = this.fog;
  }

  /** `season` may be in between two of them: 1.5 is late summer. */
  set(hour: number, season: number): void {
    const from = Math.floor(season);
    const tilt = mix(TILT[from % 4], TILT[(from + 1) % 4], season - from);
    const d = (this.now = daylight(hour, tilt));
    const L = light;
    const put = (to: THREE.Color, c: V3, by = 1): THREE.Color => to.setRGB(c[0] * by, c[1] * by, c[2] * by);
    L.uSunP.value.set(...sunAt(hour, tilt));
    L.uMoonP.value.set(...moonAt(hour));
    L.uSun.value.copy(d.moon > 0.5 ? L.uMoonP.value : L.uSunP.value);
    L.uSun.value.y = Math.max(L.uSun.value.y, 0.2); // so that shadows never grow without end
    L.uSun.value.normalize();
    [L.uMoon.value, L.uMist.value, L.uLamp.value, L.uFogD.value, L.uStar.value] = [d.moon, d.mist, d.lamp, d.fd, d.star];
    put(L.uGlow.value, d.glow);
    put(L.uSunC.value, d.sun, d.si);
    put(L.uLit.value, d.lit, 1.12);
    put(L.uShade.value, d.shade, 0.92);
    put(L.uSky.value, d.sky, d.amb * 1.05);
    put(L.uGnd.value, d.gnd, d.amb * 0.8);
    put(L.uFog.value, d.fog);
    put(L.uZen.value, d.zen);
    put(L.uHor.value, d.hor);
    put(this.fog.color, d.fog);
    this.fog.density = d.fd;
    put(this.sun.color, d.sun);
    this.sun.intensity = d.si;
    put(this.round.color, d.sky);
    put(this.round.groundColor, d.gnd);
    this.round.intensity = d.amb * 1.25;
    this.onLamp(d.lamp);
  }

  /** Which pictures of the shadows are drawn in this frame. One that is not still lies right on the land. */
  due(wide: boolean, close: boolean): void {
    this.shades[0].light.shadow.autoUpdate = wide;
    this.shades[1].light.shadow.autoUpdate = close;
  }

  /** Shadows stay with you, moving in whole steps so that their edges hold still (steady.ts). They
   * depend on where you stand and never on where you look. */
  follow(p: THREE.Vector3): void {
    const d = light.uSun.value;
    light.uMiddle.value.copy(p);
    this.side.crossVectors(THREE.Object3D.DEFAULT_UP, d).normalize();
    this.up.crossVectors(d, this.side);
    for (const s of this.shades) {
      s.middle = steady(s.middle, p.toArray(), this.side.toArray(), this.up.toArray(), d.toArray(), s.dot);
      s.light.target.position.set(...s.middle);
      s.light.position.copy(s.light.target.position).addScaledVector(d, 130);
    }
    this.dome.position.set(p.x, 0, p.z);
  }
}

export type Puff = readonly [x: number, y: number, z: number, size: number, normal: V3, turn: number];
/** Fair-weather clouds: flat below, heaped above. */
function cumulus(): Puff[] {
  const d = dice(31);
  const puffs: Puff[] = [];
  const CLOUDS = 15;
  const HEAPS = 7;
  for (let b = 0; b < CLOUDS; b++) {
    const a = (b / CLOUDS) * TAU + d.between(-0.15, 0.15);
    const [far, wide, high, low] = [d.between(430, 560), d.between(80, 135), d.between(52, 96), d.between(105, 150)];
    for (let k = 0; k < HEAPS; k++) {
      const t = (k / (HEAPS - 1)) * 2 - 1;
      const top = high * (1 - t * t * 0.8) * d.between(0.65, 1.2);
      const [x, z] = [Math.cos(a) * far - Math.sin(a) * t * wide * 0.85, Math.sin(a) * far + Math.cos(a) * t * wide * 0.85];
      const rows = 1 + Math.round(top / (high * 0.3));
      for (let q = 0; q < rows; q++) {
        const r = high * mix(0.42, 0.26, q / rows);
        const y = low + (q / rows) * top * 1.15;
        for (let j = 0; j < 7; j++) {
          const [u, w] = [d.between(-0.3, 1), d.next() * TAU];
          const e = Math.sqrt(1 - u * u);
          puffs.push([x + Math.cos(w) * e * r, Math.max(low + r * 0.12, y + u * r), z + Math.sin(w) * e * r,
            r * d.between(0.5, 0.78) * 1.5, [Math.cos(w) * e, u + 0.15, Math.sin(w) * e], d.next() * TAU]);
        }
      }
    }
  }
  return puffs.sort((p, q) => Math.hypot(q[0], q[2]) - Math.hypot(p[0], p[2]));
}
