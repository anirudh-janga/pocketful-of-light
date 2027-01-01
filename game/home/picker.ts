import { make } from '../garden/make.ts';
import { allShots, fileOf } from './album.ts';
import type { Shot } from './album.ts';
// Opens when you tap a frame: all your pictures, to choose the one that hangs there.

/** Comes back with the chosen picture, with `null` to leave the frame empty, or with nothing when it was closed. */
export async function pickShot(filled: boolean, toVillage: () => void): Promise<Shot | null | undefined> {
  const shots = await allShots();
  const addresses = shots.map((s) => URL.createObjectURL(fileOf(s)));
  return new Promise((done) => {
    const shut = make('button', { type: 'button', textContent: 'Close' });
    const empty = make('button', { type: 'button', textContent: 'Leave it empty', hidden: !filled });
    const title = make('h2', { textContent: shots.length ? 'Choose a picture' : 'No pictures yet', tabIndex: -1, autofocus: true });
    const page = make('div', { className: 'page' });
    const box = make(
      'dialog',
      { className: 'flowers shots', ariaLabel: 'Your pictures' },
      make('div', { className: 'top' }, title, empty, shut),
      page,
    );
    const end = (s?: Shot | null): void => {
      box.close();
      box.remove();
      for (const a of addresses) URL.revokeObjectURL(a);
      done(s);
    };
    if (shots.length) {
      page.append(
        make(
          'div',
          { className: 'prints' },
          ...shots.map((s, k) => {
            const name = s.title || s.place || 'A picture';
            const print = make(
              'button',
              { type: 'button', ariaLabel: name },
              make('img', { src: addresses[k], alt: '', loading: 'lazy', decoding: 'async' }),
              make('span', { textContent: name }),
            );
            print.addEventListener('click', () => end(s));
            return print;
          }),
        ),
      );
    } else {
      const go = make('button', { type: 'button', className: 'go', textContent: 'Go and take some' });
      go.addEventListener('click', () => {
        end();
        toVillage();
      });
      page.append(
        make('p', {
          textContent: 'Whatever you photograph in the village can hang here. Raise your camera there, and come back with the prints.',
        }),
        go,
      );
    }
    shut.addEventListener('click', () => end());
    empty.addEventListener('click', () => end(null));
    box.addEventListener('cancel', (e) => {
      e.preventDefault();
      end();
    });
    box.addEventListener('click', (e) => {
      if (e.target === box) end();
    });
    for (const type of ['keydown', 'keyup'] as const) box.addEventListener(type, (e) => e.stopPropagation());
    document.body.append(box);
    box.showModal();
  });
}
