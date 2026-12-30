import type { View } from './view.ts';
// How much this machine can draw. It starts from what the machine says about itself, and
// goes down a step when frames are slow. While they are quick it climbs, until it has once been too much:
// after that it never climbs again, so it never swings.
interface Step { dots: number; sharp: number; grass: number; mirror: number }
/** dots: how many a frame has. sharp: how early finer shapes are used. */
const STEPS: readonly Step[] = [
  { dots: 8.3e6, sharp: 1.7, grass: 1, mirror: 900 }, // a strong graphics chip and a fine screen
  { dots: 4.2e6, sharp: 1.25, grass: 1, mirror: 720 },
  { dots: 2.4e6, sharp: 1, grass: 0.8, mirror: 540 },
  { dots: 1.5e6, sharp: 0.8, grass: 0.55, mirror: 400 },
  { dots: 0.9e6, sharp: 0.6, grass: 0.35, mirror: 260 },
];
const SLOW = 1 / 40;
const QUICK = 1 / 57;
const WINDOW = 90; // frames

export class Pace {
  step: number;
  private readonly view: View;
  private readonly times: number[] = [];
  private readonly best: number;
  private fell = false;

  constructor(view: View) {
    this.view = view;
    const gl = view.renderer.getContext();
    const about = gl.getExtension('WEBGL_debug_renderer_info');
    const chip = about ? String(gl.getParameter(about.UNMASKED_RENDERER_WEBGL)) : '';
    this.step = firstStep(chip, navigator.hardwareConcurrency ?? 4, matchMedia('(pointer: coarse)').matches, navigator.maxTouchPoints);
    this.best = highest(this.step);
    this.apply();
  }

  private apply(): void {
    const s = STEPS[this.step];
    this.view.crowd.sharp = s.sharp;
    this.view.meadow.ease(s.grass);
    this.view.mirror.high = s.mirror;
  }

  /** How many dots to draw: the screen's own, unless that is too many. */
  size(): { w: number; h: number } {
    const by = Math.min(devicePixelRatio, 2);
    const [w, h] = [innerWidth * by, innerHeight * by];
    const less = Math.min(1, Math.sqrt(STEPS[this.step].dots / (w * h)));
    return { w: Math.max(2, Math.round(w * less)), h: Math.max(2, Math.round(h * less)) };
  }

  learn(seconds: number): void {
    if (seconds > 0.5) return; // the page was put away for a while
    this.times.push(seconds);
    if (this.times.length < WINDOW) return;
    const middle = this.times.sort((a, b) => a - b)[WINDOW >> 1];
    this.times.length = 0;
    const next = stepAfter(this.step, middle, this.best, this.fell);
    if (next === this.step) return;
    this.fell ||= next > this.step;
    this.step = next;
    this.apply();
  }
}

/** Exported for its test: the step after some frames that took this long. */
export function stepAfter(step: number, seconds: number, best: number, fell: boolean): number {
  if (seconds > SLOW) return Math.min(step + 1, STEPS.length - 1);
  return seconds < QUICK && step > best && !fell ? step - 1 : step;
}

/** Exported for its test: how far it may climb. Phones and tablets have less memory, so only one step. */
export const highest = (first: number): number => (first >= 3 ? first - 1 : 0);

/** Exported for its test: what to begin with, from what the machine says. */
export function firstStep(chip: string, cores: number, touch: boolean, fingers = 0): number {
  if (/swiftshader|llvmpipe|software/i.test(chip)) return 4;
  // an iPad with a keyboard says it has a mouse, but no Mac can feel fingers
  if (touch || (/apple/i.test(chip) && fingers > 1)) return 3;
  if (/apple m\d+ (max|ultra)|rtx|radeon (rx|pro)/i.test(chip)) return 0;
  if (/apple m\d+|geforce|radeon|arc/i.test(chip) || cores >= 12) return 1;
  return 2;
}
