// The photographs themselves, kept on this device in IndexedDB. If the
// browser won't allow that (private windows), they last until the page closes.
let db = null, memory = null;

function open() {
  if (memory) return Promise.resolve(null);
  if (db) return Promise.resolve(db);
  return new Promise((done) => {
    const fail = () => { memory = new Map(); done(null); };
    try {
      const r = indexedDB.open('inkwell-album', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' });
      r.onsuccess = () => { db = r.result; done(db); };
      r.onerror = fail;
    } catch { fail(); }
  });
}

const run = async (mode, fn) => {
  const d = await open();
  return new Promise((done, fail) => {
    const tx = d.transaction('photos', mode), r = fn(tx.objectStore('photos'));
    tx.oncomplete = () => done(r.result);
    tx.onerror = tx.onabort = () => fail(tx.error);
  });
};

export const store = {
  // True if photographs will still be here next time.
  lasting: async () => !!(await open()),
  all: async () => { const list = (await open()) ? await run('readonly', (s) => s.getAll()) : [...memory.values()]; return list.sort((a, b) => b.id - a.id); },
  put: async (p) => { if (await open()) await run('readwrite', (s) => s.put(p)); else memory.set(p.id, p); },
  drop: async (id) => { if (await open()) await run('readwrite', (s) => s.delete(id)); else memory.delete(id); },
};
