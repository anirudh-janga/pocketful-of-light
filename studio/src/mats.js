import * as THREE from 'three';
// Materials shared by the train models.
export const windowMat = new THREE.MeshLambertMaterial({ color: '#7fa6b8', emissive: '#ffb04a', emissiveIntensity: 0 });
export const lampMat = new THREE.MeshBasicMaterial({ color: '#efe6c8' });
const cache = new Map();
export function toon(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!cache.has(key)) cache.set(key, new THREE.MeshLambertMaterial({ color, ...o }));
  return cache.get(key);
}
