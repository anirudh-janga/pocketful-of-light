const fs = require('node:fs');
const path = require('node:path');
const { play } = require('./browser.cjs');
const { READY, PROVE, open } = require('./painted.cjs');
// Nothing flashes. Moments of the village are played at 60 pictures a second, and each picture is laid on the one before:
// a patch of 8 by 8 dots that changes all at once, and is calm just before and just after, is a flash.
// `village-moments.png` shows what was played, a row of four pictures for each moment.
const MOST = { size: 4, whole: 6 }; // patches that hang together, and how much a whole picture may change, out of 255

/** In the page, before each moment: who stands where, and when. Each is played on for so many pictures. */
const MOMENTS = {
  walking: { at: 'me(1, -4); S.clock = 11; S.go(-3, -9)', for: 60 },
  'into-the-bakery': { at: 'me(-9.8, -6); S.clock = 11; S.go(-7.7, -3.5)', for: 200 },
  'the-roof-lifts': { at: 'me(village.atDoor(village.DOORS[0], 0, .42)); S.clock = 11; S.me.a = S.me.turnTo = 2', for: 45 },
  'to-your-door-at-night': { at: 'me(village.atDoor(village.DOORS[4], 0, -2)); S.clock = 21; S.go(...xy(village.atDoor(village.DOORS[4], 0, -.9)))', for: 50 },
  'the-train-comes': { at: 'me(0, 9); S.clock = 15; Object.assign(S.train, { state: "come", x: -9, v: 4, wait: 0 })', for: 100 },
  'the-train-leaves-at-dusk': { at: 'me(2, 9.3); S.clock = 19.8; hands.until(() => S.train.state === "wait", 400); S.train.wait = 0', for: 100 },
  'the-hours-turned': { at: 'me(0, -5); S.clock = 16', for: 100, each: 'S.clock = 16 + t / 20' },
  'by-the-fire': { at: 'me(village.spot(-5.5, -24)); S.clock = 20.5; hands.run(3)', for: 50 },
};

/** Puts a moment in its place. */
const begin = async (at) => {
  const S = globalThis.scene, village = globalThis.village, hands = globalThis.hands;
  const xy = (q) => (Array.isArray(q) ? q : [q.x, q.y]);
  const me = (...q) => { const [x, y] = xy(q.length > 1 ? q : q[0]); Object.assign(S.me, { x, y, z: village.floor(x, y), way: [], then: null, ride: false }); S.back(); S.cam.cut = 1; };
  me(0, -5);
  hands.run(1.5); // the roof and the doors of the moment before come to rest
  new Function('S', 'village', 'hands', 'xy', 'me', at)(S, village, hands, xy, me);
  S.live(1 / 60);
  await hands.settle();
  for (let i = 0; i < 99 && !S.ready; i++) { S.step(); await new Promise((ok) => setTimeout(ok, 30)); }
  await hands.settle();
  Object.assign(S.cam, { free: 1, follow: null, vu: 0, vv: 0 }); // the eye holds still, or every leaf would change its dot
};

/** Plays it on and looks for flashes. `fault` spoils one picture: a dark patch, or all of it a little lighter. */
const watch = async ({ many, each, fault }) => {
  const S = globalThis.scene, view = document.querySelector('#view'), W = 48, H = 104;
  const canvas = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); return c.getContext('2d', { willReadFrequently: true }); };
  const half = canvas(W * 4, H * 4), tiny = canvas(W, H), strip = canvas(195 * 4, 422);
  // a person is drawn from sixteen sides: as they turn, their picture and its long shadow change at once, as they should
  const V = globalThis.village, turned = [];
  const sides = new Map([...S.folk, S.me].map((q) => [q, q.k]));
  const turning = () => [...sides].filter(([q, k]) => { sides.set(q, q.k); return q.k !== k && !q.hidden; }).map(([q]) => {
    const x = (V.U(q.x, q.y) - S.cam.u) * S.cam.z + 195, y = 422 - (V.V(q.x, q.y, q.z) - S.cam.v) * S.cam.z;
    return [x - .6 * S.cam.z, y - 1.6 * S.cam.z, x + 2.8 * S.cam.z, y + .9 * S.cam.z].map((v) => v / 8);
  });
  const turn = each && new Function('S', 't', each), seen = [];
  for (let t = 0; t < many; t++) {
    turn?.(S, t);
    S.live(1 / 60); S.step(); S.keepUp(1 / 60); S.draw();
    turned.push(turning());
    half.drawImage(view, 0, 0, W * 4, H * 4);
    if (fault === 'patch' && t === 20) { half.fillStyle = '#123'; half.fillRect(64, 160, 16, 16); }
    if (fault === 'whole' && t === 20) { half.fillStyle = 'rgba(255,255,255,.1)'; half.fillRect(0, 0, W * 4, H * 4); }
    tiny.drawImage(half.canvas, 0, 0, W, H);
    const d = tiny.getImageData(0, 0, W, H).data, grey = new Float32Array(W * H);
    for (let i = 0; i < grey.length; i++) grey[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
    seen.push(grey);
    const k = [0, 1, 2, 3].findIndex((q) => t === Math.round(q * (many - 1) / 3));
    if (k >= 0) strip.drawImage(view, k * 195, 0, 195, 422);
  }
  const step = (t, i) => Math.abs(seen[t][i] - seen[t - 1][i]);
  const flashes = [];
  let whole = 0;
  for (let t = 4; t < many - 3; t++) {
    let sum = 0;
    const at = new Set();
    for (let i = 0; i < W * H; i++) {
      const now = step(t, i);
      sum += now;
      if (now < 8) continue;
      let calm = 0;
      const blink = Math.abs(seen[t + 1][i] - seen[t - 1][i]) < now / 3; // there for one picture, and gone again
      for (let q = -3; q <= 3; q++) if (q && !(blink && q === 1)) calm = Math.max(calm, step(t + q, i));
      const [x, y] = [i % W, Math.floor(i / W)];
      if (now > 3 * calm + 2 && !turned[t].some(([l, a, r, b]) => x >= l - 1 && x <= r && y >= a - 1 && y <= b)) at.add(i);
    }
    // what hangs together is one flash; a face or a wheel that passes by is smaller than one
    for (const i of at) {
      const one = [i];
      at.delete(i);
      for (const k of one) for (const n of [k - 1, k + 1, k - W, k + W]) if (at.delete(n)) one.push(n);
      flashes.push({ t, x: (i % W) * 8, y: Math.floor(i / W) * 8, size: one.length });
    }
    whole = Math.max(whole, sum / W / H);
  }
  flashes.sort((a, b) => b.size - a.size);
  return { flashes, whole, strip: strip.canvas.toDataURL('image/png') };
};

/** All the strips under each other, as one picture. */
const sheet = async (rows) => {
  const all = await Promise.all(rows.map(async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }));
  const c = Object.assign(document.createElement('canvas'), { width: all[0].width, height: all.reduce((n, i) => n + i.height + 6, 0) }), g = c.getContext('2d');
  all.forEach((i, k) => g.drawImage(i, 0, k * (i.height + 6)));
  return c.toDataURL('image/png').split(',')[1];
};

play(4346, 'village.html', READY, async (p, must) => {
  const only = process.env.MOMENT, rows = [];
  await open(p);
  for (const [name, m] of Object.entries(MOMENTS)) {
    if (only && name !== only || PROVE && name !== 'walking') continue;
    for (const fault of PROVE ? ['', 'patch', 'whole'] : ['']) {
      const from = Date.now();
      await p.evaluate(begin, m.at);
      const r = await p.evaluate(watch, { many: m.for, each: m.each, fault });
      const big = r.flashes[0]?.size ?? 0, say = `largest ${JSON.stringify(r.flashes.slice(0, 3))}, all of it ${r.whole.toFixed(2)}`;
      if (process.env.SAY) console.log(name, fault, say, Date.now() - from, 'ms');
      if (fault === 'patch') must('a patch that flashes is seen', big > MOST.size);
      else if (fault === 'whole') must('a picture that flashes is seen', r.whole > MOST.whole, say);
      else {
        must(`nothing flashes: ${name}`, big <= MOST.size, say);
        must(`no picture jumps: ${name}`, r.whole < MOST.whole, say);
        rows.push(r.strip);
      }
    }
  }
  if (process.env.REVIEW_DIR && !PROVE) fs.writeFileSync(path.join(process.env.REVIEW_DIR, 'village-moments.png'), Buffer.from(await p.evaluate(sheet, rows), 'base64'));
});
