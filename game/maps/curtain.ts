import './curtain.css';
// Between two places. Each place of the game is a page of its own, so that leaving it frees everything it held.
// A curtain closes over the place you leave, and the same curtain is there when the next one begins, until all of it is ready:
// flowers come up out of the dark as it loads. A new place needs only this, and its curtain in its own page.
const GROWN = ['tulip', 'foxglove', 'daisy', 'rose-tea', 'iris', 'poppy', 'lavender'];
const PICTURES = new URL('./art/maps/curtain/', document.baseURI).href;
const CLOSING = 450; // thousandths of a second

export interface Next {
  page: string;
  title: string;
  words: string;
}

const box = (): HTMLElement => {
  let el = document.getElementById('curtain');
  if (!el) {
    el = document.createElement('div');
    el.id = 'curtain';
    el.className = 'up';
    document.body.append(el);
  }
  if (!el.querySelector('.grow')) {
    el.setAttribute('role', 'status');
    const row = document.createElement('div');
    row.className = 'grow';
    row.setAttribute('aria-hidden', 'true');
    row.append(
      ...GROWN.map((name) => {
        const i = new Image();
        i.src = `${PICTURES}${name}.webp`;
        i.alt = '';
        return i;
      }),
    );
    el.append(row);
  }
  return el;
};

const say = (el: HTMLElement, title: string, words: string): void => {
  for (const [tag, text] of [
    ['h1', title],
    ['p', words],
  ] as const) {
    const line = el.querySelector(tag) ?? el.appendChild(document.createElement(tag));
    line.textContent = text;
    line.after(el.querySelector('.grow')!);
  }
};

export const Curtain = {
  /** How much of this place is ready, from 0 to 1. */
  share(ready: number): void {
    const el = box();
    const flowers = [...el.querySelectorAll('img')];
    flowers.forEach((f, k) => {
      // from the middle outward, each a little after the last
      const late = Math.abs(k - (flowers.length - 1) / 2) / flowers.length;
      f.style.setProperty('--up', Math.max(0, Math.min(1, (ready - late * 0.9) / 0.55)).toFixed(3));
    });
  },
  /** The place is ready and can be seen. */
  open(): void {
    this.share(1);
    box().classList.add('up');
  },
  /** Something went wrong: says so, and offers to try again. */
  trouble(words: string): void {
    const el = box();
    say(el, 'Not quite there', words);
    if (el.querySelector('button')) return;
    const again = document.createElement('button');
    again.textContent = 'Try again';
    again.addEventListener('click', () => location.reload());
    el.append(again);
  },
};

/** Closes the curtain and goes to another place. */
export function travel(next: Next): void {
  const el = box();
  say(el, next.title, next.words);
  Curtain.share(0);
  el.getBoundingClientRect();
  el.classList.remove('up');
  setTimeout(() => location.assign(next.page), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : CLOSING);
}

/** Gives the graphics memory back at once on leaving, and begins afresh if the browser brings the old page back. */
export function freeOnLeaving(gl: WebGL2RenderingContext): void {
  addEventListener('pagehide', () => gl.getExtension('WEBGL_lose_context')?.loseContext());
  addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
}
