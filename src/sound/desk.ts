// Where the recordings come together: how a loop is joined, and how loud the whole valley is.
// The check in check/sound.cjs plays the same desk faster than life, and listens for clicks and crackle.
export const LOUD = 1.7; // the recordings are kept soft, so that no bird is cut off at the top
const SEAM = 0.5; // each loop carries this much of itself at both ends, so it joins without a gap

/** Everything that is heard goes through here. */
export function desk(c: BaseAudioContext): GainNode {
  const out = c.createGain();
  out.gain.value = 0;
  const even = c.createDynamicsCompressor();
  even.threshold.value = -14;
  even.ratio.value = 3;
  out.connect(even).connect(c.destination);
  return out;
}

/** The part of a recording that is played round and round, in seconds. */
export const round = (long: number): { from: number; to: number } =>
  ({ from: SEAM / 2, to: Math.min(long, Math.floor(long - SEAM * 2 + 0.1) + SEAM / 2) });

/** Starts a recording that never ends, still silent. `start`, from 0 to 1, is where in it to begin. */
export function loop(c: BaseAudioContext, b: AudioBuffer, out: AudioNode, start: number): GainNode {
  const [s, g] = [c.createBufferSource(), c.createGain()];
  const { from, to } = round(b.duration);
  s.buffer = b;
  s.loop = true;
  s.loopStart = from;
  s.loopEnd = to;
  g.gain.value = 0;
  s.connect(g).connect(out);
  s.start(0, from + start * (to - from));
  return g;
}
