import { place } from './desk.ts';
import type { Place } from './desk.ts';
import type { Spot } from './perch.ts';
import { side } from './water.ts';
import type { Listener } from './thrush.ts';
// One sound that comes from one spot, until it is over. It is heard from there however you turn or walk meanwhile.
const FOLLOW = 0.03; // seconds
const INDOORS = 0.7;

/** Which part of a recording, in seconds, and how loud it is for one who stands at `ears`. */
export interface Piece { of: AudioBuffer; at: number; long: number; carries(ears: Spot): number }

export class Here {
  private readonly c: AudioContext;
  private readonly spot: Spot;
  private readonly piece: Piece;
  private readonly from: Place;
  private readonly loud: GainNode;

  constructor(c: AudioContext, out: AudioNode, spot: Spot, piece: Piece, over: (it: Here) => void) {
    [this.c, this.spot, this.piece] = [c, spot, piece];
    this.from = place(c, out);
    this.loud = c.createGain();
    this.loud.gain.value = 0;
    const s = c.createBufferSource();
    s.buffer = piece.of;
    s.connect(this.loud).connect(this.from.into);
    s.onended = () => {
      this.from.away();
      over(this);
    };
    s.start(0, piece.at, piece.long);
  }

  hear({ x, z, high, ahead }: Listener, inside: boolean): void {
    const { spot } = this;
    const far = Math.hypot(spot.x - x, spot.z - z) || 1;
    const { right, behind } = side({ x: (spot.x - x) / far, z: (spot.z - z) / far }, ahead);
    this.from.turn(right, behind);
    this.loud.gain.setTargetAtTime(this.piece.carries({ x, y: high, z }) * (inside ? INDOORS : 1), this.c.currentTime, FOLLOW);
  }
}
