import * as THREE from 'three';
import { light } from './light.ts';
import { fieldGlsl } from './field.ts';
import type { Field, FieldPictures } from './field.ts';
import { reflection } from './mirror.ts';
import { DEEP, SAND, SHALLOW } from './palette.ts';
import { RUNNING, WATER_VERTEX, lakeWater } from './shaders/water.ts';
// How still and running water are painted. Both want `flow` (x across, y how far along, z how
// steep, w how wide) and `fade` (1 where a stream has melted into the lake) at each corner.
const colours = { uDeep: { value: new THREE.Color(DEEP) }, uShal: { value: new THREE.Color(SHALLOW) } };
const shore = { uSand: { value: new THREE.Vector3(...SAND) } };

export const streamMaterial = (): THREE.ShaderMaterial => new THREE.ShaderMaterial({
  uniforms: { ...light, ...colours }, side: THREE.DoubleSide, vertexShader: WATER_VERTEX, fragmentShader: RUNNING,
  // It is clear, so the bed below counts as what stands there, and the clear edge of the water gets no pencil line. But neither
  // may the bed have lines under water: where the picture is not marked as solid, the pencil leaves it alone (PENCIL in finish.ts).
  transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
});

export function lakeMaterial(field: Field, pictures: FieldPictures): THREE.ShaderMaterial {
  const uniforms = {
    ...light, ...pictures, ...colours, ...shore, ...reflection, uY: { value: 0 }, uCalm: { value: 1 },
    uSurf: { value: 0 },
  };
  return new THREE.ShaderMaterial({ uniforms, vertexShader: WATER_VERTEX, fragmentShader: lakeWater(fieldGlsl(field)) });
}
