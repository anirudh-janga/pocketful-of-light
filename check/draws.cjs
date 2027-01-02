const { play } = require('./browser.cjs');
const { READY, PROVE, open } = require('./painted.cjs');
// What one picture costs: how often the graphics chip is asked to draw and how many triangles that is, from above and
// through the camera in six places, looking eight ways in each. It is a count and says nothing of speed.
// The camera's aim is 1.2 million (POL-1017, "Finest close by, lighter far away"); until then it may not get worse.
const MOST = { above: { calls: 3, triangles: 1500 }, camera: { calls: 200, triangles: 2.2e6 } };
// as the village sees them: across and away
const PLACES = { square: [-1.2, -4.9], bakery: [-9.2, -4.2], lane: [-12, -5], shore: [2, -28], fire: [-5.5, -24], station: [0, 7.5] };

/** In the page: counts all that is drawn while something is done. */
const counter = () => {
  const gl = globalThis.village.gl;
  let now = null;
  const size = (mode, n) => (mode === gl.TRIANGLES ? n / 3 : Math.max(0, n - 2));
  const wrap = (name, many) => { const real = gl[name].bind(gl); gl[name] = (...v) => { if (now) { now.calls++; now.triangles += many(...v); } real(...v); }; };
  wrap('drawArrays', (m, _, n) => size(m, n));
  wrap('drawElements', (m, n) => size(m, n));
  wrap('drawArraysInstanced', (m, _, n, k) => size(m, n) * k);
  wrap('drawElementsInstanced', (m, n, _, __, k) => size(m, n) * k);
  globalThis.counted = (work) => { now = { calls: 0, triangles: 0 }; work(); const r = now; now = null; return r; };
};

/** In the page: the heaviest of eight ways to look from a place. `again` draws it that many times, as a fault. */
const around = async ({ at, again }) => {
  const S = globalThis.scene, C = globalThis.shoot, V = globalThis.village;
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const [x, y] = V.spot(...at);
  if (C.up) C.lower();
  Object.assign(S.me, { x, y, z: V.floor(x, y), way: [], then: null });
  S.back(); S.clock = 16; S.cam.cut = 1; S.live(.01); S.live(.01);
  await globalThis.hands.settle();
  const above = globalThis.counted(() => { for (let i = 0; i < again; i++) S.draw(); });
  let whole = false;
  for (let i = 0; i < 900 && !whole; i++) { whole = C.near() && !C.MODEL.ready.length && !C.MODEL.busy; if (!whole) await wait(20); }
  C.open();
  C.frame(.016);
  const camera = { calls: 0, triangles: 0, way: 0 };
  for (let k = 0; k < 8; k++) {
    C.C.yaw = k * Math.PI / 4;
    const r = globalThis.counted(() => { for (let i = 0; i < again; i++) C.frame(.001); });
    if (r.triangles > camera.triangles) Object.assign(camera, { triangles: r.triangles, way: k * 45 });
    camera.calls = Math.max(camera.calls, r.calls);
  }
  return { above, camera, whole };
};

play(4350, 'village.html', READY, async (p, must) => {
  await open(p);
  await p.evaluate(counter);
  const over = (r, most) => r.calls > most.calls || r.triangles > most.triangles;
  const say = (r) => `${r.calls} draws, ${r.triangles > 1e4 ? `${Math.round(r.triangles / 1000)} thousand` : r.triangles} triangles`;
  for (const [name, at] of Object.entries(PLACES)) {
    if (PROVE && name !== 'bakery') continue;
    const r = await p.evaluate(around, { at, again: PROVE ? 3 : 1 });
    console.log(`${name}: from above ${say(r.above)}; through the camera at most ${say(r.camera)}, looking ${r.camera.way}`);
    must(`all that the camera sees from the ${name} has arrived`, r.whole);
    must(`from above, the ${name} ${PROVE ? 'drawn three times is seen' : 'is light'}`, over(r.above, MOST.above) === PROVE, say(r.above));
    must(`through the camera, the ${name} ${PROVE ? 'drawn three times is seen' : 'is no heavier than it was'}`, over(r.camera, MOST.camera) === PROVE, say(r.camera));
  }
});
