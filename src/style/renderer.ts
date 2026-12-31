import * as THREE from 'three';
// Three.js, set up the way the style needs it: the painter does the colours and the smoothing.
// Phones are not asked for high performance: they have one chip, and some iPhones ran six times slower for it (WebKit bug 276959).
export function plainRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: navigator.maxTouchPoints ? 'default' : 'high-performance' });
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.setPixelRatio(1);
  return r;
}
