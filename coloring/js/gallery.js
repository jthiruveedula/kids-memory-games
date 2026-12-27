// Pictures kept on this device only. Each child has their own shelf: every record carries a `who`.
const NAME = 'kids-coloring', VERSION = 1;
export const BUDGET = 50e6;

const wait = req => new Promise((yes, no) => { req.onsuccess = () => yes(req.result); req.onerror = () => no(req.error); });
const weigh = a => (a.png?.size ?? 0) + (a.thumb?.length ?? 0);

// Which saved pictures must go so the rest fit: oldest first, favourites never.
export function tooMany(list, budget = BUDGET) {
  let total = list.reduce((n, a) => n + weigh(a), 0);
  const out = [];
  for (const a of [...list].sort((x, y) => x.created - y.created)) {
    if (total <= budget) break;
    if (a.isFavorite) continue;
    out.push(a.id);
    total -= weigh(a);
  }
  return out;
}

export class Gallery {
  #db;
  constructor(factory = globalThis.indexedDB) {
    this.#db = new Promise((yes, no) => {
      const req = factory.open(NAME, VERSION);
      req.onupgradeneeded = () => {
        const art = req.result.createObjectStore('artworks', { keyPath: 'id' });
        art.createIndex('byCreated', 'created');
        art.createIndex('byPage', 'pageId');
        art.createIndex('byWho', 'who');
        const wip = req.result.createObjectStore('workInProgress', { keyPath: 'id' });
        wip.createIndex('byWho', 'who');
      };
      req.onsuccess = () => yes(req.result);
      req.onerror = () => no(req.error);
      req.onblocked = () => no(new Error('blocked'));
    });
    // Private windows may refuse storage. Painting still works; pictures just are not kept.
    this.#db.catch(() => {});
  }

  async #store(name, mode = 'readonly') { return (await this.#db).transaction(name, mode).objectStore(name); }
  async #mine(name, who) {
    try { return await wait((await this.#store(name)).index('byWho').getAll(who)); } catch { return []; }
  }

  async pictures(who) { return (await this.#mine('artworks', who)).sort((a, b) => b.created - a.created); }
  async frame({ who, pageId, title, png, thumb }) {
    const created = Date.now();
    const art = { id: `${who}:${pageId}:${created}`, who, pageId, title, png, thumb, created, isFavorite: false };
    await wait((await this.#store('artworks', 'readwrite')).add(art));
    const all = await wait((await this.#store('artworks')).getAll());
    const store = await this.#store('artworks', 'readwrite');
    for (const id of tooMany(all)) if (id !== art.id) store.delete(id);
    return art;
  }
  async like(id, yes) {
    const store = await this.#store('artworks', 'readwrite');
    const art = await wait(store.get(id));
    if (art) await wait(store.put({ ...art, isFavorite: yes }));
  }
  async remove(id) { await wait((await this.#store('artworks', 'readwrite')).delete(id)); }

  async unfinished(who) { return (await this.#mine('workInProgress', who)).sort((a, b) => b.touched - a.touched); }
  async started(who, pageId) {
    try { return await wait((await this.#store('workInProgress')).get(`${who}:${pageId}`)); } catch { return undefined; }
  }
  // work: { pageId, title, packVersion, fills, paint, thumb }
  async keep(who, work) {
    await wait((await this.#store('workInProgress', 'readwrite')).put({ ...work, id: `${who}:${work.pageId}`, who, touched: Date.now() }));
  }
  async forget(who, pageId) {
    try { await wait((await this.#store('workInProgress', 'readwrite')).delete(`${who}:${pageId}`)); } catch { /* nothing was kept */ }
  }
}
