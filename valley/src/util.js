import * as THREE from 'three';
// Small helpers. The random numbers always come out the same, so the valley
// is the same valley every time you visit.
export function dice(seed) { const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; return { rnd, rr: (a, b) => a + rnd() * (b - a), pick: (a) => a[Math.floor(rnd() * a.length)], again: (from) => { seed = from; } }; }
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
export const fbm = (x, y, n = 4) => { let s = 0, a = 0.5; for (let k = 0; k < n; k++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 5; a *= 0.5; } return s; };
export const C = (h) => new THREE.Color(h);
