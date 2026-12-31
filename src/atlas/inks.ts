// The few colours of the map. The picture holds only the number of an ink, so the year can turn
// by changing the inks, and not one dot of the picture.
const NAMES = [
  'deep', 'water', 'sand', 'grass', 'grassDark', 'wood', 'woodDark', 'rock', 'rockDark', 'snow', 'snowDark', 'glacier', 'glacierDark',
  'lane', 'line', 'rail', 'spruce', 'spruceDark', 'leaf', 'leafDark', 'trunk', 'roof', 'roofDark', 'wall', 'gold', 'red', 'white', 'cow',
  'duck', 'coach',
] as const;
type Name = (typeof NAMES)[number];
export type Ink = number;
export const INK = Object.fromEntries(NAMES.map((name, k) => [name, k])) as Record<Name, Ink>;

const SUMMER: Record<Name, string> = {
  deep: '#2b6f9b', water: '#4aa3c7', sand: '#ecd9a0', grass: '#93c457', grassDark: '#6fa844', wood: '#5d9448', woodDark: '#467a41',
  rock: '#b3a69a', rockDark: '#857b80', snow: '#fffdf4', snowDark: '#c3d0e6', glacier: '#d8f1f6', glacierDark: '#9fd0e2',
  lane: '#f0dfad', line: '#33292b', rail: '#f7efdc', spruce: '#2f6a45', spruceDark: '#1f4a38', leaf: '#7fb23f', leafDark: '#4f8233',
  trunk: '#6b4630', roof: '#c4573f', roofDark: '#8c3a33', wall: '#f8ecd0', gold: '#f3c846', red: '#d63b35', white: '#ffffff', cow: '#b56a36',
  duck: '#ffd84f', coach: '#2f7a5a',
};
const TURNED: readonly Partial<Record<Name, string>>[] = [
  { grass: '#a5d468', grassDark: '#7dba50', leaf: '#f3b3c3', leafDark: '#d98aa3' },
  {},
  { grass: '#c8bd5e', grassDark: '#a59a48', wood: '#8d8a45', woodDark: '#66733f', leaf: '#ea8f35', leafDark: '#c05c2b' },
  {
    grass: '#f4f6fa', grassDark: '#d5dfee', wood: '#dfe7f1', woodDark: '#b5c4da', sand: '#e4e9f1', lane: '#b9a78f', leaf: '#a28d80',
    leafDark: '#76645c', spruce: '#4f8070', spruceDark: '#2b5148', roof: '#f1f3f8', roofDark: '#a94f42',
  },
];
const FROZEN: Partial<Record<Name, string>> = { deep: '#a3cfe6', water: '#bfe1ef' };

/** The inks of a season, in their order. */
export function inksOf(season: number, frozen: boolean): string[] {
  const all = { ...SUMMER, ...TURNED[season], ...(frozen ? FROZEN : {}) };
  return NAMES.map((name) => all[name]);
}
