import * as THREE from 'three';
import { Solid } from '../solid.js';
// Small helpers for the entries of the catalogue.
export const group = (...parts) => {
  const g = new THREE.Group();
  for (const p of parts) g.add(p);
  return g;
};
// one thing made of simple shapes: draw(S) puts them in
export const solid = (draw) => {
  const S = new Solid(1000);
  draw(S);
  return group(S.mesh());
};
export const still = (draw) => () => ({ object: solid(draw) });
export const count = (n) => Array.from({ length: n }, (_, k) => k);
export const numbered = (n) => count(n).map((k) => `${k + 1}`);
