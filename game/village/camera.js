// The camera. It stands apart from the village (game.js), which only lends it its pictures through window.village.
// When it is raised you stand among the village's own models: houses, trees and ground made in Blender, with the light
// and shadow of day and of lamplight already painted on every corner. Pieces are fetched as you come near them.
import { DATA } from './data.js';
import { allPictures, dropPicture, forget, keepPicture, urlOf } from '../camera/album.js';
import { FILMS } from '../camera/films.js';
import { artOf, makeReaders, open_, part } from '../camera/readers.js';
import { aimAt, BEHIND, faceNow, friendAt, LENSES, MOODS, POSES, REACH, selfieTitle } from '../camera/selfie.js';
import {
  SOLID_V, SOLID_F, TRAIN_V, TRAIN_F, FINE_V, FINE_F, TREE_V, BLADE_F, TREE_F, FLORA_V,
  FLORA_F, SOIL_V, SOIL_F, ROW, GRASS_V, FALL_V, FALL_F, CARD_V, CARD_F, FULL_V,
  SKY_F, FILM_F, ADD_F, PRINT_F, INK_F,
} from '../camera/shaders.js';
import { Traveler } from '../people/traveler.ts';
import './camera.css';

{
const $ = (q) => document.querySelector(q), A = window.village, { gl, cv, W, H, T, TX, SP, CP, U, me } = A;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, t) => a + (b - a) * t, RAD = Math.PI / 180;
const away = (x, y) => x * A.fx + y * A.fy;                   // the village to (right, away, up) as the picture was painted

// the water of the mill: from the trough onto the wheel, and dripping from its buckets
function falls(set, clip) {
  const h = HOMES_.J?.wheel; if (!h || !isFine('wheel') || !clip(U(h.at[0], h.at[1]), away(h.at[0], h.at[1]), 1.2, 2.4) || h.d * C.fov / 46 > 26) return;
  const p = set(P.fall), [x, y, z] = h.at; gl.bindVertexArray(full);
  for (const [dy, dz, w, v, H, kind, seed] of [[.05, 1.425, .54, -.95, .33, 0, 1], [.04, 1.40, .50, -.80, .28, 0, 5], [-1.10, .05, .44, -.12, 1.15, 1, 2], [-1.02, -.35, .44, -.10, .80, 1, 7], [-.78, -.72, .44, -.06, .42, 1, 11]]) {
    gl.uniform4f(p.un('lip'), x, y + dy, z + dz, w); gl.uniform4f(p.un('drop'), v, H, kind, seed); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 34);
  }
}
function program(v, f, names) {
  const g = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(q)); gl.attachShader(g, q); }
  names.forEach((k, i) => gl.bindAttribLocation(g, i, k));
  gl.linkProgram(g);
  if (!gl.getProgramParameter(g, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(g));
  const at = {}, un = (k) => (at[k] ??= gl.getUniformLocation(g, k));
  gl.useProgram(g);
  for (const k of ['tiles', 'hgt', 'idx', 'ov', 'ovH', 'things', 'train', 'trainN', 'trainH', 'people', 'props']) if (un(k)) gl.uniform1i(un(k), A.UNIT[k]);
  gl.uniform2f(un('size'), W, H); gl.uniform2f(un('geo'), SP, CP); gl.uniform2f(un('north'), A.rx, A.ry); gl.uniform1i(un('near_'), 13); gl.uniform1i(un('face'), 11); gl.uniform1i(un('hills'), 16); gl.uniform1i(un('hillsB'), 17); gl.uniform1i(un('skinD'), 18); gl.uniform1i(un('skinN'), 19); gl.uniform1i(un('skinS'), 20); gl.uniform1i(un('real'), 21); gl.uniform1i(un('leaves'), 22); gl.uniform1i(un('deepness'), 23); gl.uniform1i(un('whole'), 14); gl.uniform1i(un('shot'), 12); gl.uniform1i(un('river'), 24); gl.uniform1i(un('land'), 15);
  return { g, un };
}
let canAdd = false, P = null, cards, full, soil, blade;
const QN = 13, data = new Float32Array(QN * 6 * 600);
function setUp() {
  P = { solid: program(SOLID_V, SOLID_F, []), train: program(TRAIN_V, TRAIN_F, []), fine: program(FINE_V, FINE_F, []), fall: program(FALL_V, FALL_F, []), tree: program(TREE_V, TREE_F, []), flora: program(FLORA_V, FLORA_F, []), soil: program(SOIL_V, SOIL_F, []), grass: program(GRASS_V, BLADE_F, []), card: program(CARD_V, CARD_F, ['p', 'uv', 'a', 'b']), ink: program(FULL_V, INK_F, ['p']), sky: program(FULL_V, SKY_F, ['p']), film: program(FULL_V, FILM_F, ['p']), add: program(FULL_V, ADD_F, ['p']), print: program(FULL_V, PRINT_F, ['p']) };
  canAdd = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const mesh = (step) => {
    const n = step, v = new Float32Array((n + 1) ** 2 * 2), x = new Uint16Array(n * n * 6);
    for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++) { v[k++] = i / n; v[k++] = j / n; }
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; for (const q of [a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1]) x[k++] = q; }
    const o = gl.createVertexArray(); gl.bindVertexArray(o);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, x, gl.STATIC_DRAW);
    return [o, x.length];
  };
  soil = mesh(26);
  blade = gl.createVertexArray(); gl.bindVertexArray(blade); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, 1, 0, -1, .55, 1, .55, 0, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  cards = { o: gl.createVertexArray(), b: gl.createBuffer() }; gl.bindVertexArray(cards.o); gl.bindBuffer(gl.ARRAY_BUFFER, cards.b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  [[3, 0], [2, 3], [4, 5], [4, 9]].forEach(([c, f], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, QN * 4, f * 4); });
  full = gl.createVertexArray(); gl.bindVertexArray(full); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}
// how often a picture can be halved, nine times at most
const steps = (w, h) => Math.min(9, 1 + Math.floor(Math.log2(Math.max(w, h))));
// a sheet to draw on, smoothed at its edges; its fourth channel holds how far away each dot is
function sheetOf(w, h) {
  const s = { w, h, many: gl.createFramebuffer(), one: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer(), t: gl.createTexture() }, n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  gl.bindRenderbuffer(gl.RENDERBUFFER, s.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h);
  gl.bindRenderbuffer(gl.RENDERBUFFER, s.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.many); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, s.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, s.d);
  gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.texStorage2D(gl.TEXTURE_2D, steps(w, h), gl.RGBA8, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.one); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.t, 0);
  s.deep = gl.createFramebuffer(); s.z = gl.createTexture(); gl.activeTexture(gl.TEXTURE23); gl.bindTexture(gl.TEXTURE_2D, s.z); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.deep); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, s.z, 0);
  return s;
}
const letGo = (s) => { if (!s) return; gl.deleteFramebuffer(s.many); gl.deleteFramebuffer(s.one); gl.deleteRenderbuffer(s.c); gl.deleteRenderbuffer(s.d); gl.deleteTexture(s.t); gl.deleteFramebuffer(s.deep); gl.deleteTexture(s.z); };

// ---------------------------------------------------------------- how you hold it
// Opening, time and film speed are those of a real camera. What you leave on Auto is set for the light and for what you point at.
const STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16], TIMES = [1 / 4000, 1 / 2000, 1 / 1000, 1 / 500, 1 / 250, 1 / 125, 1 / 60, 1 / 30, 1 / 15, 1 / 8, 1 / 4, 1 / 2, 1, 2, 4], SPEEDS = [50, 100, 200, 400, 800, 1600, 3200, 6400], LIGHTS = [-3, -2, -1, -.5, 0, .5, 1, 2, 3], MM = [24, 35, 50, 85, 135];
const E = { N: null, t: null, iso: null, comp: 0 }, X = { N: 4, t: 1 / 250, iso: 100, nd: 0, gain: 1, off: 0 };   // what you chose, and what the camera works with
const near2 = (l, v) => l.reduce((a, b) => (Math.abs(Math.log2(b / v)) < Math.abs(Math.log2(a / v)) ? b : a));
// how bright the place is, on the photographer's scale: 14 in sun, 5 or 6 by lamplight
const brightness = () => { const k = A.dusk * A.dusk * (3 - 2 * A.dusk); return within() ? mix(9, 6.5, k) : mix(14.3, 5.6, k); };
function expose(still) {
  const ev = brightness(), mm = mmOf(), d = C.wantFocus, k = AF.sub?.kind, slow = 1 / Math.max(60, mm);
  let N = E.N ?? (ME.on ? (ME.friend ? 4 : 2.8) : k === 'person' ? (d < 1.5 ? 2.8 : d < 9 ? 1.4 : 2.8) : k === 'train' ? (d < 5 ? 2.8 : 5.6) : k && k !== 'spot' ? 2 : d < 2 ? 2.8 : d < 6 ? 2 : d < 12 ? 4 : 8), t = E.t, iso = E.iso, nd = 0;
  const S = iso ?? 100, want = (n, q) => n * n / 2 ** ev * 100 / q;                            // the time that gives a right exposure
  if (t === null) {
    t = want(N, S); if (E.N === null) { while (t > slow && N > 1.45) { N = STOPS[STOPS.indexOf(N) - 1]; t = want(N, S); } while (t < 1 / 4000 && N < 16) { N = STOPS[STOPS.indexOf(N) + 1]; t = want(N, S); } }
    if (iso === null) { iso = 100; while (t > slow && iso < 6400) { iso *= 2; t = want(N, iso); } while (t < 1 / 4000 && iso > 50) { iso /= 2; t = want(N, iso); } }
    t = clamp(t, 1 / 4000, E.N === null && E.iso === null ? 1 / 8 : 4); const r = near2(TIMES, t); if (Math.abs(Math.log2(r / t)) < .55) t = r;
  } else {
    // a time you hold: the opening and the film follow, and a gray glass goes before the lens when there is still too much light
    if (E.N === null) N = near2(STOPS, clamp(Math.sqrt(t * 2 ** ev * S / 100), 1.4, 16)); if (iso === null) iso = near2(SPEEDS, clamp(want(N, 100) / t * 100, 50, 6400));
    const over = Math.log2(t / want(N, iso)); if (over > .6 && (E.N === null || E.iso === null)) nd = Math.round(over);
  }
  iso ??= 100; const miss = Math.log2(t / want(N, iso)) - nd, off = Math.abs(miss) < .55 ? 0 : miss;      // thirds of a stop are no one's business
  X.N = N; X.t = t; X.iso = iso; X.nd = nd; X.off = off + E.comp; X.gain = 2 ** clamp(X.off, -7, 7); X.soft = still || !X.soft ? N : Math.exp(mix(Math.log(X.soft), Math.log(N), .18));
}
const C = { fine: 1, x: 0, y: 0, u: 0, g: 0, z: 1.2, yaw: 0, pitch: -4 * RAD, fov: 52, hold: 1.2, want: 1.2, wantFov: 52, focus: 8, wantFocus: 8, film: 0, wide: false, vy: 0, vp: 0 };
const box = { x: 0, y: 0, w: 1, h: 1 };                       // the frame on the screen, in page dots
let view = null, sheetNow = null, mem = [];
const heightOf = (k) => .32 + 7.6 * (k / 100) ** 1.65;       // kneeling, standing, and up to the eaves
const mmOf = (fov = C.wantFov) => (C.wide ? 12 : 16) / Math.tan(fov * RAD / 2), fovFor = (mm) => 2 * Math.atan((C.wide ? 12 : 16) / mm) / RAD;
const lensOf = () => 1 / Math.tan(C.fov * RAD / 2);
function basis() {
  const cy = Math.cos(C.yaw), sy = Math.sin(C.yaw), cp = Math.cos(C.pitch), sp = Math.sin(C.pitch);
  return [cy, -sy, 0, -sy * sp, -cy * sp, cp, sy * cp, cy * cp, sp];   // right, up, forward
}
const inFrame = (p) => {                                       // a place, as the eye sees it, to the frame: -1 to 1 in both ways
  const b = view, r = [p[0] - C.u, p[1] - C.g, p[2] - C.z], d = (i) => r[0] * b[i] + r[1] * b[i + 1] + r[2] * b[i + 2], z = d(6);
  return [d(0) / z * lensOf() * box.h / box.w, d(3) / z * lensOf(), z];
};
// how far away the thing is that the last picture shows at this place of its sheet (0 to 1 from the lower left)
const one = new Uint8Array(4);
function depthAt(s, x, y) { gl.bindFramebuffer(gl.FRAMEBUFFER, s.one); gl.readPixels(clamp(Math.round(x * s.w), 0, s.w - 1), clamp(Math.round(y * s.h), 0, s.h - 1), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return .4 * 2 ** (one[3] / 255 * 8); }

// ---------------------------------------------------------------- the village's own models, fetched as you come near
const MODEL = { list: null, parts: new Map(), trees: new Map(), cars: new Map(), soil: new Map(), busy: 0, ready: [] };
// a page that is being left stops what it was fetching, and that is no trouble
let leaving = false; addEventListener('pagehide', () => { leaving = true; }); addEventListener('pageshow', () => { leaving = false; }); addEventListener('beforeunload', () => { leaving = true; setTimeout(() => { leaving = false; }, 3000); });
const trouble = (e) => { if (!leaving) console.error(e); };
const bytes = async (f) => open_(await part(f, 'solid/'));
const { solidOf, floraOf, homeOf, carOf, pictureOf } = makeReaders(gl);
const pic = async (f) => createImageBitmap(await (await fetch(artOf('solid/' + f))).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
const job = (into, key, get, make) => { if (into.has(key) || MODEL.busy > 5) return false; into.set(key, null); MODEL.busy++; get().then((d) => { MODEL.ready.push(() => into.set(key, make(d))); }).catch((e) => { trouble(e); setTimeout(() => into.delete(key), 3000); }).finally(() => { MODEL.busy--; }); return true; };
async function begin() {
  if (begin.on) return; begin.on = 1;
  try {
    MODEL.list = await (await fetch(artOf('solid/index.json'))).json();
    const [a, b, h, hb] = await Promise.all(['land', 'whole', 'hills', 'hillsB'].map((k) => pic(`${k}.webp`))); MODEL.ready.push(() => { pictureOf(h, 16, true); pictureOf(hb, 17, true); });
    MODEL.ready.push(() => { riverOf(a); MODEL.land = pictureOf(a, 15); MODEL.whole = pictureOf(b, 14, true); });
    // a wood all around the village, so that it does not end like a table
    const rnd = (() => { let q = 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; })(), kinds = ['pA', 'pA', 'pB', 'pB', 'oak', 'birch'], ring = [];
    for (let i = 0; i < 2600 && ring.length < 760; i++) { const u = rnd() * 96 - 48, g = rnd() * 112 - 55, e = Math.max(Math.abs(u) - 32.5, g - 41, -38.5 - g); if (e < 0 || e > 14) continue; const [x, y] = A.spot(u, g); if (Math.abs(y - T) < 2 && x > 0) continue; ring.push([kinds[Math.floor(rnd() * 6)], x, y, 0, rnd() * 6.28, .8 + rnd() * .5]); }
    MODEL.stand = [...MODEL.list.stand, ...ring].map(([k, x, y, z, a, s]) => ({ k, x, y, z, s, t: Math.round(a / (Math.PI * 2 / 3)) % 3, u: U(x, y), g: away(x, y) })).filter((q) => Math.hypot(q.u + 21.11, q.g + 4.76) > .2);   // one fir grows where Juna feeds the hens
  } catch (e) { begin.on = 0; trouble(e); }
}
// how far each spot of water is from its bank, and which way it runs: the brook comes down into the lake
function riverOf(im) {
  const n = im.width, c = new OffscreenCanvas(n, n).getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0); const px = c.getImageData(0, 0, n, n).data, N = n * n, M = new Uint8Array(N); for (let i = 0; i < N; i++) M[i] = px[i * 4 + 2] < 124 ? 1 : 0;
  // distance to the nearest spot of the other kind, in four sweeps of neighbors
  const reach = (k) => { const X = new Int16Array(N).fill(9999), Y = new Int16Array(N).fill(9999), at = (x, y, i, dx, dy) => { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= n || b >= n) return; const j = b * n + a, u = X[j] + dx, v = Y[j] + dy; if (X[j] < 9999 && (X[i] === 9999 || u * u + v * v < X[i] * X[i] + Y[i] * Y[i])) { X[i] = u; Y[i] = v; } }; for (let i = 0; i < N; i++) if (M[i] === k) X[i] = Y[i] = 0;
    for (const s of [1, -1]) for (let y = s > 0 ? 0 : n - 1; y >= 0 && y < n; y += s) { for (let x = 0; x < n; x++) { const i = y * n + x; at(x, y, i, 0, -s); at(x, y, i, -1, 0); at(x, y, i, -1, -s); at(x, y, i, 1, -s); } for (let x = n - 1; x >= 0; x--) at(x, y, y * n + x, 1, 0); } return Float32Array.from(X, (x, i) => Math.min(99, Math.hypot(x, Y[i]))); };
  const inn = reach(0), out = reach(1), soft = (A, r) => { let a = A, b = new Float32Array(N); for (let k = 0; k < 4; k++) { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0, c_ = 0; for (let d = -r; d <= r; d++) { const u = k & 1 ? x : x + d, v = k & 1 ? y + d : y; if (u >= 0 && v >= 0 && u < n && v < n) { s += a[v * n + u]; c_++; } } b[y * n + x] = s / c_; } a = b; b = new Float32Array(N); } return a; };
  const sd = soft(Float32Array.from(inn, (v, i) => Math.max(-8, Math.min(8, M[i] ? v - .5 : .5 - out[i]))), 1);
  // the way to the lake, along the water
  const go = new Float32Array(N).fill(-1); let now = []; for (let i = 0; i < N; i++) if (M[i] && inn[i] > 12) { go[i] = 0; now.push(i); } for (let k = 1; now.length; k++) { const next = []; for (const i of now) for (const d of [1, -1, n, -n, n + 1, n - 1, 1 - n, -1 - n]) { const j = i + d; if (j >= 0 && j < N && M[j] && go[j] < 0) { go[j] = go[i] + (Math.abs(d) === 1 || Math.abs(d) === n ? 1 : 1.414); next.push(j); } } now = next; }
  const U = new Float32Array(N), V = new Float32Array(N), S = new Float32Array(N); for (let i = n; i < N - n; i++) if (M[i] && go[i] > 0) { let u = 0, v = 0; for (const [d, x, y] of [[1, 1, 0], [-1, -1, 0], [n, 0, 1], [-n, 0, -1], [n + 1, .7, .7], [n - 1, -.7, .7], [1 - n, .7, -.7], [-1 - n, -.7, -.7]]) if (go[i + d] >= 0) { const q = go[i] - go[i + d]; u += q * x; v += q * y; } U[i] = u; V[i] = v; S[i] = Math.min(1, Math.max(0, (go[i] - 20) / 22)); }
  const u = soft(U, 3), v = soft(V, 3), q = soft(S, 2), o = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { const l = Math.hypot(u[i], v[i]) || 1; o[i * 4] = Math.max(0, Math.min(255, (sd[i] * (104 / n) / 4 + .5) * 255)); o[i * 4 + 1] = (u[i] / l * .5 + .5) * 255; o[i * 4 + 2] = (v[i] / l * .5 + .5) * 255; o[i * 4 + 3] = Math.min(1, q[i] * 1.8) * 255; }
  MODEL.river = gl.createTexture(); gl.activeTexture(gl.TEXTURE24); gl.bindTexture(gl.TEXTURE_2D, MODEL.river); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, o);
  for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
  // spots along the water, to know whether any of it is in the picture
  MODEL.wet = []; for (let y = 8; y < n; y += 16) for (let x = 8; x < n; x += 16) { let has = 0; for (let j = -8; j < 8 && !has; j += 2) for (let i = -8; i < 8; i += 2) if (M[(y + j) * n + x + i]) { has = 1; break; } if (has) MODEL.wet.push([(x / n - .5) * 104, (y / n - .5) * 104]); }
}
// what should be at hand, the nearest first; true once everything close by has come
function near() {
  const L = MODEL.list;
  const t0 = performance.now(); do MODEL.ready.shift()?.(); while (!window.shoot.up && MODEL.ready.length && performance.now() - t0 < 5);
  if (!L || !MODEL.stand) { begin(); return false; }
  let all = bringFolk(); all = bringTrain() && all && !!MODEL.whole; all = bringFine() && all; const far = (x, y) => Math.hypot(x - C.x, y - C.y);
  const want = [];
  for (const q of L.parts) { const d = far(q[1], q[2]); want.push([d, MODEL.parts, q[0], () => bytes(q[0]), (r) => solidOf(r, q[3], q[4])]); }
  for (const q of L.ground) { const x = -52 + (+q[0] + .5) * 13, y = -52 + (+q[1] + .5) * 13, d = Math.max(Math.abs(x - C.x), Math.abs(y - C.y)); if (d < 15) want.push([d - 6.5, MODEL.soil, q, () => pic(`g${q}.webp`), (im) => ({ t: pictureOf(im, 13, true), f: 0 })]); }
  if (L.flora) { if (!MODEL.leaves) { all = false; job(MODEL.trees, 'leaves', () => pic('leaves.webp'), (im) => (MODEL.leaves = pictureOf(im, 22, true))); } for (const k in L.flora) L.flora[k].forEach((q, l) => { if (!MODEL.trees.get(`${k}0_${l}`)) all = false; want.push([l === 2 ? 1 : l === 1 ? 2 : 9, MODEL.trees, `${k}0_${l}`, () => bytes(q[0]), (r) => { const t = floraOf(r, q[1], q[2]); MODEL.trees.set(`${k}1_${l}`, t[1]); MODEL.trees.set(`${k}2_${l}`, t[2]); return t[0]; }]); }); }
  for (const k in L.trees) if (!L.flora?.[k.slice(0, -1)]) L.trees[k].forEach((q, l) => want.push([l === 2 ? 1 : l === 1 ? 2 : 9, MODEL.trees, `${k}_${l}`, () => bytes(q[0]), (r) => solidOf(r, q[1], q[2], true)]));
  for (const k in L.homes) { const h = L.homes[k]; want.push([far(h[1], h[2]), MODEL.parts, h[0], () => bytes(h[0]), (r) => solidOf(r, h[3], h[4])]); }
  for (const k in L.cars) want.push([5, MODEL.cars, k, () => bytes(L.cars[k][0]), (r) => solidOf(r, L.cars[k][1], L.cars[k][2])]);
  want.sort((a, b) => a[0] - b[0]);
  let left = 0; for (const [d, m, key, get, make] of want) if (!m.get(key)) { left++; if (d < 16) all = false; if (MODEL.busy < 6) job(m, key, get, make); }
  near.part = 1 - left / want.length; near.whole = !left && all;
  // ground seen closely is let go again once you are far from it
  if (MODEL.soil.size > 10) for (const [q, v] of MODEL.soil) if (v && Math.max(Math.abs(-45.5 + +q[0] * 13 - C.x), Math.abs(-45.5 + +q[1] * 13 - C.y)) > 28) { gl.deleteTexture(v.t); MODEL.soil.delete(q); }
  return all;
}
// ---------------------------------------------------------------- fine houses: every log, hinge and loaf; fetched when you are within sight of them
const HOMES_ = { J: null, m: new Map(), skin: new Map(), real: new Map(), turn: new Map() }, SIGHT = 34;
const skinsOf = (im, big) => Object.assign(im.map((i, n) => pictureOf(big ? i : halved(i), 18 + n, true)), { big });
function halved(im) { const c = new OffscreenCanvas(im.width / 2, im.height / 2), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); im.close(); return c; }
const pictures = (k) => Promise.all(['day', 'night'].map(async (q) => createImageBitmap(new Blob([await part(HOMES_.J[k][q] || `${k}.${q}.webp`, 'fine/')], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })));
function bringFine() {
  const J = HOMES_.J; if (!J) { if (!HOMES_.ask) { HOMES_.ask = 1; fetch(artOf('fine/index.json')).then((r) => r.json()).then((j) => { HOMES_.J = j; }).catch(() => { HOMES_.J = {}; }); } return false; }
  let all = true; if (!Object.keys(J).length) return true;
  // a house built twice (like: the other one) shares its model and its pictures, turned to where it stands
  for (const k in J) { const h = J[k]; h.d = Math.hypot(h.at[0] - C.x, h.at[1] - C.y); if (!h.like) h.near = h.d; }
  for (const k in J) if (J[k].like) { const s = J[J[k].like]; s.near = Math.min(s.near, J[k].d); }
  for (const k in J) {
    const h = J[k], d = h.near; if (h.like) continue;
    if (d < SIGHT) { if (!HOMES_.m.get(k)) { all = false; job(HOMES_.m, k, async () => open_(await part(h.f || `${k}.bin`, 'fine/')), (raw) => ({ body: homeOf(raw, 0, ...h.body), glass: homeOf(raw, h.body[0] * 18 + h.body[1] * 4, ...h.glass), far: h.far && homeOf(raw, (h.body[0] + h.glass[0]) * 18 + (h.body[1] + h.glass[1]) * 4, ...h.far) })); } 
      // the full picture only for a house you stand before; one a quarter the size serves until then, and a phone's memory with it
      const s = HOMES_.skin.get(k), big = d < (s?.big ? 19 : 14);
      if (!s) { all = false; job(HOMES_.skin, k, () => pictures(k), (im) => skinsOf(im, big)); }
      else if (s.big !== big) { if (big) all = false; if (!HOMES_.turn.has(k)) job(HOMES_.turn, k, () => pictures(k), (im) => { HOMES_.skin.get(k)?.forEach((t) => gl.deleteTexture(t)); HOMES_.skin.set(k, skinsOf(im, big)); setTimeout(() => HOMES_.turn.delete(k)); return 1; }); } }
    else if (d > SIGHT + 12 && HOMES_.skin.get(k)) { HOMES_.skin.get(k).forEach((t) => gl.deleteTexture(t)); HOMES_.skin.delete(k); }
  }
  if (!HOMES_.real.get(1)) { all = false; job(HOMES_.real, 1, async () => createImageBitmap(await (await fetch(artOf('fine/skin.jpg'))).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), (im) => {
    const t = gl.createTexture(), n = im.width, l = im.height / n; gl.activeTexture(gl.TEXTURE21); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, n, n, l); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const c = new OffscreenCanvas(n, n), x = c.getContext('2d', { willReadFrequently: true }); for (let i = 0; i < l; i++) { x.drawImage(im, 0, -i * n); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, n, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, x.getImageData(0, 0, n, n)); } im.close();
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D_ARRAY, a.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); return t;
  }); }
  return all;
}
// the door that stands in this part of the village, if it is open; a fine house has a slimmer leaf than the plain one
function doorFor(p, x, y, r, slim) {
  let d = null, b = r; for (const q of A.DOORS) { const l = Math.hypot(q.h.x - x, q.h.y - y); if (q.open > .004 && l < b) { b = l; d = q; } }
  if (!d) { gl.uniform3f(p.un('dS'), 1, 0, 0); return null; }
  const b_ = slim && d === A.DOORS[0], w = b_ ? .604 : d.w, z0 = b_ ? .157 : d.z0, z1 = b_ ? 1.382 : d.z1, h = A.atDoor(d, -w / 2, 0);
  gl.uniform4f(p.un('dP'), h.x, h.y, Math.cos(d.h.r), Math.sin(d.h.r)); gl.uniform4f(p.un('dR'), w * d.s, z0 * d.s, z1 * d.s, (slim ? .085 : -.042) * d.s); gl.uniform3f(p.un('dS'), Math.cos(d.a), Math.sin(d.a), 1);
  return d;
}
// a glimpse of a hallway behind a door nobody has furnished yet: warm boards, darker toward the back
function hallOf(d) {
  if (d.hall) return d.hall;
  const w = d.w * d.s, o = A.atDoor(d, -d.w / 2, 0), c = Math.cos(d.h.r), s = Math.sin(d.h.r), v = [], x = [], z0 = d.z0 * d.s, z1 = d.z1 * d.s + .12, D = 1.5, L = -.55, R = w + .55;
  const face = (P, k) => { const b = v.length; for (const [a, e, z] of P) { const f = 1 - .62 * e / D, t = k * f; v.push([o.x + a * c - e * s - d.h.x, o.y + a * s + e * c - d.h.y, z, 118 * t, 78 * t, 50 * t, 236 * t, 150 * t, 74 * t]); } x.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  face([[L, 0, z0], [R, 0, z0], [R, D, z0], [L, D, z0]], .95); face([[L, 0, z1], [R, 0, z1], [R, D, z1], [L, D, z1]], .5); face([[L, 0, z0], [L, D, z0], [L, D, z1], [L, 0, z1]], .78); face([[R, 0, z0], [R, D, z0], [R, D, z1], [R, 0, z1]], .9); face([[L, D, z0], [R, D, z0], [R, D, z1], [L, D, z1]], 1.25);
  // a coat rail, and a picture on the far wall
  face([[w * .1, D - .02, z0 + .78], [w * .9, D - .02, z0 + .78], [w * .9, D - .02, z0 + .84], [w * .1, D - .02, z0 + .84]], .7); face([[w * .22, D - .04, z0 + .30], [w * .44, D - .04, z0 + .30], [w * .40, D - .04, z0 + .78], [w * .27, D - .04, z0 + .78]], .95); face([[w * .56, D - .04, z0 + .42], [w * .74, D - .04, z0 + .42], [w * .71, D - .04, z0 + .78], [w * .60, D - .04, z0 + .78]], 1.7);
  const b = new ArrayBuffer(v.length * 16), i = new Int16Array(b), u = new Uint8Array(b); v.forEach((q, n) => { for (let k = 0; k < 3; k++) i[n * 8 + k] = q[k] * 1024; for (let k = 0; k < 3; k++) { u[n * 16 + 8 + k] = Math.min(255, q[3 + k]); u[n * 16 + 12 + k] = Math.min(255, q[6 + k]); } u[n * 16 + 11] = 1; });
  const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 16, 0); for (const k of [1, 2]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.UNSIGNED_BYTE, true, 16, 4 + k * 4); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(x), gl.STATIC_DRAW); gl.bindVertexArray(null);
  return d.hall = { o: a, ni: x.length };
}
const isFine = (k, s = HOMES_.J?.[k]?.like || k) => !window.shoot.plain && HOMES_.m.get(s) && HOMES_.skin.get(s) && HOMES_.real.get(1) && HOMES_.J[k].d < SIGHT + 10 && !(k === 'bakery' && within());
function drawFine(set, clip, glass) {
  let p = null;
  for (const k in HOMES_.J || {}) {
    const h = HOMES_.J[k]; if (!isFine(k) || !clip(U(h.at[0], h.at[1]), away(h.at[0], h.at[1]), 2, k === 'station' ? 6.6 : 4.6)) continue;
    if (!p) { p = set(P.fine); gl.uniform1f(p.un('glass'), glass ? 1 : 0); }
    if (!glass) HOMES_.skin.get(h.like || k).forEach((t, i) => { gl.activeTexture(gl.TEXTURE18 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    const q = HOMES_.m.get(h.like || k), m = glass ? q.glass : q.far && h.d * C.fov / 46 > (HOMES_.still ? 24 : 15) ? q.far : q.body; gl.uniform3f(p.un('org'), ...h.at); const a_ = k === 'wheel' ? A.time * .458 : 0; gl.uniform2f(p.un('roll'), Math.cos(a_), Math.sin(a_)); gl.uniform3f(p.un('face_'), ...(h.face || [1, 0, 1])); doorFor(p, h.at[0], h.at[1], k === 'wheel' ? 0 : 1, true); gl.bindVertexArray(m.o); gl.drawElements(gl.TRIANGLES, m.ni, m.type, 0);
  }
}
// ---------------------------------------------------------------- the train: engine, carriages, wheels and rods
const TRAIN = { J: null, m: new Map(), skin: new Map(), old: {} };
function bringTrain() {
  const J = TRAIN.J, t = A.train; if (!J) { if (!TRAIN.ask) { TRAIN.ask = 1; fetch(artOf('train/train.json')).then((r) => r.json()).then((j) => { TRAIN.J = j; }).catch(() => {}); } return true; }
  let all = true; const zoom = C.wantFov < 35 ? 1.8 : 1;
  const model = (k) => job(TRAIN.m, k, async () => open_(await part(J.models[k].f || `${k}.bin`, 'train/')), (raw) => { let at = 0; const out = {}; for (const [name, nv, ni] of J.models[k].p || J.models[k]) { out[name] = carOf(raw, at, nv, ni); at += nv * 13 + ni * 4; } return out; });
  // a carriage far away makes do with a quarter of its picture, and gives the rest back
  const skin = (k, large = true) => job(TRAIN.skin, k, () => Promise.all(['day', 'night', 'shine'].map(async (q) => createImageBitmap(await (await fetch(artOf(`train/${k}.${q}.webp`))).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(J.cars[k] && (!large || q === 'shine') && { resizeWidth: q === 'shine' && !large ? 512 : 1024, resizeHeight: q === 'shine' && !large ? 512 : 1024, resizeQuality: 'high' }) }))), (im) => Object.assign(im.map((i, n) => pictureOf(i, 18 + n, true)), { large }));
  for (const [k, c] of Object.entries(J.cars)) if (J.models[k]) { const d = t.state === 'away' ? 50 : Math.min(59, Math.hypot(t.x + c.at - C.x, T - C.y) / zoom); c.d = d; { for (const q of [`${k}.far`, k]) if (!TRAIN.m.get(q)) { model(q); all = false; } const h = TRAIN.skin.get(k); if (!h) { skin(k, d < 15); all = false; } else if (TRAIN.old[k]) { TRAIN.old[k].forEach((t) => gl.deleteTexture(t)); delete TRAIN.old[k]; } else if (h.large ? d > 21 : d < 15) { TRAIN.old[k] = h; TRAIN.skin.delete(k); skin(k, !h.large); if (d < 15) all = false; } } }
  for (const k of ['driver', 'small', 'rod', 'mainrod', 'crosshead']) { if (!TRAIN.m.get(k)) { model(k); all = false; } if (!TRAIN.skin.get(k)) { skin(k); all = false; } }
  return all;
}
function drawTrain(set, clip, glass) {
  const J = TRAIN.J, t = A.train; if (!J || t.state === 'away') return false;
  const p = set(P.train); gl.uniform1f(p.un('glass'), glass ? 1 : 0); let skin = null, any = false;
  const put = (k, name, part, x, y, z, a = 0, turn = 1, mirror = 1) => {
    const m = TRAIN.m.get(name)?.[part], s = TRAIN.skin.get(k) || TRAIN.old[k]; if (!m || !s) return false;
    if (skin !== s && !glass) { skin = s; s.forEach((q, i) => { gl.activeTexture(gl.TEXTURE18 + i); gl.bindTexture(gl.TEXTURE_2D, q); }); }
    gl.uniform3f(p.un('org'), x, y, z); gl.uniform4f(p.un('spin'), Math.cos(a), Math.sin(a), turn, mirror); gl.bindVertexArray(m.o); gl.drawElements(gl.TRIANGLES, m.ni, m.type, 0); return true;
  };
  for (const [k, c] of Object.entries(J.cars)) {
    const x = t.x + c.at; if (!J.models[k] || x < TX - 4 || !clip(U(x, T), away(x, T), 1.2, 3.8)) continue;
    const near_ = c.d < 15 && TRAIN.m.get(k), name = near_ ? k : `${k}.far`;
    if (glass) { put(k, name, 'glass', x, T, 0); continue; }
    any = put(k, name, 'body', x, T, 0) || any; put(k, name, 'inside', x, T, 0);
    const a = -t.turn / .33, far = near_ ? '' : '.far';
    for (const w of c.wheels) { const side = w.y > 0, f = (w.model === 'driver' ? a : -t.turn / w.r) + (side ? -Math.PI / 2 : 0); put(w.model, w.model + far, 'body', x + w.x, T + w.y, w.z, f, side ? -1 : 1); }
    if (c.rods) for (const q of [1, -1]) {
      const b = q > 0 ? a : a + Math.PI / 2, px = .16 + .158 * Math.cos(b), pz = .53 + .158 * Math.sin(b);
      put('rod', `rod${far}`, 'body', x + px, T - q * .52, pz, 0, 1, q); put('mainrod', `mainrod${far}`, 'body', x + px, T - q * .572, pz, Math.asin((.56 - pz) / .98), 1, q); put('crosshead', `crosshead${far}`, 'body', x + px + Math.sqrt(.98 ** 2 - (pz - .56) ** 2), T - q * .625, .56, 0, 1, q);
    }
  }
  return any;
}
// stand where no branch hangs before your face
const within = () => !me.ride && A.inHouse(me.x, me.y);   // in the bakery, with its people and its lamps
const ROOM = { pA: 1.15, pB: 1.0, oak: 1.35, birch: 1.05, willow: 2.3, bush: .75 };
function footing() {
  let x = me.x, y = me.y;
  const trees = (MODEL.stand || []).filter((t) => ROOM[t.k] && Math.hypot(t.x - x, t.y - y) < 5);
  // among close trees a step back from one may be a step toward the next, so it takes a few
  for (let i = 0; i < 12; i++) for (const t of trees) {
    const d = Math.hypot(t.x - x, t.y - y), r = ROOM[t.k] * t.s;
    if (d < r && d > .01) { x = t.x + (x - t.x) / d * r; y = t.y + (y - t.y) / d * r; }
  }
  return [x, y];
}

// ---------------------------------------------------------------- cards: everything that stands upright
let n = 0;
const ORDER = [0, 1, 2, 0, 2, 3];
function quad(c, k, al, bias, layer, u, v, du = 0, dv = 0) {
  if (n > data.length - QN * 6) return;
  for (const i of ORDER) { const q = c[i]; data.set([q[0], q[1], q[2], q[3], q[4], k, al, bias, layer, u, v, q[3] + du, q[4] + dv], n); n += QN; }
}
// a picture painted from above is stood up to face you, and given back the height that the slant took
function card(d, size, u, g, z, k, { s = 1, al = 1, layer = 0, bias = 1, flat = 0 } = {}) {
  const [a, b, w, h, du, dv, p] = d, [SW, SH] = size, cy = flat ? 1 : Math.cos(C.yaw), sy = flat ? 0 : -Math.sin(C.yaw), x0 = du * s, x1 = (du + w / p) * s, t = z + dv * s / CP, e = z + (dv - h / p) * s / CP;
  const c = (x, y, uu, vv) => [u + x * cy, g + x * sy, y, uu / SW, vv / SH];
  quad([c(x0, t, a, b), c(x1, t, a + w, b), c(x1, e, a + w, b + h), c(x0, e, a, b + h)], k, al, bias, layer, u, g * SP + z * CP);
}
// the villagers, as they are drawn for the camera: nobody far away needs the large picture
const FOLK = new Map(), faces = [], POSE = { 8: 'idle', 9: 'work', 10: 'work2', 11: 'sit', 12: 'talk', 13: 'idle' }; for (let i = 0; i < 8; i++) POSE[i] = `walk${i}`;
// seen from close by, each view is a picture of its own, with patches for the moods of the face
const FINE = new Map();
function manner(p) {
  const t = A.time + p.id.length * 1.7 + p.id.charCodeAt(0), blink = t % 4.3 < .13 ? 'blink' : null, still = p.f === 8 || p.f === 12 || p.f === 13;
  if (p.smile > 0) { const s = A.time - p.since; return { pose: p.f === 11 ? 'sit' : !still ? null : s < .45 ? 'idle' : p.waves ? 'talk' : 'sig', face: s < .6 ? 'surprised' : blink || (p.waves ? 'laugh' : 'smile') }; }
  return { pose: p.f === 11 ? 'sit' : still ? POSE[p.f] : null, face: blink || (p.f === 12 && t % 3 < 1.2 ? 'smile' : null) };
}
// one large picture, fetched when it is first wanted: null until it is there
function large(v, dir = 'folk/') {
  if (!v) return null;
  let f = FINE.get(v.file);
  if (!f) {
    if (MODEL.busy > 5) return null;
    FINE.set(v.file, f = { v, t: null }); MODEL.busy++;
    part(v.file, dir).then((b) => createImageBitmap(new Blob([b], { type: 'image/webp' }), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' })).then((im) => MODEL.ready.push(() => { f.t = pictureOf(im, 11, true); gl.bindTexture(gl.TEXTURE_2D, null); })).catch((e) => { trouble(e); setTimeout(() => FINE.delete(v.file), 4000); }).finally(() => { MODEL.busy--; });
  }
  f.used = performance.now(); return f.t ? f : null;
}
function spare() {
  if (FINE.size > 5) { const old = [...FINE].filter(([, f]) => f.t).sort((a, b) => a[1].used - b[1].used)[0]; if (old && performance.now() - old[1].used > 1500) { gl.deleteTexture(old[1].t); FINE.delete(old[0]); } }
}
function fineOf(p, q, pose, turn) {
  const d = Math.hypot(p.x - C.x, p.y - C.y) * C.fov / 52;
  if (!pose || d > 5.5 || !q.fine) return null;
  const at = (a) => ((a % 8) + 8) % 8, half = at(Math.round(turn * 2) / 2); let k = half > 4.9 && half < 7.1 ? half : at(Math.round(turn));
  if (p.fineK !== undefined && Math.abs(at(turn - p.fineK + 4) - 4) < .34 && (p.fineK === k || p.fineK > 4.9 && p.fineK < 7.1)) k = p.fineK; p.fineK = k;
  const want = (o) => large(q.fine[`${k}_${o}`]);
  spare(); const f = want(pose); if (pose === 'idle' && d < 4) want('sig');            // at hand before they notice you
  return f || (pose === 'sig' ? want('idle') : null);
}
function stood(d, [SW, SH], u, g, z, k, b, bias = 1) {
  const [a, c, w, h, left, top, p] = d, cy = Math.cos(b), sy = -Math.sin(b), x0 = left, x1 = left + w / p, t = z + top, e = z + top - h / p, q = (x, y, uu, vv) => [u + x * cy, g + x * sy, y, uu / SW, vv / SH];
  quad([q(x0, t, a, c), q(x1, t, a + w, c), q(x1, e, a + w, c + h), q(x0, e, a, c + h)], k, 1, bias, 0, u, g);
}
// the name on the board by the crossing, painted on both of its sides
let boardT = null;
function board() {
  const P = A.psi, c = Math.cos(.25), e = Math.sin(.25), x0 = 3.9 * Math.cos(P) - 1.9 * Math.sin(P), y0 = 3.9 * Math.sin(P) + 1.9 * Math.cos(P);
  if (Math.hypot(x0 - C.x, y0 - C.y) > 30) return;
  if (!boardT) {
    const v = document.createElement('canvas'), k = v.getContext('2d'); v.width = 1380; v.height = 300;
    k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '700 196px Georgia, "Times New Roman", serif'; k.fillStyle = '#4a2f22'; k.fillText('Lantern Halt', 690, 156, 1130);
    for (const x of [62, 1318]) { k.beginPath(); k.moveTo(x, 118); k.lineTo(x + 26, 152); k.lineTo(x, 186); k.lineTo(x - 26, 152); k.fill(); }
    const px = k.getImageData(0, 0, v.width, v.height); for (let i = 0; i < px.data.length; i += 4) for (let j = 0; j < 3; j++) px.data[i + j] = px.data[i + j] * px.data[i + 3] / 255;
    boardT = pictureOf(Object.assign(px, { close() {} }), 11, true);
  }
  const from = n;
  { // only the side you see
    const s = (C.x - x0) * e - (C.y - y0) * c > 0 ? 1 : -1;
    const q = (l, z, uu, vv) => { const x = x0 + l * s * c + .083 * s * e, y = y0 + l * s * e - .083 * s * c; return [U(x, y), away(x, y), z, uu, vv]; };
    quad([q(-.69, 1.13, 0, 0), q(.69, 1.13, 1, 0), q(.69, .83, 1, 1), q(-.69, .83, 0, 1)], 8, 1, .5, 0, U(x0, y0), away(x0, y0));
  }
  faces.push([boardT, from, n]);
}
function bringFolk() {
  const by = A.folk.map((p) => [p.hidden ? 99 : Math.hypot(p.x - C.x, p.y - C.y) / (C.wantFov < 35 ? 2 : 1), p]).sort((a, b) => a[0] - b[0]);
  let all = true;
  by.forEach(([d, p], i) => {
    let q = FOLK.get(p.id); if (!q) FOLK.set(p.id, q = {});
    const get = (key, scale) => {
      if (q[key] || q['b' + key]) return; q['b' + key] = 1;
      if (!q.asked) { q.asked = 1; fetch(artOf(`folk/${p.id}-fine.json`)).then((r) => r.json()).then((j) => { q.fine = j.views; }).catch(() => {}); }
      (async () => {
        q.J ??= await (await fetch(artOf(`folk/${p.id}.json`))).json(); q.B ??= await (await fetch(artOf(`folk/${p.id}.webp`))).blob();
        const o = { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }; if (scale < 1) Object.assign(o, { resizeWidth: q.J.size[0] * scale, resizeHeight: q.J.size[1] * scale, resizeQuality: 'high' });
        const im = await createImageBitmap(q.B, o); MODEL.ready.push(() => { q[key] = pictureOf(im, 11, true); q['b' + key] = 0; gl.bindTexture(gl.TEXTURE_2D, null); });
      })().catch((e) => { trouble(e); setTimeout(() => { q['b' + key] = 0; }, 4000); });
    };
    get('small', .45);
    if (d < 7 && i < 1) { get('large', 1); if (!q.large) all = false; } else if (q.large && d > 9) { gl.deleteTexture(q.large); q.large = null; }
    if (d < 20 && !q.small) all = false;
  });
  return all;
}
const disc = (u, g, z, r, k, al, bias = 0) => { const cy = Math.cos(C.yaw) * r, sy = -Math.sin(C.yaw) * r; quad([[u - cy, g - sy, z + r, -1, 1], [u + cy, g + sy, z + r, 1, 1], [u + cy, g + sy, z - r, 1, -1], [u - cy, g - sy, z - r, -1, -1]], k, al, bias, 0, u, g * SP + z * CP); };
const shade = (u, g, z, r, al) => quad([[u - r * .8, g + r * .6, z + .03, -1, 1], [u + r * 1.5, g + r * .6, z + .03, 1, 1], [u + r * 1.5, g - r * .6, z + .03, 1, -1], [u - r * .8, g - r * .6, z + .03, -1, -1]], 20, al, .6, 0, u, g * SP);
const way16 = (a) => { const q = (a - A.psi + C.yaw) / (Math.PI / 8); return ((Math.round(q) % 16) + 16) % 16; };
const herd = [];
// a fir or bush that stands between you and the neighbor you raised the camera to is held aside until you lower it
const parted = (q) => {
  if (q.k[0] !== 'p' && q.k !== 'bush') return false;
  const [u, g, z, u0, g0, z0] = C.framed, du = u - u0, dg = g - g0, t = ((q.u - u0) * du + (q.g - g0) * dg) / (du * du + dg * dg);
  if (t < -.1 || t > .97) return false;
  const off = Math.hypot(u0 + du * t - q.u, g0 + dg * t - q.g), h = (mix(z0, z, t) - q.z) / q.s;
  return off < q.s * (q.k === 'bush' ? (h < 1.2 ? .75 : 0) : 1.75 - .26 * h);
};
// ---------------------------------------------------------------- the camera turned round
const ME = { on: false, pose: 'self1', mood: 'smile', friend: null, in: 0, views: {}, rise: 0, back: null, held: 1.2 };
const mine = [];                                               // what is drawn over everything else: the friend, then you
function looks() {
  const who = Traveler.who; if (!(who in ME.views)) { ME.views[who] = null; fetch(artOf(`selfie/${who}.json`)).then((r) => { if (!r.ok) throw Error(who); return r.json(); }).then((j) => { ME.views[who] = j.views; }).catch((e) => { trouble(e); setTimeout(() => { delete ME.views[who]; }, 4000); }); }
  return ME.views[who];
}
const myPicture = () => { const v = looks()?.[`${ME.friend || C.wide ? 6.5 : 6}_${ME.pose}`]; return v && large(v, 'selfie/'); };
const friendsPicture = () => { const q = FOLK.get(ME.friend.id)?.fine; return q && (large(q['6_sig']) || large(q['6_idle'])); };
// a drawing held before the lens, x and y meters beside and above the middle of the picture
function before(v, d, [x, y], dist, bias) {
  const [SW, SH] = v.size, [a, c, w, h, left, top, p] = d, up = y + ME.rise * dist, V = view, l = x + left, r = l + w / p, t = up + top, b = t - h / p;
  const at = (i, j, uu, vv) => [C.u + V[0] * i + V[3] * j + V[6] * dist, C.g + V[1] * i + V[4] * j + V[7] * dist, C.z + V[2] * i + V[5] * j + V[8] * dist, uu / SW, vv / SH];
  quad([at(l, t, a, c), at(r, t, a + w, c), at(r, b, a + w, c + h), at(l, b, a, c + h)], 8, 1, bias, 1, C.u + V[0] * x + V[6] * dist, C.g + V[1] * x + V[7] * dist);
}
function selves() {
  mine.length = 0; if (!ME.on) return;
  const half = REACH / lensOf(), put = (f, at, dist, face) => { const a = n; before(f.v, f.v.body, at, dist, 1); if (f.v.moods[face]) before(f.v, f.v.moods[face], at, dist, 1.25); mine.push([f.t, a, n]); };
  spare();
  if (ME.friend) {
    const p = ME.friend, f = friendsPicture(), face = FACE[p.id] || .9, [x, y] = friendAt(half, C.wide, face), k = 1 - (1 - ME.in) ** 3;
    if (f) put(f, [x + (1 - k) * half * 2.4, y - face + .008 * Math.sin(A.time * 1.3 + 2)], BEHIND, ME.in < .9 ? 'laugh' : faceNow(ME.mood, A.time + 1.9, busy, true));
  }
  const f = myPicture(); if (!f) return;
  const v = f.v, b = v.body, [x, y] = aimAt({ arm: v.arm[0], head: v.head[1], foot: b[5] - b[3] / b[6] + .02 }, half, C.wide);
  put(f, [-x, -y + .0035 * Math.sin(A.time * 1.1)], REACH, faceNow(ME.mood, A.time, busy, false));
}
function gather() {
  const nt = A.dusk * A.dusk * (3 - 2 * A.dusk), th = (k, x, y, z, o = {}) => DATA.things[k] && card(DATA.things[k], DATA.thingsSize, U(x, y), away(x, y), z, 1, o);
  // shadows first
  n = 0;
  const shown = (p) => !p.hidden && !(ME.on && p === ME.friend) && p.al > .25 && (!A.inHouse(p.x, p.y) || within() || A.DOORS[0].open > .05);
  for (const p of A.folk) if (shown(p)) shade(U(p.x, p.y), away(p.x, p.y), p.z, .34, 1);
  for (const c of A.cows) shade(U(c.x, c.y) + .2, away(c.x, c.y), 0, 1.0, 1);
  for (const c of A.sheep) shade(U(c.x, c.y), away(c.x, c.y), 0, .55, 1);
  for (const c of A.hens) shade(U(c.x, c.y), away(c.x, c.y), 0, .2, 1);
  const n0 = n;
  faces.length = 0;
  for (const p of A.folk) if (shown(p)) {
    const u = U(p.x, p.y), g = away(p.x, p.y), q = FOLK.get(p.id), b = Math.atan2(u - C.u, g - C.g), from = n;
    if (!q?.small && !q?.large) { const k = way16(p.a), d = DATA.people[p.id][`${p.f === 11 ? k & ~1 : k}_${p.f}`]; if (d) card(d, DATA.peopleSize, u, g, p.z, 7, { layer: A.PEOPLE.indexOf(p.id) }); continue; }
    // drawn at eye level, in eight directions, turned by where you see them from
    const turn = (p.a - A.psi + b) / (Math.PI / 4); let k = ((Math.round(turn) % 8) + 8) % 8;
    if (p.seenK !== undefined && Math.abs(((turn - p.seenK) % 8 + 12) % 8 - 4) < .62) k = p.seenK; p.seenK = k;
    const m = manner(p), f = fineOf(p, q, m.pose, turn);
    if (f) { stood(f.v.body, f.v.size, u, g, p.z, 8, b); faces.push([f.t, from, n]); if (f.v.moods[m.face]) { const at = n; stood(f.v.moods[m.face], f.v.size, u, g, p.z, 8, b, 1.25); faces.push([f.t, at, n]); } continue; }
    stood(q.J.frames[`${k}_${m.pose === 'sig' ? 'idle' : POSE[p.f]}`] || q.J.frames[`${k}_idle`], q.J.size, u, g, p.z, 8, b); faces.push([q.large || q.small, from, n]);
  }
  board();
  const nf = n;
  // cows, sheep, hens and ducks are models too: they breathe, look up, peck and turn
  herd.length = 0;
  A.cows.forEach((c, i) => herd.push([c.joy > 0 ? 'cow2' : Math.sin(c.t * .31 + i * 2) > .2 ? 'cow1' : 'cow0', c.x, c.y, 0, A.psi + [-.25, .5][i], 1 + .006 * Math.sin(c.t * 1.7)]));
  A.sheep.forEach((c, i) => herd.push([`sheep${c.f > .5 ? 1 : 0}`, c.x, c.y, 0, A.psi + [.1, -.7, .9][i], 1 + .008 * Math.sin(c.t * 2.1)]));
  A.hens.forEach((c, i) => herd.push([`hen${i % 2}${c.to ? 0 : +(Math.sin(c.t * 5) > .2)}`, c.x, c.y, 0, c.a, 1]));
  for (const [j, [u, g, r]] of [[7.6, -27.2, 1.5], [23.2, -26.2, 1.2]].entries()) for (const [s, l] of [[1, 0], [.62, -.9], [.62, -1.5], [.62, -2.1]]) {
    const q0 = A.seenAt(u, g), q = A.time * (.17 + j * .03) + l * .78 / r;
    herd.push(['duck', q0.x + Math.cos(q) * r * 1.2, q0.y + Math.sin(q) * r, -.16 - .05 * (1 - s), Math.atan2(Math.cos(q) * r, -Math.sin(q) * r * 1.2), s * 1.25]);
  }
  const t = A.train;
  const n1 = n;
  // light and smoke last, the farthest first
  const late = [];
  for (const q of A.bits) if (q.t > 0 && q.k !== 10) { const s = q.k === 3 && Math.abs(q.y - T) < .02 ? .5 : 0; late.push([U(q.x + s, q.y), away(q.x + s, q.y), q, s * .35]); }   // the finer engine has its chimney further on
  late.sort((a, b) => Math.hypot(b[0] - C.u, b[1] - C.g) - Math.hypot(a[0] - C.u, a[1] - C.g));
  for (const [u, g, q, up] of late) { const k = q.t / q.l; if (q.k === 3) card(DATA.things.puff, DATA.thingsSize, u, g, q.z + up, 23, { s: q.s * (.45 + k * 1.25), al: .62 * Math.min(1, k * 6) * (1 - k) * (1 - .35 * nt) }); else disc(u, g, q.z, q.s * Math.min(1, k * 6), 22, Math.min(1, (1 - k) * 2.5), 1); }
  if (nt > .02) for (const f of A.flies) { const q = Math.max(0, Math.sin(A.time * 1.3 + f.p * 3)) * nt; if (q > .02) { const x = f.x + Math.sin(A.time * .31 + f.p) * 1.1, y = f.y + Math.cos(A.time * .27 + f.q) * 1.1; disc(U(x, y), away(x, y), .5 + .35 * Math.sin(A.time * .6 + f.q), .09, 21, q * 1.3); } }
  const fu = U(...A.fire), fg = away(...A.fire); disc(fu, fg, .4, 1.5, 21, .14 + .45 * nt, 2);
  const an = A.folk[1]; if (shown(an) && nt > .1) disc(U(an.x, an.y) + .2, away(an.x, an.y), .5, .7, 21, .6 * nt, 1);
  if (t.x > TX && t.state !== 'away' && nt > .1) disc(U(t.x + 2.15, T), away(t.x + 2.15, T), 2.05, .8, 21, .9 * nt, 1);
  const n2 = n; selves();
  return [n0, n1, n2, nf, n];
}

// ---------------------------------------------------------------- one picture of the relief
const day3 = [.60, .79, .95], dayTop = [.28, .56, .86], setLow = [1.0, .70, .50], setTop = [.45, .48, .74], nightLow = [.16, .22, .40], nightTop = [.05, .08, .20];
function render(s, lx, ly) {
  const d = A.dusk, nt = d * d * (3 - 2 * d), low = clamp(1.6 * (1 - A.light[2]) * (1 - d) * 3 + 4 * d * (1 - d), 0, 1), tone = (a, b, c) => a.map((v, i) => mix(mix(v, b[i], low), c[i], nt));
  const haze = tone(day3, setLow, nightLow), top = tone(dayTop, setTop, nightTop), [n0, n1, n2, nf, n3] = gather();
  const el = .63 - .60 * clamp(d * 2.2, 0, 1), sunny = [-.9898 * Math.cos(el), .1426 * Math.cos(el), Math.sin(el)];
  const set = (p) => { gl.useProgram(p.g); gl.uniform3f(p.un('eye'), C.u, C.g, C.z); gl.uniformMatrix3fv(p.un('turn'), false, view); gl.uniform4f(p.un('lens'), lx, ly, ...(view.jog || [0, 0])); gl.uniform1f(p.un('dusk'), d); gl.uniform1f(p.un('time'), A.time % 3600); gl.uniform3fv(p.un('day'), A.light); gl.uniform3fv(p.un('haze'), haze); gl.uniform3fv(p.un('top'), top); gl.uniform3fv(p.un('sunny'), sunny); return p; };
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.many); gl.viewport(0, 0, s.w, s.h);
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const turn = view, clip = (u, g, z, rad) => { const a = u - C.u, b = g - C.g, c = z - C.z, f = a * turn[6] + b * turn[7] + c * turn[8]; if (f < -rad) return false; const x = Math.abs(a * turn[0] + b * turn[1] + c * turn[2]), y = Math.abs(a * turn[3] + b * turn[4] + c * turn[5]); return x * lx < f + rad * Math.hypot(1, lx) && y * ly < f + rad * Math.hypot(1, ly); };
  let p = set(P.solid); gl.uniform1f(p.un('roam'), 0); gl.uniform2f(p.un('spin'), 1, 0); gl.uniform2f(p.un('yaw'), 1, 0);
  const L = MODEL.list, fine = (C.wantFov < 35 ? 2 : 1) * (s.still ? 2.6 : C.fine);
  if (L) for (const [f, x, y, , ni, big, mid, tall] of L.parts.map((q) => [...q, Math.hypot(q[1] - C.x, q[2] - C.y)]).sort((a, b) => a[8] - b[8])) {
    const q = MODEL.parts.get(f), d = Math.hypot(x - C.x, y - C.y); if (!q || !clip(U(x, y), away(x, y), tall / 2, 5.8 + tall / 2)) continue;
    gl.uniform3f(p.un('org'), x, y, 0); doorFor(p, x, y, 7.5); gl.bindVertexArray(q.o); gl.drawElements(gl.TRIANGLES, d < (s.still ? 24 : 13) * fine ? ni : d < (s.still ? 44 : 28) * fine ? mid : big, q.type, 0);
  }
  if (L) for (const k in L.homes) {
    const h = L.homes[k], q = MODEL.parts.get(h[0]), room = k === 'room', fine_ = isFine(room ? 'bakery' : k); if (!q || (fine_ && !(room && A.DOORS[0].open > .004)) || !clip(U(h[1], h[2]), away(h[1], h[2]), 2, k === 'station' ? 6.6 : 4.6)) continue;
    gl.uniform3f(p.un('org'), h[1], h[2], 0); doorFor(p, h[1], h[2], 2, fine_); gl.uniform1f(p.un('peep'), fine_ ? 1 : 0); gl.bindVertexArray(q.o); gl.drawElements(gl.TRIANGLES, q.ni, q.type, 0);
  }
  gl.uniform1f(p.un('peep'), 1);
  for (const d of A.DOORS.slice(1)) if (d.open > .004 && clip(U(d.h.x, d.h.y), away(d.h.x, d.h.y), 1, 3)) { doorFor(p, d.h.x, d.h.y, .1); gl.uniform3f(p.un('dS'), 1, 0, 0); const q = hallOf(d); gl.uniform3f(p.un('org'), d.h.x, d.h.y, 0); gl.bindVertexArray(q.o); gl.drawElements(gl.TRIANGLES, q.ni, gl.UNSIGNED_SHORT, 0); }
  gl.uniform1f(p.un('peep'), 0); gl.uniform3f(p.un('dS'), 1, 0, 0);
  for (const [k, x, y, z, a, k1] of herd) {
    const far = Math.hypot(x - C.x, y - C.y), q = far > 7 * fine && MODEL.cars.get(k + 's') || MODEL.cars.get(k); if (!q || !clip(U(x, y), away(x, y), .7, 1.6) || far > 55) continue;
    gl.uniform3f(p.un('org'), x, y, z); gl.uniform1f(p.un('roam'), 1); gl.uniform2f(p.un('yaw'), Math.cos(a) * k1, Math.sin(a) * k1); gl.bindVertexArray(q.o); gl.drawElements(gl.TRIANGLES, q.ni, q.type, 0);
  }
  const t = A.train;
  HOMES_.still = s.still; drawFine(set, clip, false); const fineTrain = drawTrain(set, clip, false); p = set(P.solid); gl.uniform1f(p.un('roam'), 0); gl.uniform2f(p.un('spin'), 1, 0); gl.uniform2f(p.un('yaw'), 1, 0);
  if (t.state !== 'away' && !fineTrain) {
    const put = (k, x, y, z, a = 0) => { const q = MODEL.cars.get(k); if (!q || x < TX - 9) return; gl.uniform3f(p.un('org'), x, y, z); gl.uniform2f(p.un('spin'), Math.cos(a), Math.sin(a)); gl.bindVertexArray(q.o); gl.drawElements(gl.TRIANGLES, q.ni, q.type, 0); };
    put('loco', t.x, T, .12); put('coach', t.x - 3.4, T, .12); put('wagon', t.x - 6.4, T, .12);
    for (const s of [-.5, .5]) { for (const o of [-.95, -.1, .7]) put('wheel', t.x + o, T + s, .53, t.turn / .33); for (const o of [1.32, -4.7, -4.1, -2.7, -2.1, -7.45, -6.85, -5.95, -5.35]) put('wheelS', t.x + o, T + s, .4, t.turn / .2); }
  }
  ink(s, ly);
  if (MODEL.stand && MODEL.whole) {
    p = set(P.tree); const heap = new Map(), STEP = [-9, (s.still ? 9.5 : 5.5) * fine, (s.still ? 28 : 15) * fine, 99];
    for (const q of MODEL.stand) { const d = Math.hypot(q.u - C.u, q.g - C.g); if (d > 62 || C.framed && parted(q) || (q.k[0] === 'p' ? d < 1.65 * q.s : q.k === 'bush' && d < .7 * q.s) || !clip(q.u, q.g, q.z + 1.8 * q.s, 2.6 * q.s)) continue; const base = `${q.k}${q.t}`; if (MODEL.list.flora?.[q.k]) { for (let l = 0; l < 3; l++) if (d > STEP[l] - 1.5 && d < STEP[l + 1] + .3 && MODEL.trees.get(`${base}_${l}`)) { const k = `${base}_${l}`; if (!heap.has(k)) heap.set(k, []); heap.get(k).push(q.x, q.y, q.z, q.s); } continue; } let l = d < (s.still ? 9.5 : 7.5) * fine ? 0 : d < (s.still ? 27 : 20) * fine ? 1 : 2; while (l < 3 && !MODEL.trees.get(`${base}_${l}`)) l++; if (l > 2) continue; const k = `${base}_${l}`; if (!heap.has(k)) heap.set(k, []); heap.get(k).push(q.x, q.y, q.z, q.s); }
    if (MODEL.leaves) { const f = set(P.flora); let on = 0; for (const [k, v] of heap) { const q = MODEL.trees.get(k); if (!q.fine) continue; if (!on) { on = 1; gl.disable(gl.CULL_FACE); } const l = +k.at(-1); gl.uniform4f(f.un('show'), STEP[l], STEP[l + 1], 0, 0); gl.uniform1f(f.un('pale'), k.startsWith('birch') ? 1 : 0); gl.bindVertexArray(q.o); gl.bindBuffer(gl.ARRAY_BUFFER, q.put); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); gl.drawElementsInstanced(gl.TRIANGLES, q.ni, q.type, 0, v.length / 4); } p = set(P.tree); }
    for (const [k, v] of heap) { const q = MODEL.trees.get(k); if (q.fine) continue; gl.uniform1f(p.un('bark'), /^(r|bush)/.test(k) ? 0 : 1); gl.bindVertexArray(q.o); gl.bindBuffer(gl.ARRAY_BUFFER, q.put); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); gl.drawElementsInstanced(gl.TRIANGLES, q.ni, q.type, 0, v.length / 4); }
    gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, MODEL.whole); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, MODEL.land);
    p = set(P.grass); gl.uniform2f(p.un('mid'), C.x, C.y); gl.bindVertexArray(blade); for (const [row, S, ring] of s.still ? [[230, .034, 0], [340, .058, 0], [300, .15, 9.9], [330, .30, 22.5]] : [[ROW, .08, 0], [190, .25, 8]]) { gl.uniform1i(p.un('row'), row); gl.uniform1f(p.un('S'), S); gl.uniform1f(p.un('ring'), ring); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 5, row * row); }
    if (MODEL.wet?.some(([x, y]) => clip(U(x, y), away(x, y), 0, 3.2))) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.one); gl.blitFramebuffer(0, 0, s.w, s.h, 0, 0, s.w, s.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, s.many); } // what the water will mirror
    gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.activeTexture(gl.TEXTURE24); gl.bindTexture(gl.TEXTURE_2D, MODEL.river);
    p = set(P.soil); gl.uniform2f(p.un('px'), 1 / s.w, 1 / s.h); gl.bindVertexArray(soil[0]); gl.activeTexture(gl.TEXTURE13);
    for (let j = -1; j < 9; j++) for (let i = -1; i < 9; i++) { const x = -52 + i * 13, y = -52 + j * 13; if (!clip(U(x + 6.5, y + 6.5), away(x + 6.5, y + 6.5), 0, 9.6)) continue; const q = MODEL.soil.get(`${i}${j}`); if (q) { q.f = Math.min(1, q.f + .08); gl.bindTexture(gl.TEXTURE_2D, q.t); } gl.uniform4f(p.un('has'), x, y, 13, q ? q.f : 0); gl.uniform3f(p.un('tile'), x, y, 13); gl.drawElements(gl.TRIANGLES, soil[1], gl.UNSIGNED_SHORT, 0); }
  }
  gl.bindVertexArray(cards.o); gl.bindBuffer(gl.ARRAY_BUFFER, cards.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, n3));
  p = set(P.card); gl.uniform1f(p.un('soft'), 0); gl.uniform1f(p.un('room'), within() ? 1 : 0);
  const people = () => { if (!faces.length) return; gl.activeTexture(gl.TEXTURE11); for (const [t, a, b] of faces) { gl.bindTexture(gl.TEXTURE_2D, t); gl.drawArrays(gl.TRIANGLES, a / QN, (b - a) / QN); } gl.bindTexture(gl.TEXTURE_2D, null); };
  people();
  gl.drawArrays(gl.TRIANGLES, nf / QN, (n1 - nf) / QN);
  set(P.sky); gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 3);
  // soft edges, shadows, smoke and lights: these leave the distances alone
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.colorMask(true, true, true, false); drawTrain(set, clip, true); drawFine(set, clip, true); falls(set, clip);
  gl.useProgram(P.card.g); gl.bindVertexArray(cards.o); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.colorMask(true, true, true, false); gl.uniform1f(P.card.un('soft'), 1);
  gl.drawArrays(gl.TRIANGLES, 0, n0 / QN); people(); gl.drawArrays(gl.TRIANGLES, nf / QN, (n2 - nf) / QN);
  // in a selfie you are nearest, whatever stands close by: first the distances, then the soft edges
  gl.depthFunc(gl.ALWAYS); gl.activeTexture(gl.TEXTURE11);
  for (const [t, a, b] of mine) { gl.bindTexture(gl.TEXTURE_2D, t); for (const soft of [0, 1]) { gl.uniform1f(P.card.un('soft'), soft); gl.colorMask(true, true, true, !soft); if (soft) gl.enable(gl.BLEND); else gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, a / QN, (b - a) / QN); } }
  gl.bindTexture(gl.TEXTURE_2D, null); gl.depthFunc(gl.LEQUAL);
  gl.depthMask(true); gl.colorMask(true, true, true, true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.one); gl.blitFramebuffer(0, 0, s.w, s.h, 0, 0, s.w, s.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
}
// lines round what is built; grass, leaves and people come later and lie over them
function ink(s, ly) {
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.deep); gl.blitFramebuffer(0, 0, s.w, s.h, 0, 0, s.w, s.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, s.many);
  const p = P.ink; gl.useProgram(p.g); gl.activeTexture(gl.TEXTURE23); gl.bindTexture(gl.TEXTURE_2D, s.z); gl.uniform2f(p.un('px'), 1 / s.w, 1 / s.h); gl.uniform1f(p.un('fat'), Math.max(1, Math.min(s.w, s.h) / 620)); gl.uniform1f(p.un('angle'), 2 / (ly * s.h)); gl.uniform1f(p.un('dusk'), A.dusk);
  gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.colorMask(true, true, true, false); sheetful(); gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
}
// through the lens: k is how many dots of this sheet one dot of a finished picture takes
function optics(p, s, k, many, seed) {
  const f = mmOf(C.fov) / 1000, d = Math.max(C.focus, f * 3); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.generateMipmap(gl.TEXTURE_2D); const open = .5 * f * f / X.soft * d / (d - f) * 60000 * k;
  gl.uniform1i(p.un('shot'), 12); gl.uniform1f(p.un('dusk'), A.dusk * A.dusk * (3 - 2 * A.dusk)); gl.uniform1f(p.un('halo'), Math.log2(s.h / 1920)); gl.uniform2f(p.un('px'), 1 / s.w, 1 / s.h); gl.uniform1f(p.un('focus'), d); gl.uniform1f(p.un('blur'), 92 * k); gl.uniform1f(p.un('open'), open); gl.uniform1i(p.un('many'), open * Math.max(1 / d, 1 / .9 - 1 / d) < 1.2 ? 0 : many); gl.uniform1f(p.un('seed'), seed);
}
function chemistry(p, film, frame, k) {
  const q = FILMS[film]; gl.uniform4f(p.un('box'), ...frame); gl.uniform1f(p.un('gain'), X.gain); gl.uniform1f(p.un('iso'), X.iso > 50 ? .0062 * Math.sqrt(X.iso / 100) : 0); gl.uniform1f(p.un('shade'), .10 + .42 / X.soft); gl.uniform1f(p.un('scale'), k); gl.uniform1f(p.un('bleed'), q.halo);
  gl.uniformMatrix3fv(p.un('mixing'), false, q.mix); for (const u of ['bend', 'snap', 'low', 'top']) gl.uniform3fv(p.un(u), q[u]); gl.uniform2fv(p.un('grain'), q.grain);
}
const sheetful = () => { gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 3); };
function develop(s, to, film, frame, k) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, s.w, s.h); const p = P.film; gl.useProgram(p.g);
  optics(p, s, k, s.still ? 150 : 28, Math.floor(A.time * 12) % 97 / 97); chemistry(p, film, frame, k); sheetful();
}
// a sheet that can hold sums of light
function pool(w, h) {
  const s = { w, h, one: gl.createFramebuffer(), t: gl.createTexture() }; gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.texStorage2D(gl.TEXTURE_2D, steps(w, h), gl.RGBA16F, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.one); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.t, 0); s.ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; if (s.ok) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } return s;
}
// hand the graphics chip back just as the village left it
function giveBack() { gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, villageBuffer); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); }
let villageBuffer = gl.getParameter(gl.ARRAY_BUFFER_BINDING);

// the lens finds its subject by itself: a neighbor if one is in the frame, otherwise whatever stands in the middle
function notice(p, wave) {
  p.waves = wave; p.smile = 7; p.talk = 1; p.hold = 7; p.since = wave ? A.time - 1 : A.time; p.shy = A.time + 22;
  if (p.act !== 'sit') p.turnTo = Math.atan2(C.y - p.y, C.x - p.x);
}
const pace = { at: 0, sum: 0, n: 0, k: 1, calm: 0 };
// ---------------------------------------------------------------- what is in focus
// Faces first, then an animal or the train, then whatever fills the middle. A tap holds on to what you tapped, and follows it.
// A small picture of how far everything is (24 by 32 dots of the whole screen) is read a few frames late, so nothing waits for it.
const GX = 24, GY = 32, peek = { b: null, sync: null, n: 0, f: null, z: null };
function lookAhead() {
  if (peek.sync) {
    const st = gl.clientWaitSync(peek.sync, 0, 0); if (st === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(peek.sync); peek.sync = null;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, peek.b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, peek.px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); peek.z = read(peek.px); peek.view = peek.was; return;
  }
  if (++peek.n % 2) return;
  if (!peek.b) { peek.b = gl.createBuffer(); peek.px = new Uint8Array(4 * GX * GY); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, peek.b); gl.bufferData(gl.PIXEL_PACK_BUFFER, 4 * GX * GY, gl.STREAM_READ); }
  shrink(sheetNow); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, peek.b); gl.readPixels(0, 0, GX, GY, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  peek.was = [box.x / cv.clientWidth, 1 - (box.y + box.h) / cv.clientHeight, box.w / cv.clientWidth, box.h / cv.clientHeight]; peek.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
}
function shrink(s) {
  if (!peek.f) { peek.f = gl.createFramebuffer(); const q = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, q); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, GX, GY); gl.bindFramebuffer(gl.FRAMEBUFFER, peek.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, q); }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.one); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, peek.f); gl.blitFramebuffer(0, 0, s.w, s.h, 0, 0, GX, GY, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, peek.f);
}
const read = (px) => { const z = new Float32Array(GX * GY); for (let i = 0; i < z.length; i++) z[i] = .4 * 2 ** (px[i * 4 + 3] / 255 * 8); return z; };
function depths(s) { shrink(s); const px = new Uint8Array(4 * GX * GY); gl.readPixels(0, 0, GX, GY, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return [read(px), [0, 0, 1, 1]]; }
// the nearest distance in a small patch around a place of the frame (-1 to 1)
const around = (z, v, x, y, rx = .07, ry = .05) => { let b = 99; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const a = (((i + .5) / GX - v[0]) / v[2]) * 2 - 1, c = (((j + .5) / GY - v[1]) / v[3]) * 2 - 1; if (Math.abs(a - x) < Math.max(rx, 1.1 / GX / v[2]) && Math.abs(c - y) < Math.max(ry, 1.1 / GY / v[3])) b = Math.min(b, z[j * GX + i]); } return b; };
// what fills the middle: the nearest thing that covers a good part of it; blades of grass and a post at the edge do not count
function middle(z, v) {
  const a = []; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const x = (((i + .5) / GX - v[0]) / v[2]) * 2 - 1, y = (((j + .5) / GY - v[1]) / v[3]) * 2 - 1, d = (x / .34) ** 2 + ((y - .02) / .24) ** 2; if (d < 1) a.push([z[j * GX + i], 1.25 - d * .8]); }
  a.sort((m, n) => m[0] - n[0]); const all = a.reduce((m, q) => m + q[1], 0); if (!all) return 0;
  for (let i = 0; i < a.length; i++) { let w = 0, k = i; while (k < a.length && a[k][0] < a[i][0] * 1.22) w += a[k++][1]; if (w > all * .30) { let h = 0; for (let m = i; m < k; m++) { h += a[m][1]; if (h > w * .45) return a[m][0]; } } }
  return a[a.length >> 1][0];
}
const faceOf = (p) => (p.z || 0) + (FACE[p.id] || .9) * (p.act === 'sit' ? .72 : 1);
// where a subject is now, as the frame sees it: across, up, how far
function whereIs(q) {
  if (q.kind === 'person') return q.ref.hidden ? null : inFrame([U(q.ref.x, q.ref.y), away(q.ref.x, q.ref.y), faceOf(q.ref)]);
  if (q.kind === 'animal') return inFrame([U(q.ref.x, q.ref.y), away(q.ref.x, q.ref.y), q.tall]);
  if (q.kind === 'train') return A.train.state === 'away' ? null : inFrame([U(A.train.x + q.dx, q.y), away(A.train.x + q.dx, q.y), q.z]);
  return inFrame(q.at);
}
const beasts = () => [[A.cows, .95, 1.2], [A.sheep, .5, .7], [A.hens, .22, .35]].flatMap(([L, tall, r]) => L.map((ref) => ({ kind: 'animal', ref, tall, r })));
// what stands at a place seen from here: the train moves, and an animal walks, so the focus holds on to them and not to the spot
function thingAt(a, b, d) {
  const l = 1 / lensOf(), x = a * l * box.w / box.h * d, y = b * l * d, e = [C.u, C.g, C.z].map((v, i) => v + view[i] * x + view[3 + i] * y + view[6 + i] * d), [wx, wy] = A.spot(e[0], e[1]), t = A.train;
  if (t.state !== 'away' && Math.abs(wy - T) < 1.05 && e[2] > .2 && wx < t.x + 3 && wx > t.x - 18) return { kind: 'train', dx: wx - t.x, y: wy, z: e[2] };
  const q = beasts().find((q) => Math.hypot(q.ref.x - wx, q.ref.y - wy) < q.r && e[2] < q.tall * 2); if (q) return q;
  return { kind: 'spot', at: e };
}
function subject(z = peek.z, v = peek.view) {
  let best = null; const keep = AF.sub?.kind === 'person' ? AF.sub.ref : null;
  for (const p of A.folk) {
    if (p.hidden || A.inHouse(p.x, p.y) !== within() || (p.al ?? 1) < .5) continue;
    const [x, y, d] = inFrame([U(p.x, p.y), away(p.x, p.y), faceOf(p)]), size = .42 * lensOf() / d;       // how much of the frame's half height the face fills
    if (d < .6 || size < .036 || Math.abs(x) > (p === keep ? .97 : .86) || Math.abs(y) > (p === keep ? 1.05 : .92)) continue;
    if (z && around(z, v, x, y, .03, .025) < d * .84 - .25) { if (p !== keep || (AF.hid += 1) > 24) continue; } else if (p === keep) AF.hid = 0;
    const q = Math.hypot(x, y * .7) - Math.min(size, .4) * 2.2 - (p === keep ? .35 : 0);
    if (!best || q < best[0]) best = [q, p, d, x];
  }
  return best;
}
const AF = { sub: null, hid: 0, lock: false, gone: 0, want: 0, n: 0, mark: 0 };
function aim(dt) {
  if (ME.on) { AF.sub = null; AF.lock = false; C.wantFocus = ME.friend ? .84 : REACH; C.focus = mix(C.focus, C.wantFocus, 1 - Math.exp(-dt * 11)); $('#focus').className = ''; return null; }
  const mark = $('#focus'); let sub = null, d = 0, fast = 0;
  if (AF.lock) {
    const w = whereIs(AF.sub), out = !w || w[2] < .35 || Math.abs(w[0]) > 1.12 || Math.abs(w[1]) > 1.12; AF.gone = out ? AF.gone + dt : 0;
    if (AF.gone > 1.1) { AF.lock = false; AF.sub = null; } else { sub = AF.sub; d = out ? C.wantFocus : w[2]; fast = 1; }
  }
  if (!AF.lock) {
    const who = subject();
    if (who) { if (AF.sub?.ref !== who[1]) AF.mark = 1.2; sub = { kind: 'person', ref: who[1] }; d = who[2]; fast = AF.sub?.ref === who[1] ? 1 : 0; AF.n = 0; }
    else if (peek.z) {
      const m = middle(peek.z, peek.view), q = m ? thingAt(0, .02, m) : null, old = AF.sub && AF.sub.kind !== 'person' && AF.sub.kind !== 'spot' ? whereIs(AF.sub) : null;
      // hold on to an animal or the train while it fills the middle; change only for something clearly nearer or farther, seen twice
      if (old && Math.abs(old[0]) < .45 && Math.abs(old[1]) < .5 && old[2] > .4 && (q?.kind === AF.sub.kind || Math.abs(1 / old[2] - 1 / m) * old[2] < .2)) { sub = AF.sub.kind === 'train' && q.kind === 'train' ? q : AF.sub; d = sub === q ? m : old[2]; fast = 1; }
      else if (m) { const now_ = AF.want || C.wantFocus, off = Math.abs(1 / m - 1 / now_) * now_; if (off > .10 || !AF.want) { AF.n += dt; if (AF.n > .09 || !AF.want) { AF.want = m; AF.n = 0; if (off > .3) AF.mark = .9; } } else { AF.n = 0; AF.want = 1 / mix(1 / now_, 1 / m, Math.min(1, dt * 3)); } sub = q && q.kind !== 'spot' ? q : { kind: 'spot', at: null }; d = AF.want; }
    }
  }
  if (sub) AF.sub = sub; if (sub?.kind !== 'spot' || AF.lock) AF.want = 0;
  if (d) C.wantFocus = clamp(d, .7, 60);
  // a lens turns evenly in one over the distance: quick to arrive, and it never swings past; what walks or rolls is followed without a lag
  const a = 1 / C.focus, b = 1 / C.wantFocus, k = fast && Math.abs(a - b) < .05 * b + .004 ? 1 : 1 - Math.exp(-dt * 11); C.focus = 1 / mix(a, b, k);
  // the mark: round on what you tapped for as long as it holds, a small square on a face
  AF.mark = Math.max(0, AF.mark - dt); const w = AF.lock || sub?.kind === 'person' ? whereIs(sub || AF.sub) : [0, .02, 1], on = w && (AF.lock || sub?.kind === 'person' || AF.mark > 0);
  mark.className = (on ? 'on ' : '') + (AF.lock ? 'lock' : sub?.kind === 'person' ? 'face' : 'mid');
  if (on) { mark.style.transform = `translate(${((w[0] + 1) / 2 * box.w).toFixed(1)}px,${((1 - w[1]) / 2 * box.h).toFixed(1)}px)`; const n = sub?.kind === 'person' ? clamp(.62 * lensOf() / w[2] * box.h / 2, 30, 150) : 58; mark.style.setProperty('--n', `${n.toFixed(0)}px`); }
  return AF.sub?.kind === 'person' && !(AF.gone > 0) ? [0, AF.sub.ref, C.wantFocus, whereIs(AF.sub)?.[0] ?? 9] : null;
}
function frame(dt) {
  if (me.ride) { C.x = me.x; C.y = me.y; C.u = U(me.x, me.y); C.g = away(me.x, me.y); }
  const k = 1 - Math.exp(-dt * 9), base = me.ride ? .6 : A.floor(C.x, C.y), z0 = C.hold; if (me.ride) C.want = clamp(C.want, .5, 1.5);
  C.hold = mix(C.hold, C.want, k); C.z = base + C.hold;
  // going up or down keeps what you were looking at in the frame
  const fa = clamp(C.focus, 4, 14); C.pitch -= Math.atan((C.hold - 1.2) / fa) - Math.atan((z0 - 1.2) / fa);
  C.fov = mix(C.fov, C.wantFov, k);
  if (!held.size) { C.yaw += C.vy; C.pitch += C.vp; const f = Math.exp(-dt * 7); C.vy *= f; C.vp *= f; }
  if (frame.t !== $('#pace').textContent) { frame.t = $('#pace').textContent; $('#fpace').textContent = frame.t.split('\n')[0]; }
  const s = .9 * dt * C.fov / 52; C.yaw += s * (A.keys.has('arrowright') - A.keys.has('arrowleft')); C.pitch += s * (A.keys.has('arrowup') - A.keys.has('arrowdown'));
  C.pitch = ME.on ? clamp(C.pitch, -28 * RAD, 24 * RAD) : clamp(C.pitch, -62 * RAD, 40 * RAD); if (ME.on) company(dt);
  const all = near(); if (all !== frame.all) { frame.all = all; $('#frame').classList.toggle('waiting', !all); }
  view = basis();
  // if the phone cannot keep up, the finder is drawn a little coarser; the picture itself never is
  const now = performance.now(), took = now - (pace.at || now); pace.at = now;
  if (all && took > 4 && took < 200) { pace.sum += took; if (++pace.n >= 40) { const a = pace.sum / pace.n; pace.sum = pace.n = 0; if (a > 19.5 && pace.k > .5) { pace.k = Math.max(.5, pace.k * .84); pace.calm = 0; } else if (a < 17.4 && pace.k < 1 && ++pace.calm > 12 && !pace.tried) { pace.k = Math.min(1, pace.k * 1.12); pace.tried = 1; } } }
  const sw = Math.round(cv.width * pace.k), sh = Math.round(cv.height * pace.k);
  if (!sheetNow || sheetNow.w !== sw || sheetNow.h !== sh) { letGo(sheetNow); sheetNow = sheetOf(sw, sh); }
  // the lens looks through the frame, whose middle is not the middle of the screen
  const cw = cv.clientWidth, ch = cv.clientHeight, f = lensOf();
  view.mid = [(box.x + box.w / 2) / cw * 2 - 1, 1 - (box.y + box.h / 2) / ch * 2];
  const dy = view.mid[1];                                      // tilt the whole picture so that the frame's middle is straight ahead
  const keep = C.pitch; C.pitch -= Math.atan(dy * ch / box.h / f); view = basis(); ME.rise = dy * ch / box.h / f;
  render(sheetNow, f * box.h / cw, f * box.h / ch);
  expose(); develop(sheetNow, null, C.film, [0, dy, box.w / cw, box.h / ch], box.h / (C.wide ? 1440 : 1920) * cv.width * pace.k / cw);
  C.pitch = keep; view = basis(); ME.rise = 0;
  lookAhead(); const who = aim(dt);
  // stay with a neighbor for a moment and they notice you
  const p0 = who?.[1]; if (p0 && p0 === frame.p && who[2] < 5 && Math.abs(who[3]) < .4 && !p0.way && !(p0.smile > 0) && !(A.time < p0.shy)) { if ((frame.seen += dt) > 1.1) { notice(p0, false); frame.seen = 0; } } else frame.seen = 0;
  frame.p = p0;
  giveBack();
  for (const p of A.folk) if (p.smile > 0 && (p.smile -= dt) <= 0) { p.talk = 0; p.waves = false; }
  if ((frame.d = (frame.d || 0) + 1) % 6 === 0) dialled();
  const w = A.words(A.clock); if (w !== frame.w) $('#fhour').textContent = frame.w = w;
}

// ---------------------------------------------------------------- taking the picture
const SPOTS = [['the square', -.2, -3.4], ['the bakery', -9.3, 1], ['the inn', -16, 1], ['the station', 4, 9], ['the crossing', 5.6, 4.5], ['the footbridge', 8.5, -7.6], ['the stone bridge', 13, 13], ['the mill', 4, -15], ['the lake', 12, -27], ['the boathouse', .5, -28], ['the pier', 5, -29], ['the farm', -25, -7], ['the pasture', -25, -16], ['the sheep pen', -10.5, -17], ['the bee house', 20.5, -18], ['the lavender', 26, 4], ['the campfire', -7.3, -23.6], ['the chapel', -3.2, 2], ['the greenhouse', -11, -12.5], ['the tunnel', -22, 15]];
function whoIsIn(s) {
  const o = ME.on ? [{ kind: 'you', id: Traveler.who, name: Traveler.said }, ...(ME.friend ? [{ kind: 'person', id: ME.friend.id, name: ME.friend.name.split(' ')[0], doing: 'In a picture with you', smiling: true }] : [])] : [], see = (x, y, z, far) => { const q = inFrame([U(x, y), away(x, y), z]); return q[2] > .5 && q[2] < far && Math.abs(q[0]) < .94 && Math.abs(q[1]) < .94 && depthAt(s, q[0] / 2 + .5, q[1] / 2 + .5) > q[2] - .9 - q[2] * .04; };
  for (const p of A.folk) if (!p.hidden && !(ME.on && p === ME.friend) && A.inHouse(p.x, p.y) === within() && see(p.x, p.y, p.z + .9, 24)) o.push({ kind: 'person', id: p.id, name: p.name.split(' ')[0], doing: p.way ? 'Out for a walk' : A.doing(p), waving: !!p.waves, smiling: p.smile > 0 });
  const t = A.train; if (t.state !== 'away' && [0, -3.4].some((d) => t.x + d > TX && see(t.x + d, T, 1.7, 40))) o.push({ kind: 'train', name: 'the train', moving: t.v > .5 });
  if (A.cows.some((c) => see(c.x, c.y, .9, 22))) o.push({ kind: 'cow', name: 'the cows' });
  if (A.sheep.some((c) => see(c.x, c.y, .5, 18))) o.push({ kind: 'sheep', name: 'the sheep' });
  if (A.hens.some((c) => see(c.x, c.y, .2, 12))) o.push({ kind: 'hen', name: 'the hens' });
  return o;
}
function placeIn() {
  let best = 'the village', bs = 1e9;
  for (const [name, u, g] of SPOTS) { const q = inFrame([u, g, .8]); if (q[2] < 1 || q[2] > 26 || Math.abs(q[0]) > 1) continue; const s = q[2] * (1 + Math.abs(q[0])); if (s < bs) { bs = s; best = name; } }
  return me.ride ? 'the train' : best;
}
function titleOf(p) {
  if (p.self) return selfieTitle(p.self.names, p.place);
  const a = p.who.filter((q) => q.kind === 'person'), rest = p.who.filter((q) => q.kind !== 'person').map((q) => q.name), and = (l) => (l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
  const t = a.length === 1 && !rest.length ? `${a[0].name}, ${a[0].doing.replace(/^./, (c) => c.toLowerCase())}` : a.length + rest.length ? and([...a.map((q) => q.name), ...rest]) : p.place;
  return t.replace(/^./, (c) => c.toUpperCase());
}
let busy = false;
async function take() {
  if (busy) return;
  busy = true;
  const b = $('#blink'); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); A.play('knock', .5, 3.4); setTimeout(() => A.play('knock', .35, 2.9), 90);
  try {
    const K = 1 / (window.shoot.draft || 1), w = (C.wide ? 1920 : 1440) * K, h = (C.wide ? 1440 : 1920) * K, f = lensOf();
    for (let i = 0; i < 24; i++) { const all = near(); gather(); if (all && !MODEL.ready.length && ![...FINE.values()].some((q) => !q.t)) break; await new Promise((ok) => setTimeout(ok, 50)); }   // what is close should be at its best
    const s = sheetOf(w, h), out = sheetOf(w, h); s.still = true;
    view = basis(); render(s, f * h / w, f);
    if (ME.on) C.focus = C.wantFocus; else { const [z, v] = depths(s), w = AF.lock && AF.gone === 0 ? whereIs(AF.sub) : null, q = w ? null : subject(z, v); C.focus = clamp(w ? w[2] : q ? q[2] : middle(z, v) || C.focus, .7, 60); }
    expose(true);
    // Short times freeze the world: four looks, each a part of a dot aside, smooth every leaf. Longer ones let it move on while light gathers.
    const shots = [], films = [...new Set([C.film, 0])], n = !canAdd ? 1 : X.t < 1 / 50 ? 4 : Math.min(44, Math.ceil(24 + X.t * 6)), sum = n > 1 ? pool(w, h) : null;
    if (sum?.ok) {
      window.shoot.exposing = n > 4; if (window.shoot.exposing) $('#finder').classList.add('exposing');
      for (let i = 0; i < n; i++) {
        view = basis(); view.jog = [((i * .618 + .25) % 1 - .5) * 1.1 / w * 2, ((i * .382 + .6) % 1 - .5) * 1.1 / h * 2]; if (i || n > 1) { gather(); render(s, f * h / w, f); }
        const p = P.add; gl.bindFramebuffer(gl.FRAMEBUFFER, sum.one); gl.viewport(0, 0, w, h); gl.useProgram(p.g); optics(p, s, K, n > 4 ? 30 : 56, (i * .618) % 1); gl.uniform1f(p.un('share'), 1 / n); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); sheetful(); gl.disable(gl.BLEND);
        if (n > 4) { window.scene.live(X.t / n); if (i % 2) { giveBack(); await new Promise((ok) => setTimeout(ok)); } }
      }
      gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, sum.t); gl.generateMipmap(gl.TEXTURE_2D);
    }
    for (const film of films) {
      if (sum?.ok) { const p = P.print; gl.bindFramebuffer(gl.FRAMEBUFFER, out.one); gl.viewport(0, 0, w, h); gl.useProgram(p.g); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, sum.t); gl.uniform1i(p.un('shot'), 12); gl.uniform1f(p.un('dusk'), A.dusk * A.dusk * (3 - 2 * A.dusk)); gl.uniform2f(p.un('px'), 1 / w, 1 / h); gl.uniform1f(p.un('halo'), Math.log2(K)); gl.uniform1f(p.un('seed'), Math.random()); chemistry(p, film, [0, 0, 1, 1], K); sheetful(); }
      else develop(s, out.one, film, [0, 0, 1, 1], K);
      const px = new Uint8ClampedArray(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, out.one); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); shots.push(px);
    }
    if (sum) { gl.deleteFramebuffer(sum.one); gl.deleteTexture(sum.t); } window.shoot.exposing = false; $('#finder').classList.remove('exposing'); view = basis();
    const who = whoIsIn(s); letGo(s); letGo(out); giveBack();
    const jpeg = (px) => new Promise((ok, no) => {
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), i = new ImageData(w, h);
      for (let y = 0; y < h; y++) i.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      x.putImageData(i, 0, 0); c.toBlob((q) => (q ? q.arrayBuffer().then(ok, no) : no(Error('no picture'))), 'image/jpeg', .9);
    });
    // what a villager, a mission or a photo shop may later want to know about a picture is kept with it
    const p = { id: Date.now(), w, h, film: FILMS[C.film].id, hour: A.clock, place: within() ? 'the bakery' : placeIn(), who, from: [C.x, C.y], height: C.hold, yaw: C.yaw, pitch: C.pitch, zoom: 52 / C.fov, lens: Math.round(mmOf(C.fov)), stop: X.N, time: X.t, speed: X.iso, light: E.comp, glass: X.nd };
    if (ME.on) p.self = { pose: ME.pose, mood: ME.mood, names: [Traveler.said, ...(ME.friend ? [ME.friend.name.split(' ')[0]] : [])] };
    p.print = await jpeg(shots[0]); p.negative = shots[1] ? await jpeg(shots[1]) : null;
    p.title = titleOf(p);
    await store(p); album.unshift(p); thumb();
    const c = $('#caption'); c.textContent = p.title; clearTimeout(take.t); take.t = setTimeout(() => { c.textContent = ''; }, 2600);
  } catch (e) { trouble(e); window.shoot.exposing = false; $('#finder').classList.remove('exposing'); giveBack(); A.say('That picture did not come out. Try once more.'); }
  busy = false;
}

// ---------------------------------------------------------------- the album, kept in this browser
let album = [], at = 0, downloads = null;
const opened = allPictures().then((kept) => { album = [...kept, ...album]; thumb(); });
async function store(p) {
  await opened;
  try { await keepPicture(p); } catch { if (!store.told) { store.told = 1; A.say('Pictures stay only until you close this page here.', 5); } }
}
function thumb() { const i = $('#album img'); i.hidden = !album.length; if (album.length) i.src = urlOf(album[0]); }
function openAlbum() {
  $('#prints').hidden = false; $('#print').hidden = true; $('#noprints').hidden = !!album.length;
  $('#sheet').replaceChildren(...album.map((p, k) => { const b = document.createElement('button'), i = document.createElement('img'), s = document.createElement('span'); i.src = urlOf(p); i.alt = ''; i.loading = 'lazy'; s.textContent = p.title; b.append(i, s); b.addEventListener('click', () => show(k)); return b; }));
}
function show(k) {
  at = clamp(k, 0, album.length - 1); const p = album[at];
  if (!p) return openAlbum();
  $('#print').hidden = false; $('#print img').src = urlOf(p); $('#print img').alt = p.title; $('#print b').textContent = p.title;
  $('#print small').textContent = `${A.words(p.hour)}, ${p.place}. ${FILMS.find((f) => f.id === p.film)?.name || 'Plain'} film${p.lens ? `. ${p.lens} mm, f/${p.stop}, ${timeName(p.time)}, ISO ${p.speed}` : ''}`;
  $('#newer').disabled = at === 0; $('#older').disabled = at === album.length - 1; $('#bin').textContent = 'Throw away'; show.sure = 0;
}
$('#album').addEventListener('click', openAlbum);
$('#closeprints').addEventListener('click', () => { $('#prints').hidden = true; });
$('#done').addEventListener('click', openAlbum);
$('#older').addEventListener('click', () => show(at + 1));
$('#newer').addEventListener('click', () => show(at - 1));
$('#bin').addEventListener('click', async () => {
  if (!show.sure) { show.sure = 1; $('#bin').textContent = 'Really throw away?'; return; }
  const [p] = album.splice(at, 1); forget(p.id);
  try { await dropPicture(p.id); } catch { /* it was never stored */ }
  thumb(); if (album.length) { openAlbum(); show(at); } else openAlbum();
});
$('#keep').addEventListener('click', async () => { try { const p = album[at]; await downloads.save({ filename: `lantern-halt-${p.id}.jpg`, data: new Blob([p.print], { type: 'image/jpeg' }) }); } catch { /* they changed their mind */ } });
window.claude?.use?.('downloads').then((d) => { downloads = d; $('#keep').hidden = !d; }).catch(() => {});

// ---------------------------------------------------------------- raising and lowering it
function layout() {
  const w = innerWidth, h = innerHeight, r = C.wide ? 4 / 3 : 3 / 4, top = $('.top').getBoundingClientRect().bottom + 8, low = h - $('.low').getBoundingClientRect().top + 12, aw = w - 16, ah = h - top - low;
  box.h = Math.min(ah, aw / r); box.w = box.h * r; box.x = (w - box.w) / 2; box.y = top + (ah - box.h) / 2;
  Object.assign($('#frame').style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
  const q = $('#rise'), k = q.getBoundingClientRect(); q.style.left = `${Math.min(w - k.width - 8, box.x + box.w - k.width - (w > box.w + 140 ? -70 : 8))}px`; q.style.top = `${top + (ah - k.height) / 2}px`;
}
const held = new Map();
let moved = 0, pinch = 0;
const FACE = { marta: .86, anselm: .96, juna: .78, teodor: .92, pia: .9 };
const button = $('#raise'), label = $('#raise span');
function raise() {
  A.wake();
  if (A.talking || me.hop) return;
  if (!A.isHere()) return A.say('The camera wakes at Lantern Halt, for now. Come back to the village to raise it.');
  if (!P) setUp();
  if (window.shoot.up) return;
  if (raise.wait) { raise.wait = 0; button.classList.remove('loading'); label.textContent = 'Camera'; return; }   // a second tap calls it off
  if (!prepared()) { raise.wait = performance.now(); button.classList.add('loading'); return; }
  open();
}
// everything the camera could see from here is on the graphics chip, and has been drawn once out of sight
function prepared() {
  C.x = me.x; C.y = me.y; near();
  const ok = near.whole && !MODEL.ready.length; raise.part = Math.min(.99, near.part || 0);
  if (ok && !raise.warm) { raise.warm = 1; const s = sheetOf(96, 128); [C.u, C.g, C.z] = [U(C.x, C.y), away(C.x, C.y), 1.2]; for (let k = 0; k < 6; k++) { C.yaw = k * Math.PI / 3; view = basis(); render(s, 1.6, 2); } expose(); s.one && develop(s, s.many, 0, [0, 0, 1, 1], .1); letGo(s); gl.finish(); }
  giveBack(); return ok;
}
function open() {
  if (!P) setUp();
  raise.wait = 0; button.classList.remove('loading'); label.textContent = 'Camera'; C.fine = .55 + .45 * pace.k;
  me.way = []; me.then = null; A.back(); A.book(false);
  [C.x, C.y] = me.ride ? [me.x, me.y] : footing(); C.u = U(C.x, C.y); C.g = away(C.x, C.y); C.vy = C.vp = 0;
  C.fov = C.wantFov = fovFor(35); C.hold = C.want = heightOf(+$('#height').value); C.focus = C.wantFocus = 8; AF.sub = null; AF.lock = false; AF.want = 0; peek.z = null; C.z = A.floor(C.x, C.y) + C.hold; lensName();
  // look toward somebody, if somebody is there to look at
  const who = A.folk.filter((p) => !p.hidden && A.inHouse(p.x, p.y) === within()).map((p) => [Math.atan2(U(p.x, p.y) - C.u, away(p.x, p.y) - C.g), Math.hypot(U(p.x, p.y) - C.u, away(p.x, p.y) - C.g), p]).filter((q) => q[1] > 1.2 && q[1] < 7).sort((a, b) => a[1] - b[1])[0];
  const hearth = A.PLACES.table; C.yaw = who ? who[0] : within() ? Math.atan2(U(hearth.x, hearth.y) - C.u, away(hearth.x, hearth.y) - C.g) : Math.PI / 2 - (me.a - A.psi); C.pitch = -2 * RAD; C.framed = null;
  if (who) {
    // a portrait to begin with: their face sits a little above the middle, and close enough to matter
    const [, d, p] = who, face = (p.z || 0) + (FACE[p.id] || .9); C.focus = C.wantFocus = d; C.framed = [U(p.x, p.y), away(p.x, p.y), face, C.u, C.g, C.z];
    C.fov = C.wantFov = clamp(2 * Math.atan(.95 / d) / RAD, 24, 52); lensName();
    C.pitch = Math.atan((face - C.z) / d) - .20 * C.fov * RAD;
  }
  window.shoot.up = true; document.body.classList.add('shooting'); $('#finder').hidden = false; layout(); $('#iris').classList.remove('on'); void $('#iris').offsetWidth; $('#iris').classList.add('on');
  looks(); setTimeout(() => window.shoot.up && myPicture(), 1500);   // at hand before you turn round
  if (!raise.told) { raise.told = 1; A.say('Drag to look around. Tap something to keep it sharp, tap it again to let go. Stay with a neighbor, or tap one, and they pose.', 6); }
}
// who is near enough to lean in
const nearby = () => A.folk.filter((p) => !p.hidden && (p.al ?? 1) > .5 && A.inHouse(p.x, p.y) === within() && Math.hypot(p.x - C.x, p.y - C.y) < 8).sort((a, b) => Math.hypot(a.x - C.x, a.y - C.y) - Math.hypot(b.x - C.x, b.y - C.y));
function company(dt) {
  const p = ME.friend; if (!p) return;
  if (p.hidden) { invite(null); return; }
  if (friendsPicture()) ME.in = Math.min(1, ME.in + dt * 1.5);
  p.hold = Math.max(p.hold || 0, 1); p.way = [];              // they stay until the picture is done
}
function invite(p) {
  if (ME.friend === p) return;
  ME.friend = p; ME.in = 0; if (p) A.say(`${p.name.split(' ')[0]} leans in.`, 2); if (ME.on) chips();
}
function turnRound(on) {
  if (ME.on === on || busy) return;
  ME.on = on; ME.friend = null; ME.in = 0; AF.sub = null; AF.lock = false; AF.want = 0; C.vy = C.vp = 0;
  if (on) { ME.held = C.want; ME.back = [C.wantFov, C.pitch]; C.hold = C.want = 1.02; C.fov = C.wantFov = fovFor(24); C.pitch = -3 * RAD; C.focus = C.wantFocus = REACH; }
  else { C.hold = C.want = ME.held; [C.wantFov, C.pitch] = ME.back; C.fov = C.wantFov; }
  dial = on ? 'pose' : 'film'; document.body.classList.toggle('selfie', on); $('#flip').setAttribute('aria-pressed', on); lensName(); chips(); dialled(); layout();
  $('#iris').classList.remove('on'); void $('#iris').offsetWidth; $('#iris').classList.add('on');
  if (on && !turnRound.told) { turnRound.told = 1; A.say('Drag to turn around with the place behind you. Tap yourself to change your face, or a neighbor to have them lean in.', 6); }
}
function lower() { if (ME.on) turnRound(false); window.shoot.up = false; for (const p of A.folk) if (p.smile) { p.smile = 0; p.waves = false; p.talk = 0; } document.body.classList.remove('shooting'); $('#finder').hidden = true; letGo(sheetNow); sheetNow = null; }
$('#raise').addEventListener('click', raise);
$('#lower').addEventListener('click', lower);
$('#flip').addEventListener('click', () => turnRound(!ME.on));
$('#shutter').addEventListener('click', take);
$('#turn').addEventListener('click', () => { const m = mmOf(); C.wide = !C.wide; C.fov = C.wantFov = fovFor(m); $('#turn').textContent = C.wide ? 'Tall' : 'Wide'; layout(); });
$('#height').addEventListener('input', (e) => { C.want = heightOf(+e.target.value); });
const lensName = () => { const m = mmOf(), q = near2(MM, m); $('#lens b').textContent = Math.abs(q / m - 1) < .035 ? q : Math.round(m); };
$('#lens').addEventListener('click', () => { const m = mmOf(), L = ME.on ? LENSES : MM, q = L.find((v) => v > m * 1.04) || L[0]; C.wantFov = fovFor(q); lensName(); });
// ---- the dials: a row of names with what each stands at; tap one and its choices appear above
const timeName = (t) => (t >= 1 ? `${t} s` : `1/${Math.round(1 / t)}`), signed = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toString().replace('0.5', '½').replace(/^(\d)\.5$/, '$1½');
const DIALS = {
  film: { name: 'Film' },
  N: { name: 'Aperture', list: STOPS, word: (v) => `f/${v}`, now: () => `f/${X.N}`, says: { 1.4: 'Only your subject is sharp', 16: 'Sharp from near to far' } },
  t: { name: 'Shutter', list: TIMES, word: timeName, now: () => timeName(X.t), says: { [1 / 4000]: 'Everything stands still', 1: 'Water turns to silk, and whoever moves leaves a trace', 4: 'Four seconds of light in one picture' } },
  iso: { name: 'ISO', list: SPEEDS, word: String, now: () => `${X.iso}`, says: { 6400: 'For dark places, with coarse grain' } },
  pose: { name: 'Pose', choices: () => POSES, get: () => ME.pose, set: (v) => { ME.pose = v; } },
  mood: { name: 'Face', choices: () => MOODS, get: () => ME.mood, set: (v) => { ME.mood = v; } },
  friend: { name: 'With', choices: () => [[null, 'Just me'], ...nearby().map((p) => [p, p.name.split(' ')[0]])], get: () => ME.friend, set: invite },
  comp: { name: 'Light', list: LIGHTS, word: (v) => (v ? signed(v) : 'Right'), now: () => (Math.abs(X.off) < .3 ? '±0' : signed(Math.round(clamp(X.off, -9, 9)) || X.off)) },
};
let dial = 'film';
const strip = $('#films'), tabs = $('#dials');
function chips() {
  const d = DIALS[dial]; strip.setAttribute('aria-label', d.name);
  const one = (label, on, act, look) => { const b = document.createElement('button'); if (look) { const i = document.createElement('i'); i.style.background = look; b.append(i); } b.append(label); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', on); b.addEventListener('click', () => { [...strip.children].forEach((c) => c.setAttribute('aria-checked', c === b)); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); act(); dialled(true); }); return b; };
  strip.replaceChildren(...(dial === 'film' ? FILMS.map((f, k) => one(f.name, k === C.film, () => { C.film = k; if (f.note) A.say(f.note, 2.4); }, f.look))
    : d.choices ? d.choices().map(([v, word]) => one(word, d.get() === v, () => d.set(v)))
    : [...(dial === 'comp' ? [] : [one('Auto', E[dial] === null, () => { E[dial] = null; })]), ...d.list.map((v) => one(d.word(v), E[dial] === v, () => { E[dial] = v; if (d.says?.[v]) A.say(d.says[v], 2.4); }))]));
  const on = strip.querySelector('[aria-checked=true]'); if (on) strip.scrollLeft = on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2;
}
function dialled(now) {
  if (now) expose(); for (const b of tabs.children) { const k = b.dataset.k, own_ = DIALS[k].choices, t = k === 'film' ? FILMS[C.film].name : own_ ? k === 'friend' ? ME.friend?.name.split(' ')[0] || 'Just me' : own_().find(([v]) => v === DIALS[k].get())[1] : DIALS[k].now(), held_ = own_ ? false : k === 'film' ? C.film > 0 : k === 'comp' ? E.comp !== 0 : E[k] !== null, off = k === 'comp' && Math.abs(X.off - E.comp) > .9; if (b.was !== t + held_ + off + dial) { b.was = t + held_ + off + dial; b.lastChild.textContent = t; b.classList.toggle('held', held_); b.classList.toggle('off', off); b.setAttribute('aria-pressed', k === dial); } }
  const g = X.nd > 0 ? 'Gray glass on' : ''; if ($('#glass').textContent !== g) $('#glass').textContent = g;
}
tabs.replaceChildren(...Object.entries(DIALS).map(([k, d]) => { const b = document.createElement('button'), a = document.createElement('small'), v = document.createElement('b'); a.textContent = d.name; b.append(a, v); b.dataset.k = k; b.addEventListener('click', () => { dial = k; chips(); dialled(); }); return b; }));
chips();
addEventListener('resize', () => window.shoot.up && layout());
setTimeout(function quiet() {
  if (!window.shoot.up && A.isHere() && $('#curtain').classList.contains('up')) {
    if (!P) setUp();
    const ok = prepared();
    if (raise.wait) { label.textContent = `Getting ready ${Math.round(raise.part * 100)}%`; if (raise.part !== raise.was) { raise.was = raise.part; raise.wait = performance.now(); } if (ok || performance.now() - raise.wait > 20000) { if (!A.talking && !me.hop) open(); } }
  }
  setTimeout(quiet, window.shoot.up ? 1000 : near.whole ? 400 : raise.wait ? 16 : 40);
}, 300);
// while the camera is up, the village's own touches rest
const own = (type, f) => cv.addEventListener(type, (e) => { if (!window.shoot.up) return; e.stopImmediatePropagation(); f(e); }, { capture: true, passive: false });
const longest = () => (ME.on ? LENSES.at(-1) : 135);
const per = () => C.fov * RAD / box.h;
own('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); held.set(e.pointerId, [e.clientX, e.clientY]); moved = held.size > 1 ? 99 : 0; pinch = 0; C.vy = C.vp = 0; });
own('pointermove', (e) => {
  const p = held.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p[0], dy = e.clientY - p[1];
  if (held.size === 1) { moved += Math.hypot(dx, dy); if (moved < 7) return; C.vy = -dx * per(); C.vp = dy * per(); C.yaw += C.vy; C.pitch += C.vp; }
  p[0] = e.clientX; p[1] = e.clientY;
  if (held.size === 2) { const [a, b] = [...held.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { C.wantFov = C.fov = clamp(C.fov * pinch / d, fovFor(longest()), fovFor(24)); lensName(); } pinch = d; }
});
const lift = (e) => { if (held.delete(e.pointerId) && e.type === 'pointerup' && moved < 7 && !held.size) touch(e.clientX, e.clientY); };
own('pointerup', lift); own('pointercancel', lift);
own('wheel', (e) => { e.preventDefault(); C.wantFov = clamp(C.wantFov * Math.exp(e.deltaY * .0016), fovFor(longest()), fovFor(24)); lensName(); });
function touch(px, py) {
  const a = (px - box.x) / box.w * 2 - 1, b = 1 - (py - box.y) / box.h * 2;
  if (Math.abs(a) > 1 || Math.abs(b) > 1) return;
  view = basis();
  const l = 1 / lensOf(), dx = a * l * box.w / box.h, dy = b * l, r = [0, 1, 2].map((i) => view[i] * dx + view[3 + i] * dy + view[6 + i]), q = Math.hypot(...r);
  let d = depthAt(sheetNow, px / innerWidth, 1 - py / innerHeight);
  const p = A.folk.filter((p) => !p.hidden && A.inHouse(p.x, p.y) === within()).map((p) => [p, inFrame([U(p.x, p.y), away(p.x, p.y), p.z + .65]), inFrame([U(p.x, p.y), away(p.x, p.y), p.z + 1.4])]).filter(([, c, t]) => c[2] > .5 && Math.abs(c[0] - a) * box.w < Math.max(44, Math.abs(t[1] - c[1]) * box.h * .6) && Math.abs(c[1] - b) < Math.max(.09, Math.abs(t[1] - c[1]) * 1.2)).sort((x, y) => x[1][2] - y[1][2])[0];
  if (ME.on) {
    // yourself, a friend who leans in, or a neighbor behind you
    const on = (q, r) => Math.hypot((q[0] - a) * (C.wide ? 4 / 3 : 3 / 4), q[1] - b) < r, half = REACH / lensOf(), f = myPicture();
    if (f) { const y = aimAt({ arm: f.v.arm[0], head: f.v.head[1], foot: f.v.body[5] - f.v.body[3] / f.v.body[6] + .02 }, half, C.wide); if (on([-y[0] / half / (C.wide ? 4 / 3 : 3 / 4), (f.v.head[1] - y[1]) / half], .2 / half)) { ME.mood = MOODS[(MOODS.findIndex(([m]) => m === ME.mood) + 1) % MOODS.length][0]; chips(); dialled(); return; } }
    if (p && p[0] !== ME.friend && nearby().includes(p[0])) { invite(p[0]); dialled(); }
    return;
  }
  if (p) { d = p[1][2]; notice(p[0], p[0].smile > 0 && !p[0].waves); }
  const held_ = AF.lock && whereIs(AF.sub); if (held_ && Math.hypot((held_[0] - a) * box.w, (held_[1] - b) * box.h) < 62) { AF.lock = false; AF.sub = null; AF.want = 0; return; }   // tap the mark again to let go
  AF.sub = p ? { kind: 'person', ref: p[0] } : thingAt(a, b, d); AF.lock = true; AF.gone = 0; C.wantFocus = clamp(whereIs(AF.sub)?.[2] ?? d, .7, 60);
}
addEventListener('keydown', (e) => {
  if (!$('#print').hidden) { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'Escape') openAlbum(); return; }
  if (e.key === 'Escape') { if (!$('#prints').hidden) $('#prints').hidden = true; else if (window.shoot.up) lower(); return; }
  if (e.key.toLowerCase() === 'c' && !e.metaKey && !e.ctrlKey) window.shoot.up ? lower() : raise();
  if (window.shoot.up && (e.key === ' ' || e.key === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); e.stopImmediatePropagation(); take(); }
}, true);
window.shoot = { up: false, open, ME, mine, myPicture, turnRound, invite, nearby, MODEL, near, frame, raise, lower, take, gather, C, AF, whereIs, inFrame, get view() { return view; }, touch, E, X, expose, mmOf, fovFor, pace, exposing: false, get album() { return album; } };
}
