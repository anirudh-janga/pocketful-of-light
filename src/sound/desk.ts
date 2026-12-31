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

/** A spot in the world that a sound comes from: to one side of you, and duller and softer when it is behind you. */
export interface Place { into: AudioNode; turn(right: number, behind: number): void; /** lets go of it, when the sound is over */ away(): void }
const ASIDE = 0.6; // even water right beside you is heard in the other ear too
const ONE_EAR = 0.25; // the share taken off then, as both sides of the recording meet in one ear
const FRONT = 16000; // Hz: all there is in the recordings
const BACK = 2800; // Hz: your own ears keep the brightest part of what is behind you out
const SOFTER = 0.25; // the share that is lost behind you
const TURNING = 0.12; // seconds: quick enough to follow your head, slow enough never to click

export function place(c: BaseAudioContext, out: AudioNode): Place {
  const [dull, soft, aside] = [c.createBiquadFilter(), c.createGain(), c.createStereoPanner()];
  dull.type = 'lowpass';
  dull.Q.value = 0; // no ring at the edge
  dull.frequency.value = FRONT;
  dull.connect(soft).connect(aside).connect(out);
  return {
    into: dull,
    turn(right, behind) {
      dull.frequency.setTargetAtTime(FRONT * (BACK / FRONT) ** behind, c.currentTime, TURNING);
      soft.gain.setTargetAtTime((1 - SOFTER * behind) * (1 - ONE_EAR * Math.abs(right)), c.currentTime, TURNING);
      aside.pan.setTargetAtTime(right * ASIDE, c.currentTime, TURNING);
    },
    away: () => aside.disconnect(),
  };
}
