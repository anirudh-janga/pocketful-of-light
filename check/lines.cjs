// Do pencil lines stay on the thing itself? One that falls on what stands behind looks like a dark glow round it.
/** Runs in the page, on the last picture drawn: how many dots have a line, and which part of them lies behind an edge, not on it. */
exports.lines = () => {
  const LINE = 40; // of 255: strong enough to be seen
  const STEP = 0.01; // how far behind, in the painter's own measure of depth: about 3 cm from half a metre away
  const real = (h) => (h & 0x7c00 ? 2 ** (((h >> 10) & 31) - 15) * (1 + (h & 1023) / 1024) : 0);
  const lines = (painter, renderer) => {
    const { base, out } = painter.to;
    const { width: w, height: h } = out;
    const [ink, far] = [new Uint8Array(w * h * 4), new Uint16Array(w * h * 4)];
    renderer.readRenderTargetPixels(out, 0, 0, w, h, ink);
    renderer.readRenderTargetPixels(base, 0, 0, w, h, far);
    const depth = Float32Array.from({ length: w * h }, (_, k) => real(far[k * 4 + 3]));
    let [drawn, behind] = [0, 0];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const k = y * w + x;
        if (ink[k * 4 + 3] < LINE) continue;
        drawn++;
        const round = [depth[k - 1], depth[k + 1], depth[k - w], depth[k + w]];
        const [before, after] = [depth[k] - Math.min(...round), Math.max(...round) - depth[k]];
        if (before > STEP && before > 3 * after) behind++;
      }
    }
    return { drawn, behind: drawn ? behind / drawn : 0 };
  };
  /** Looks down on what the catalogue shows, with the floor solid, so that there is something behind it. */
  globalThis.linesFromAbove = (stage) => {
    const { floor, high } = stage;
    floor.material.depthWrite = true;
    stage.high = 0.9;
    stage.draw();
    const found = lines(stage.painter, stage.renderer);
    floor.material.depthWrite = false;
    stage.high = high;
    return found;
  };
};
