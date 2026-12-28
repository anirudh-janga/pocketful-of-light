import type { Album, Picture } from '../player/album.ts';
import type { World } from '../world/world.ts';
// The two pages you can open over the world: your album, and what is let in to the world.
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', more: Partial<HTMLElementTagNameMap[K]> = {}): HTMLElementTagNameMap[K] =>
  Object.assign(document.createElement(tag), text ? { textContent: text } : {}, more);

export function openSheet(name: string, fill: (page: HTMLElement) => void): void {
  const sheet = document.querySelector<HTMLDialogElement>('#sheet')!;
  const page = sheet.querySelector<HTMLElement>('#sheetPage')!;
  sheet.querySelector('#sheetName')!.textContent = name;
  page.replaceChildren();
  fill(page);
  if (!sheet.open) sheet.showModal();
}

export async function showAlbum(album: Album): Promise<void> {
  const pictures = await album.all();
  const urls: string[] = [];
  const url = (b: Blob): string => {
    const u = URL.createObjectURL(b);
    urls.push(u);
    return u;
  };
  openSheet('Album', (page) => {
    if (!album.safe) page.append(make('p', 'This browser will not keep pictures after you close the page. Save the ones you like.'));
    if (!pictures.length) page.append(make('p', 'No pictures yet. Press the red button, or the space bar, to take one.'));
    const grid = make('div', '', { className: 'prints' });
    grid.append(...pictures.map((p) => print(p, url, album)));
    page.append(grid);
  });
  document.querySelector('#sheet')!.addEventListener('close', () => urls.forEach((u) => URL.revokeObjectURL(u)), { once: true });
}

function print(p: Picture, url: (b: Blob) => string, album: Album): HTMLElement {
  const card = make('div', '', { className: 'print' });
  const row = make('div');
  const bin = make('button', 'Throw away');
  bin.onclick = async () => {
    if (bin.textContent === 'Throw away') {
      bin.textContent = 'Really?';
      return;
    }
    await album.drop(p.id);
    card.remove();
  };
  const name = `${p.title}, ${p.light}`;
  row.append(make('a', 'Save', { href: url(p.blob), download: `${name}.jpg` }), bin);
  card.append(make('img', '', { src: url(p.thumb), alt: name }), make('p', name), row);
  return card;
}

/** The gate, as a list of boxes to tick. */
export function showGate(world: World): void {
  openSheet('What is in the world', (page) => {
    page.append(make('p', 'Everything is drawn and tried in the catalogue first. Tick a thing to let it in here, or untick it to take it out.'));
    const groups = new Map<string, HTMLElement>();
    for (const t of world.registry.all()) {
      if (!t.joins) continue;
      let list = groups.get(t.group);
      if (!list) {
        groups.set(t.group, (list = make('div', '', { className: 'things' })));
        page.append(make('h2', t.group), list);
      }
      const box = make('input', '', { type: 'checkbox', checked: world.gate.admits(t.id) });
      box.onchange = () => (box.checked ? world.admit(t.id) : world.remove(t.id));
      const label = make('label');
      label.append(box, t.name);
      list.append(label);
    }
  });
}
