import type { World } from '../world/world.ts';
// The page that opens over the world: what is let in to it.
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', more: Partial<HTMLElementTagNameMap[K]> = {}): HTMLElementTagNameMap[K] =>
  Object.assign(document.createElement(tag), text ? { textContent: text } : {}, more);

function openSheet(name: string, fill: (page: HTMLElement) => void): void {
  const sheet = document.querySelector<HTMLDialogElement>('#sheet')!;
  const page = sheet.querySelector<HTMLElement>('#sheetPage')!;
  sheet.querySelector('#sheetName')!.textContent = name;
  page.replaceChildren();
  fill(page);
  if (!sheet.open) sheet.showModal();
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
