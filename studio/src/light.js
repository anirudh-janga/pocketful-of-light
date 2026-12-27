import * as THREE from 'three';
const C = (h) => new THREE.Color(h);
export const light = { uSun: { value: new THREE.Vector3(0.5, 0.7, 0.4) }, uSunC: { value: C('#fff') }, uSky: { value: C('#88a') }, uGnd: { value: C('#665') }, uFog: { value: C('#cde') }, uFogD: { value: 0.0045 }, uTime: { value: 0 }, uWide: { value: 1 }, uLit: { value: C('#fff') }, uShade: { value: C('#9bd') } };
