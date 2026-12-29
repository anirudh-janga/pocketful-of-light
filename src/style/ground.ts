import * as THREE from 'three';
import { adapt, light } from './light.ts';
import { fieldGlsl } from './field.ts';
import { undergrowthPicture } from './strokes.ts';
import type { Field, FieldPictures } from './field.ts';
import { FINE, GUST } from './shaders/wind.ts';
import { FAR_MARKS, NEAR_MARKS } from './shaders/land.ts';
// How the ground close by and the mountains far off are painted.
const seasons = { uTime: light.uTime, uSnow: light.uSnow, uAutumn: light.uAutumn, uSpring: light.uSpring };

/** For a mesh with a colour at each corner, set down where the field is. */
export function groundMaterial(field: Field, pictures: FieldPictures): THREE.MeshLambertMaterial {
  const head = `#include <common>\n${GUST}\n${FINE}\n${fieldGlsl(field)}
    varying vec3 vW; uniform sampler2D tUnder; uniform float uLamp,uSnow,uAutumn,uSpring;`;
  const tUnder = { value: undergrowthPicture() };
  return adapt(new THREE.MeshLambertMaterial({ vertexColors: true }), `ground${field.count}/${field.cell}/${field.start}`,
    { ...seasons, ...pictures, uLamp: light.uLamp, tUnder }, [
      ['vertexShader', '#include <common>', '#include <common>\nvarying vec3 vW;'],
      ['vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvW=position;'],
      ['fragmentShader', '#include <common>', head],
      ['fragmentShader', '#include <color_fragment>', `#include <color_fragment>\n${NEAR_MARKS}`],
    ]);
}

/** Needs one number at each corner, `ice`: 0 for bare mountain, 1 for glacier. */
export function mountainMaterial(): THREE.MeshLambertMaterial {
  return adapt(new THREE.MeshLambertMaterial(), 'mountains', seasons, [
    ['vertexShader', '#include <common>', '#include <common>\nattribute float ice; varying float vIce; varying vec3 vW,vNo;'],
    ['vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vNo=normal; vIce=ice;'],
    ['fragmentShader', '#include <common>', `#include <common>\n${GUST}\n${FINE}
      varying vec3 vW,vNo; varying float vIce; uniform float uSnow,uAutumn;`],
    ['fragmentShader', '#include <color_fragment>', FAR_MARKS],
  ]);
}
