// The player's album of pictures, as the camera keeps it in this browser. Here it is only read.
export interface Shot {
  /** When it was taken: also what it is known by. */
  id: number;
  w: number;
  h: number;
  /** The picture itself, as a JPEG. */
  print: ArrayBuffer;
  title?: string;
  place?: string;
}
const SHELF = 'pictures';

const answer = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((ok, no) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
let opening: Promise<IDBDatabase> | null = null;
const shelf = async (): Promise<IDBObjectStore> => {
  if (!opening) {
    const r = indexedDB.open('lantern-halt-album', 1);
    r.onupgradeneeded = () => r.result.createObjectStore(SHELF, { keyPath: 'id' });
    opening = answer(r);
  }
  return (await opening).transaction(SHELF, 'readonly').objectStore(SHELF);
};

/** All pictures, the newest first. None where the browser keeps no album. */
export async function allShots(): Promise<Shot[]> {
  try {
    return ((await answer((await shelf()).getAll())) as Shot[]).reverse();
  } catch {
    return [];
  }
}
/** One picture, or nothing when it was thrown away. */
export async function shotWith(id: number): Promise<Shot | undefined> {
  try {
    return (await answer((await shelf()).get(id))) as Shot | undefined;
  } catch {
    return undefined;
  }
}
export const fileOf = (s: Shot): Blob => new Blob([s.print], { type: 'image/jpeg' });
