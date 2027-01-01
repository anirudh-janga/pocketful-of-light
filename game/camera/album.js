// The album: every picture the player kept, in this browser. Any page of the site can read it, and it outlives the page.
// A picture is { id (when it was taken), w, h, print (the JPEG), negative (the same without its film, or null), title, place, hour, film, who, ... }.
const answer = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const SHELF = 'pictures';

const opening = (() => {
  const r = indexedDB.open('lantern-halt-album', 1);
  r.onupgradeneeded = () => r.result.createObjectStore(SHELF, { keyPath: 'id' });
  return answer(r);
})();
opening.catch(() => {}); // whoever asks is told; nobody has to
const shelf = async (mode) => (await opening).transaction(SHELF, mode).objectStore(SHELF);

/** All pictures, the newest first. Nothing at all where the browser keeps no album. */
export const allPictures = async () => { try { return (await answer((await shelf('readonly')).getAll())).reverse(); } catch { return []; } };
/** One picture, or undefined when it was thrown away. */
export const pictureWith = async (id) => { try { return await answer((await shelf('readonly')).get(id)); } catch { return undefined; } };
/** Keeps a picture. Fails where the browser does not allow it. */
export const keepPicture = async (p) => answer((await shelf('readwrite')).put(p));
export const dropPicture = async (id) => answer((await shelf('readwrite')).delete(id));

const urls = new Map();
/** An address for an img. Give it back with forget when the picture is thrown away. */
export function urlOf(p) {
  if (!urls.has(p.id)) urls.set(p.id, URL.createObjectURL(new Blob([p.print], { type: 'image/jpeg' })));
  return urls.get(p.id);
}
export function forget(id) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); }
