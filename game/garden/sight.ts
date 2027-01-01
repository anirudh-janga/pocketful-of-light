import type { Eye } from './pictures.ts';
import { clamp, groundAt, mix, uOf, vOf } from './geo.ts';
import type { Place } from './place.ts';
// What part of the garden is seen: it follows the traveler softly, or looks wherever a finger drags it, and never past the wood.
// Dots for each point of the screen. More than the first cannot be told apart. If the device cannot keep up, it gets fewer.
const DOTS = [2.5, 2, 1.6, 1.25];
const SLOW = 1 / 45;
const TRIES = 90; // pictures in a row before that is decided

export class Sight {
  /** Somebody is looking about on their own. */
  free = false;
  private u = 0;
  private v = 0;
  private want: number;
  private zoom = 0;
  private step = 0;
  private late = 0;

  private readonly view: HTMLCanvasElement;
  private readonly place: Place;

  /** `want` is how near it looks at first: 1 is as near as in the village. */
  constructor(view: HTMLCanvasElement, place: Place, want = 1) {
    this.want = want;
    this.view = view;
    this.place = place;
  }

  /** How many points of the screen a unit takes when nothing was zoomed. */
  private get base(): number {
    const { clientWidth: w, clientHeight: h } = this.view;
    return Math.max(Math.min(w / 8.6, h / 11.5), w > h ? h / 12.5 : 0);
  }
  get eye(): Eye & { scale: number } {
    return { u: this.u, v: this.v, zoom: this.zoom, scale: this.zoom };
  }

  move(du: number, dv: number): void {
    this.free = true;
    this.u += du;
    this.v += dv;
    this.hold();
  }
  zoomBy(by: number): void {
    this.want = clamp(this.want * by, 0.6, 2.2);
  }
  follow(x: number, y: number, k: number): void {
    this.u = mix(this.u, uOf(x, y), k);
    this.v = mix(this.v, vOf(x, y, 0.5), k);
    this.hold();
  }
  /** Whether a spot is well inside the picture. */
  near(x: number, y: number): boolean {
    const { clientWidth: w, clientHeight: h } = this.view;
    return Math.abs(uOf(x, y) - this.u) * this.zoom < w * 0.4 && Math.abs(vOf(x, y) - this.v) * this.zoom < h * 0.4;
  }
  live(dt: number, x: number, y: number): void {
    const z = this.base * this.want;
    this.zoom = this.zoom ? mix(this.zoom, z, 1 - Math.exp(-dt * 9)) : z;
    if (!this.free) this.follow(x, y, 1 - Math.exp(-dt * 4.5));
  }

  /** Keeps every corner of the picture on painted land. */
  private hold(): void {
    const { from, to, seen } = this.place;
    const zoom = this.zoom || this.base;
    const hw = this.view.clientWidth / zoom / 2;
    const hh = this.view.clientHeight / zoom / 2;
    if (seen) {
      // a room smaller than the picture stays in its middle
      const within = (at: number, low: number, high: number): number => (low > high ? (low + high) / 2 : clamp(at, low, high));
      this.u = within(this.u, seen[0] + hw, seen[2] - hw);
      this.v = within(this.v, seen[1] + hh, seen[3] - hh);
      return;
    }
    const corners = [
      [-hw, -hh],
      [hw, -hh],
      [-hw, hh],
      [hw, hh],
    ].map(([a, b]) => groundAt(a, b));
    const [x, y] = groundAt(this.u, this.v);
    const keep = (at: number, k: 0 | 1): number => {
      const low = from[k] - Math.min(...corners.map((c) => c[k]));
      const high = to[k] - Math.max(...corners.map((c) => c[k]));
      return low > high ? (low + high) / 2 : clamp(at, low, high);
    };
    const [hx, hy] = [keep(x, 0), keep(y, 1)];
    this.u = uOf(hx, hy);
    this.v = vOf(hx, hy);
  }

  /** Hears how long each picture took, and draws with fewer dots if they keep coming late. */
  pace(seconds: number): void {
    this.late = seconds > SLOW && seconds < 0.2 ? this.late + 1 : Math.max(0, this.late - 2);
    if (this.late < TRIES || this.step === DOTS.length - 1) return;
    this.step++;
    this.late = 0;
  }

  /** Fits the picture to the screen, and says what it shows in the screen's own dots. */
  fit(): Eye {
    const { view } = this;
    const dots = Math.min(devicePixelRatio, DOTS[this.step]);
    const w = Math.round(view.clientWidth * dots);
    const h = Math.round(view.clientHeight * dots);
    if (view.width !== w || view.height !== h) {
      view.width = w;
      view.height = h;
    }
    return { u: this.u, v: this.v, zoom: (this.zoom || this.base) * dots };
  }
}
