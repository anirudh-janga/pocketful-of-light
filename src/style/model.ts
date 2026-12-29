import * as THREE from 'three';
import { adapt, light } from './light.ts';
// A TEST: shapes made elsewhere, with paint, steel and wear of their own. They keep their own
// surface and take the hour from our sky: the sun, and what shiny metal sees around it.
const [WIDE, HIGH] = [32, 16];
const around = new THREE.DataTexture(new Uint16Array(WIDE * HIGH * 4), WIDE, HIGH, THREE.RGBAFormat, THREE.HalfFloatType);
around.mapping = THREE.EquirectangularReflectionMapping;
around.magFilter = around.minFilter = THREE.LinearFilter;
let seen = '';
const [grass, now] = [new THREE.Color('#5f7a35'), new THREE.Color()];

function look(): void {
  const { uHor, uZen, uSunC, uMoon } = light;
  const key = [uHor, uZen, uSunC].map((c) => c.value.getHexString()).join() + uMoon.value;
  if (key === seen) return;
  seen = key;
  const data = around.image.data as Uint16Array;
  for (let y = 0; y < HIGH; y++) {
    const up = Math.sin(((y + 0.5) / HIGH - 0.5) * Math.PI);
    if (up > 0) now.copy(uHor.value).lerp(uZen.value, 0.55 * up ** 0.55);
    else now.copy(grass).multiply(uHor.value).multiplyScalar(0.6);
    for (let x = 0; x < WIDE; x++) [now.r, now.g, now.b, 1].forEach((v, k) => { data[(y * WIDE + x) * 4 + k] = THREE.DataUtils.toHalfFloat(v); });
  }
  around.needsUpdate = true;
  around.needsPMREMUpdate = true;
}

const known = new WeakSet<THREE.Material>();
export function asMade(o: THREE.Mesh): void {
  look();
  o.castShadow = o.receiveShadow = true;
  o.layers.enable(1); // it is reflected in water
  o.onBeforeRender = look;
  const m = o.material as THREE.MeshStandardMaterial;
  if (known.has(m)) return;
  known.add(m);
  m.envMap = around;
  m.envMapIntensity = 1.15;
  if (m.map) m.color.setRGB(2.3, 1.9, 1.75); // the paint was made for a much brighter sun than ours
  for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = 8;
  // no pencil line on it: it has all its edges already
  adapt(m, `made${m.map ? 1 : 0}`, {}, [['fragmentShader', '#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.a=0.;']]);
}
