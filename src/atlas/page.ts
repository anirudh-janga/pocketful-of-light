import { iceOn } from '../world/weather.ts';
import type { World } from '../world/world.ts';
import { Atlas } from './atlas.ts';
import { WIDE } from './chart.ts';
import { inksOf } from './inks.ts';
// The map on the screen. It is drawn a few times a second, as an old game would be, and each dot
// of it is the same whole number of the screen's own dots.
const OFTEN = 125; // milliseconds between two pictures
const BLINK = 4; // pictures for which your mark shows, before it is gone for one

export class MapPage {
  private readonly sheet: HTMLDialogElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly world: World;
  private atlas: Atlas | null = null;
  private last = -Infinity;
  private count = 0;

  constructor(sheet: HTMLDialogElement, world: World) {
    this.sheet = sheet;
    this.world = world;
    this.canvas = sheet.querySelector('canvas')!;
    this.canvas.width = this.canvas.height = WIDE;
    sheet.addEventListener('click', (e) => { if (e.target !== this.canvas) sheet.close(); });
    sheet.addEventListener('keydown', (e) => {
      if (e.key.toLowerCase() !== 'm' || e.repeat) return;
      e.stopPropagation(); // or the same press would open it again
      sheet.close();
    });
    addEventListener('resize', () => this.fit());
  }

  get open(): boolean {
    return this.sheet.open;
  }

  show(): void {
    this.atlas = new Atlas(this.world); // afresh each time, for whatever was let in since
    this.sheet.showModal();
    this.fit();
    this.last = -Infinity;
    this.draw(performance.now());
  }

  /** As large as the screen allows. */
  private fit(): void {
    const edge = 2 * parseFloat(getComputedStyle(this.sheet).paddingLeft);
    const room = Math.min(innerWidth - edge, innerHeight - edge) * devicePixelRatio;
    const size = Math.max(1, Math.floor(room / WIDE)) * (WIDE / devicePixelRatio);
    this.canvas.style.width = this.canvas.style.height = `${size}px`;
  }

  draw(now: number): void {
    if (!this.atlas || !this.open || now - this.last < OFTEN) return;
    this.last = now;
    const { season, day, hour } = this.world.state;
    const inks = inksOf(season, iceOn(season, day + hour / 24) > 0.5).map((ink) => parseInt(ink.slice(1), 16));
    const { dots } = this.atlas.now(this.count++ % (BLINK + 1) < BLINK);
    const picture = new ImageData(WIDE, WIDE);
    dots.forEach((dot, k) => {
      const ink = inks[dot];
      picture.data.set([ink >> 16, (ink >> 8) & 255, ink & 255, 255], k * 4);
    });
    this.canvas.getContext('2d')!.putImageData(picture, 0, 0);
  }
}
