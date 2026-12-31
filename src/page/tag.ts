import type { Offer } from '../player/reach.ts';
// The small label beside a thing you can use. It keeps to its thing, and stays on the screen.
/** Where a point is on the picture: 0 to 1 from the left and from the top, and whether it is in front of you. */
export interface Seen { x: number; y: number; ahead: boolean }
export interface Room { wide: number; high: number; /** dots kept free above, at the sides and below */ top: number; side: number; low: number }
const GAP = 14; // dots between the label and the point it belongs to

/** The middle of the label's lower edge, in dots. What is behind you waits at the side you would turn to. */
export function place(seen: Seen, label: { wide: number; high: number }, room: Room): { x: number; y: number } {
  const hold = (v: number, low: number, high: number): number => Math.max(low, Math.min(high, v));
  const across = seen.ahead ? seen.x : Number(seen.x > 0.5);
  const down = seen.ahead ? seen.y : 0.5;
  return {
    x: hold(across * room.wide, label.wide / 2 + room.side, room.wide - label.wide / 2 - room.side),
    y: hold(down * room.high - GAP, label.high + room.top, room.high - room.low),
  };
}

export class Tag {
  private readonly button: HTMLElement;
  private text = '';
  private size = { wide: 0, high: 0 };

  constructor(button: HTMLElement) {
    this.button = button;
  }

  show(offer: Offer | null, where: (at: Offer['at']) => Seen): void {
    const { button } = this;
    const touch = document.body.classList.contains('touch');
    const text = offer ? offer.text + (touch ? '' : ' (E)') : '';
    if (text !== this.text) {
      this.text = text;
      button.hidden = !offer;
      if (offer) button.textContent = text;
      this.size = { wide: button.offsetWidth, high: button.offsetHeight };
    }
    if (!offer) return;
    const room = { wide: innerWidth, high: innerHeight, top: 70, side: 12, low: touch ? 150 : 16 };
    const { x, y } = place(where(offer.at), this.size, room);
    button.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  }
}
