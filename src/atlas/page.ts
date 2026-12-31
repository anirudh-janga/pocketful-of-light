import { iceOn } from '../world/weather.ts';
import { chosen, choose, told } from '../world/journey.ts';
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
  private readonly line: HTMLElement;
  private readonly stops = new Map<string, HTMLButtonElement>();
  private readonly world: World;
  private atlas: Atlas | null = null;
  private last = -Infinity;
  private count = 0;

  constructor(sheet: HTMLDialogElement, world: World) {
    this.sheet = sheet;
    this.world = world;
    this.canvas = sheet.querySelector('canvas')!;
    this.canvas.width = this.canvas.height = WIDE;
    this.line = sheet.querySelector('#told')!;
    sheet.querySelector<HTMLElement>('.shut')!.onclick = () => sheet.close();
    sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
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
    this.mark(this.atlas);
    this.sheet.showModal();
    this.fit();
    this.last = -Infinity;
    this.draw(performance.now());
  }

  /** A button over every stop, that a finger, a mouse and the keyboard can press. */
  private mark(atlas: Atlas): void {
    for (const b of this.stops.values()) b.remove();
    this.stops.clear();
    for (const { name, x, y } of atlas.stops()) {
      const button = document.createElement('button');
      button.className = 'stop';
      button.ariaLabel = `Ride to ${name}`;
      [button.style.left, button.style.top] = [x, y].map((v) => `${((v + 0.5) / WIDE) * 100}%`);
      button.onclick = () => {
        choose(this.world, name);
        this.last = -Infinity; // shown at once
      };
      this.canvas.parentElement!.append(button);
      this.stops.set(name, button);
    }
  }

  /** As large as the screen allows. */
  private fit(): void {
    const edge = 2 * parseFloat(getComputedStyle(this.sheet).paddingLeft);
    const room = Math.min(innerWidth - edge, innerHeight - edge - this.line.offsetHeight) * devicePixelRatio;
    const size = Math.max(1, Math.floor(room / WIDE)) * (WIDE / devicePixelRatio);
    this.canvas.style.width = this.canvas.style.height = `${size}px`;
  }

  draw(now: number): void {
    if (!this.atlas || !this.open || now - this.last < OFTEN) return;
    this.last = now;
    const { season, day, hour } = this.world.state;
    const inks = inksOf(season, iceOn(season, day + hour / 24) > 0.5).map((ink) => parseInt(ink.slice(1), 16));
    const { dots } = this.atlas.now(this.count % (BLINK + 1) < BLINK, this.count);
    this.count++;
    const words = told(this.world);
    if (words !== this.line.textContent) {
      this.line.textContent = words;
      this.fit(); // it may take two lines now
    }
    const to = chosen(this.world);
    for (const [name, button] of this.stops) button.ariaPressed = String(name === to?.name);
    const picture = new ImageData(WIDE, WIDE);
    dots.forEach((dot, k) => {
      const ink = inks[dot];
      picture.data.set([ink >> 16, (ink >> 8) & 255, ink & 255, 255], k * 4);
    });
    this.canvas.getContext('2d')!.putImageData(picture, 0, 0);
  }
}
