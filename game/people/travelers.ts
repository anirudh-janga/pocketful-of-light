// The two you can be, and how your choice is kept. Nothing here needs a browser.

export interface Look {
  /** Names the drawings: ID.webp from above, ID-face.webp, ID-stand.webp and ID-wave.webp. */
  id: string;
  /** What this one is called until you give a name. */
  name: string;
  /** Read aloud in place of the picture. */
  alt: string;
}
export interface Choice { who: string; name: string }

export const LOOKS: readonly Look[] = [
  { id: 'traveler', name: 'Hana', alt: 'A girl in a yellow hat, a red scarf and a teal coat' },
  { id: 'wayfarer', name: 'Ren', alt: 'A boy with untidy dark hair, a teal scarf and a russet coat' },
];
export const LONGEST = 16;
/** Grows when what is kept changes. Every later version reads the earlier ones. */
const VERSION = 1;

export const lookOf = (who: string): Look => LOOKS.find((l) => l.id === who) ?? LOOKS[0];

/** A name as it is shown: no spaces at the ends or doubled, not too long, and never empty. */
export function tidy(name: string, who: string): string {
  const signs = [...name.replace(/[\p{Cc}\s]+/gu, ' ').trim()];
  return signs.slice(0, LONGEST).join('').trim() || lookOf(who).name;
}

export const write = ({ who, name }: Choice): string => JSON.stringify({ version: VERSION, who, name });

/** What was kept, or null if nobody has chosen yet or it cannot be read. */
export function read(kept: string | null): Choice | null {
  try {
    const c = JSON.parse(kept ?? 'null') as Partial<Choice> | null;
    if (!c || !LOOKS.some((l) => l.id === c.who)) return null;
    const who = c.who as string;
    return { who, name: tidy(String(c.name ?? ''), who) };
  } catch {
    return null;
  }
}
