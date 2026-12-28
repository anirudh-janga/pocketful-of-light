import * as THREE from 'three';
import { light } from './light.ts';
import { fieldGlsl } from './field.ts';
import type { Field, FieldPictures } from './field.ts';
import { reflection } from './mirror.ts';
import { DEEP, SHALLOW } from './palette.ts';
import { RUNNING, WATER_VERTEX, lakeWater } from './shaders/water.ts';
// How still and running water are painted. Both want `flow` (x across, y how far along, z how
// steep, w how wide) and `fade` (1 where a stream has melted into the lake) at each corner.
const colours = { uDeep: { value: new THREE.Color(DEEP) }, uShal: { value: new THREE.Color(SHALLOW) } };
const nobody = { value: Array.from({ length: 5 }, () => new THREE.Vector4(1e4, 1e4, 1, 0)) };

export const streamMaterial = (): THREE.ShaderMaterial => new THREE.ShaderMaterial({
  uniforms: { ...light, ...colours }, side: THREE.DoubleSide, transparent: true, vertexShader: WATER_VERTEX, fragmentShader: RUNNING,
});

export function lakeMaterial(field: Field, pictures: FieldPictures): THREE.ShaderMaterial {
  const uniforms = {
    ...light, ...pictures, ...colours, ...reflection, uBoats: nobody, uY: { value: 0 }, uCalm: { value: 1 }, uIce: { value: 0 },
    uSurf: { value: 0 },
  };
  return new THREE.ShaderMaterial({ uniforms, vertexShader: WATER_VERTEX, fragmentShader: lakeWater(fieldGlsl(field)) });
}
