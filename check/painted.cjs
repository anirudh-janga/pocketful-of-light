// What the checks of the painted village share. Each runs in the page, where the game's own clock stands still and is
// stepped by hand, and chance always falls the same way, so that every run takes the same steps.
exports.READY = 'document.querySelector("#curtain.up") !== null';
/** With PROVE=1 a check puts its own fault in on purpose, and must then see it. */
exports.PROVE = process.env.PROVE === '1';

/** Before the page: chance that is the same each time, and a count of the bytes that lie on the graphics chip. */
exports.before = () => {
  let a = 7;
  Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const asked = globalThis.matchMedia.bind(globalThis);
  globalThis.matchMedia = (q) => (/pointer: ?coarse/.test(q) ? { matches: true } : asked(q)); // it holds what a phone holds
  const G = WebGL2RenderingContext.prototype;
  const sizes = new Map();
  globalThis.chipBytes = () => [...sizes.values()].reduce((n, b) => n + b, 0);
  const wrap = (name, first) => { const real = G[name]; G[name] = function (...v) { first.call(this, ...v); return real.apply(this, v); }; };
  const bound = {};
  const at = (gl, target) => gl.getParameter(target === gl.TEXTURE_2D ? gl.TEXTURE_BINDING_2D : gl.TEXTURE_BINDING_2D_ARRAY);
  const all = (w, h, levels) => { let n = 0; for (let i = 0; i < levels; i++) n += Math.max(1, w >> i) * Math.max(1, h >> i); return n * 4; };
  wrap('texStorage3D', function (t, levels, _, w, h, d) { sizes.set(at(this, t), all(w, h, levels) * d); });
  wrap('texStorage2D', function (t, levels, _, w, h) { sizes.set(at(this, t), all(w, h, levels)); });
  wrap('texImage2D', function (t, level, _, ...r) {
    if (level) return;
    const [w, h] = r.length > 3 ? r : [r.at(-1)?.width ?? 0, r.at(-1)?.height ?? 0];
    sizes.set(at(this, t), w * h * 4);
  });
  wrap('bindBuffer', (target, b) => { bound[target] = b; });
  wrap('bufferData', (target, data) => { sizes.set(bound[target], data?.byteLength ?? data ?? 0); });
  for (const kind of ['Texture', 'Buffer']) wrap(`delete${kind}`, (q) => { sizes.delete(q); });
};

/** In the page: what a check does with the game's own handles. */
exports.hands = () => {
  const S = globalThis.scene;
  const run = (seconds) => { for (let i = 0; i < seconds * 30; i++) S.live(1 / 30); };
  const until = (done, seconds) => { for (let i = 0; i < seconds * 30 && !done(); i++) S.live(1 / 30); return done(); };
  globalThis.requestAnimationFrame = () => 0;
  globalThis.hands = {
    run, until,
    /** Brings a traveler to the platform, waits for the train and steps in. */
    board() {
      until(() => S.train.state === 'wait', 400);
      Object.assign(S.me, { x: -3, y: 9.3, way: [] });
      S.train.wait = 15;
      S.board();
      run(3);
      return S.me.ride;
    },
    /** Rides on for so many seconds, and says how far the traveler ever jumped against the train. */
    ride(seconds) {
      let worst = 0;
      for (let i = 0; i < seconds * 30; i++) {
        const before = S.me.x - S.train.x;
        S.live(1 / 30);
        worst = Math.max(worst, Math.abs(S.me.x - S.train.x - before));
      }
      return worst;
    },
    press(words) { [...document.querySelectorAll('#acts button')].find((b) => words.test(b.textContent))?.click(); },
    /** Waits until all that is in view has arrived. */
    async arrive() {
      for (let i = 0; i < 300; i++) {
        S.step();
        if (S.keepUp(.5)) break;
        await new Promise((ok) => setTimeout(ok, 15));
      }
    },
    /** The same, and draws it. */
    async settle() {
      await this.arrive();
      S.keepUp(1); S.draw();
      return S.keepUp(1);
    },
  };
};

/** Opens the village afresh for a check, at the size of a phone held upright. */
exports.open = async (p) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.addInitScript(exports.before);
  await p.reload();
  await p.waitForFunction(exports.READY, null, { timeout: 90000 });
  await p.evaluate(exports.hands);
  await p.addStyleTag({ content: '#curtain,dialog.choose{display:none!important}' });
};
