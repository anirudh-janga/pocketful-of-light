// The album lives on this device. If the browser will not let us keep anything, pictures
// stay until the page is closed, and we say so. Pictures from the first game are in it too.
export interface Picture { id: number; blob: Blob; thumb: Blob; title: string; light: string; with?: string[] }

const NAME = 'valley-album';
const STORE = 'photos';
const opened = (): Promise<IDBDatabase> => new Promise((ok, no) => {
  const r = indexedDB.open(NAME, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});

export class Album {
  /** false when the browser would not keep a picture */
  safe = true;
  private db: IDBDatabase | null = null;
  private held: Picture[] = [];

  async open(): Promise<void> {
    try {
      this.db = await opened();
    } catch {
      this.safe = false;
    }
  }
  private act<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    return new Promise((ok, no) => {
      const t = this.db!.transaction(STORE, mode);
      const r = f(t.objectStore(STORE));
      t.oncomplete = () => ok(r.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  }
  async all(): Promise<Picture[]> {
    const kept = this.db ? await this.act<Picture[]>('readonly', (s) => s.getAll()) : [];
    return [...kept, ...this.held].sort((a, b) => b.id - a.id);
  }
  async add(p: Picture): Promise<void> {
    try {
      if (!this.db) throw new Error('no album');
      await this.act('readwrite', (s) => s.put(p));
      navigator.storage?.persist?.().catch(() => {});
    } catch {
      this.safe = false;
      this.held.push(p);
    }
  }
  async drop(id: number): Promise<void> {
    this.held = this.held.filter((p) => p.id !== id);
    if (this.db) await this.act('readwrite', (s) => s.delete(id) as IDBRequest<unknown>);
  }
}
