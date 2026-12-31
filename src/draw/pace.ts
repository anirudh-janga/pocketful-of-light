import type { View } from './view.ts';
// How much this machine can draw. It starts from what the machine says about itself, and
// goes down a step when frames are late. While hardly any is late it climbs, until it has once been too much:
// after that it never climbs again, so it never swings. A screen shows a picture 60 times a second or skips one, so
// the usual frame looks quick even when every third is late. What is asked is how long they take taken together.
interface Step { dots: number; sharp: number; grass: number; mirror: number; spare: boolean; shade: boolean }
/** dots: how many a frame has. sharp: how early finer shapes are used. spare: far shadows and reflections by turns,
 * and edges smoothed afterwards. shade: soft shade in corners. */
const STEPS: readonly Step[] = [
  { dots: 8.3e6, sharp: 1.7, grass: 1, mirror: 900, spare: false, shade: true }, // a strong graphics chip and a fine screen
  { dots: 4.2e6, sharp: 1.25, grass: 1, mirror: 720, spare: false, shade: true },
  { dots: 2.4e6, sharp: 1, grass: 0.8, mirror: 540, spare: false, shade: true },
  { dots: 1.5e6, sharp: 0.5, grass: 0.5, mirror: 400, spare: true, shade: true },
  { dots: 0.9e6, sharp: 0.38, grass: 0.35, mirror: 260, spare: true, shade: false },
  { dots: 0.6e6, sharp: 0.3, grass: 0.2, mirror: 200, spare: true, shade: false },
];
const SLOW = 1 / 54; // about one in nine is late
const QUICK = 1 / 58.5;
const POOR = 1 / 40;
const WINDOW = 90; // frames
const ODD = 4; // the longest few do not count: a new shape came in, or a message was shown
const LATE = 0.025; // seconds: a picture was skipped
const ms = (seconds: number): string => `${Math.round(seconds * 1000)} ms`;
const KEPT = 'pocketful-pace';
const LASTS = 7 * 24 * 3600 * 1000; // ms: after a week it tries again, as the machine may have been busy with something else
const SMALL = 600; // a phone, by its shorter side

type Keeper = Pick<Storage, 'getItem' | 'setItem'>;
/** Exported for its test: the best step that an earlier visit found was not too much, or 0. Or every visit would climb
 *  until it stutters, and that would be on the first ride. */
export function recall(keeper: Pick<Storage, 'getItem'>, now: number): number {
  try {
    const { best, when } = JSON.parse(keeper.getItem(KEPT) ?? '{}') as { best?: number; when?: number };
    return Number.isInteger(best) && best! > 0 && best! < STEPS.length && now - (when ?? 0) < LASTS ? best! : 0;
  } catch {
    return 0; // private windows may refuse, and then it finds out anew
  }
}
/** Exported for its test. */
export function remember(keeper: Pick<Storage, 'setItem'>, best: number, when: number): void {
  try {
    keeper.setItem(KEPT, JSON.stringify({ best, when }));
  } catch { /* as above */ }
}

export class Pace {
  step: number;
  private readonly view: View;
  private readonly times: number[] = [];
  private best: number;
  private readonly keeper: Keeper;
  private fell = false;
  /** whether the last change was a climb, so that going down again means it was too much */
  private climbed = false;
  /** how often in a row the frames asked for the same change */
  private asked = 0;
  /** seconds a frame took of late, and how many of a hundred were late: for `?pace` */
  lately = { took: 0, late: 0 };
  /** what the late frames had to draw, how long the longest took, and the most work one gave us: for `?pace` */
  private why = new Map<string, number>();
  private worst = { frame: 0, work: 0 };
  private because = '';

  constructor(view: View, keeper: Keeper) {
    this.view = view;
    this.keeper = keeper;
    const gl = view.renderer.getContext();
    const about = gl.getExtension('WEBGL_debug_renderer_info');
    const chip = about ? String(gl.getParameter(about.UNMASKED_RENDERER_WEBGL)) : '';
    this.step = firstStep(chip, navigator.hardwareConcurrency ?? 4, matchMedia('(pointer: coarse)').matches, navigator.maxTouchPoints);
    this.best = Math.max(highest(this.step, Math.min(screen.width, screen.height) < SMALL), recall(keeper, Date.now()));
    this.apply();
  }

  private apply(): void {
    const s = STEPS[this.step];
    this.view.crowd.sharp = s.sharp;
    this.view.meadow.ease(s.grass);
    this.view.mirror.high = s.mirror;
    this.view.spare(s.spare);
    this.view.painter.shade = s.shade;
  }

  /** How many dots to draw: the screen's own, unless that is too many. */
  size(part = 1): { w: number; h: number } {
    const by = Math.min(devicePixelRatio, 2);
    const [w, h] = [innerWidth * by, innerHeight * by];
    const less = part * Math.min(1, Math.sqrt(STEPS[this.step].dots / (w * h)));
    return { w: Math.max(2, Math.round(w * less)), h: Math.max(2, Math.round(h * less)) };
  }

  /** In words, for whoever tries it on a phone. */
  say(): string {
    const { took, late } = this.lately;
    const { w, h } = this.size();
    const text = took ? `${Math.round(1 / took)} a second, ${Math.round(late)}% late · step ${this.step + 1} of ${STEPS.length} · ${w} × ${h}` : 'Measuring…';
    return this.because ? `${text}\n${this.because}` : text;
  }

  /** `work`: how much of it was ours to work out, before the graphics chip had its turn. */
  learn(seconds: number, work = 0): void {
    if (seconds > 0.5) return; // the page was put away for a while
    this.times.push(seconds);
    this.worst = { frame: Math.max(this.worst.frame, seconds), work: Math.max(this.worst.work, work) };
    if (seconds > LATE) this.why.set(this.view.extra, (this.why.get(this.view.extra) ?? 0) + 1);
    if (this.times.length < WINDOW) return;
    const took = usual(this.times);
    this.lately = { took, late: (100 * this.times.filter((t) => t > LATE).length) / WINDOW };
    this.times.length = 0;
    const late = [...this.why].map(([what, n]) => `${what} ${n}`).join(', ') || 'none';
    this.because = `late with: ${late} · longest ${ms(this.worst.frame)} · work up to ${ms(this.worst.work)}`;
    this.why.clear();
    this.worst = { frame: 0, work: 0 };
    const next = stepAfter(this.step, took, this.best, this.fell);
    this.asked = next === this.step ? 0 : this.asked + 1;
    if (this.asked < patience(next < this.step, took)) return;
    this.asked = 0;
    this.fell ||= next > this.step;
    if (next > this.step && this.climbed) {
      this.best = next;
      remember(this.keeper, next, Date.now());
    }
    this.climbed = next < this.step;
    this.step = next;
    this.apply();
  }
}

/** Exported for its test: how long a frame takes, all together but for the odd few. */
export function usual(times: readonly number[]): number {
  const kept = [...times].sort((a, b) => a - b).slice(0, times.length - ODD);
  return kept.reduce((sum, t) => sum + t, 0) / kept.length;
}
/** Exported for its test: how many times in a row a change has to be asked for. */
export const patience = (up: boolean, took: number): number => {
  if (up) return 4;
  return took > POOR ? 1 : 2;
};

/** Exported for its test: the step after some frames that took this long. */
export function stepAfter(step: number, seconds: number, best: number, fell: boolean): number {
  if (seconds > SLOW) return Math.min(step + 1, STEPS.length - 1);
  return seconds < QUICK && step > best && !fell ? step - 1 : step;
}

/** Exported for its test: how far it may climb. A tablet has less memory, so only one step. A phone
 *  stays: it has the dots of its screen already, and more grass would only warm it. */
export const highest = (first: number, small = false): number => (first < 3 ? 0 : small ? first : first - 1);

/** Exported for its test: what to begin with, from what the machine says. */
export function firstStep(chip: string, cores: number, touch: boolean, fingers = 0): number {
  if (/swiftshader|llvmpipe|software/i.test(chip)) return 4;
  // an iPad with a keyboard says it has a mouse, but no Mac can feel fingers
  if (touch || (/apple/i.test(chip) && fingers > 1)) return 3;
  if (/apple m\d+ (max|ultra)|rtx|radeon (rx|pro)/i.test(chip)) return 0;
  if (/apple m\d+|geforce|radeon|arc/i.test(chip) || cores >= 12) return 1;
  return 2;
}
