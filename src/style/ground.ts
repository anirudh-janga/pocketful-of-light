import * as THREE from 'three';
import { clippings } from './clippings.ts';
import { adapt, light } from './light.ts';
import { fieldGlsl } from './field.ts';
import type { Field, FieldPictures } from './field.ts';
import { FINE, GUST, TUFTED } from './shaders/wind.ts';
import { FAR_MARKS, NEAR_MARKS } from './shaders/land.ts';
// How the ground close by and the mountains far off are painted.
const seasons = { uTime: light.uTime, uSnow: light.uSnow, uAutumn: light.uAutumn, uSpring: light.uSpring };

/** For a mesh with a colour at each corner, set down where the field is. */
export function groundMaterial(field: Field, pictures: FieldPictures): THREE.MeshLambertMaterial {
  const head = `#include <common>\n${GUST}\n${TUFTED}\n${FINE}\n${fieldGlsl(field)}
    varying vec3 vW; uniform sampler2D tLawn; uniform float uLamp,uHomes,uSnow,uAutumn,uSpring;`;
  return adapt(new THREE.MeshLambertMaterial({ vertexColors: true }), `ground${field.count}/${field.cell}/${field.start}`,
    { ...seasons, ...pictures, uLamp: light.uLamp, uHomes: light.uHomes, tLawn: { value: clippings() } }, [
      ['vertexShader', '#include <common>', '#include <common>\nvarying vec3 vW;'],
      ['vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvW=position;'],
      ['fragmentShader', '#include <common>', head],
      ['fragmentShader', '#include <color_fragment>', `#include <color_fragment>\n${NEAR_MARKS}`],
      // A little over 1 says that this is land, where a shadow gets no pencil line (shaders/finish.ts). No more than
      // a little, or a dot that is part grass and part land would seem solid, and get a line.
      ['fragmentShader', '#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a=1.05;'],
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
