// The order things are listed in: what it is first, and then where it belongs.
export const GROUP_ORDER = [
  'Trains', 'Inside the trains', 'Railway', 'Landmarks', 'Homes and buildings', 'Round the houses', 'Boats', 'By the water',
  'Animals', 'Butterflies, bees and fireflies', 'Trees and bushes', 'Flowers', 'Grass', 'Land', 'Lights', 'Smoke, steam and weather',
] as const;
export const EVERYWHERE = 'All over the island';
/** Shelves within a group. Any that is not named here comes after, in the order it is met. */
const SHELVES = [
  'Whole trains', 'Firnmere railway', 'Lakeside Express', 'Meadow Local', 'Mountain Goods', 'Tea Garden Railcar', 'Moonlight Sleeper',
  EVERYWHERE, 'Firnmere', 'Edelbrook', 'Port Marigold', 'Windmere', 'Coppermill', 'Snowbell', 'Saltwhistle', 'Lavender End',
];
interface Listed { group: string; shelf?: string }
const place = (list: readonly string[], name: string): number => (list.includes(name) ? list.indexOf(name) : list.length);

/** Puts everything on its shelf. Where some of a group have a shelf, the rest belong everywhere. */
export function shelved<T extends Listed>(entries: readonly T[]): T[] {
  const split = new Set(entries.filter((e) => e.shelf).map((e) => e.group));
  return entries
    .map((e) => (split.has(e.group) && (!e.shelf || e.shelf === 'Everywhere') ? { ...e, shelf: EVERYWHERE } : e))
    .sort((a, b) => place(GROUP_ORDER, a.group) - place(GROUP_ORDER, b.group) || place(SHELVES, a.shelf ?? '') - place(SHELVES, b.shelf ?? ''));
}
