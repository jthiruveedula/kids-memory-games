// Pictures kept on this device only. Every record carries a `profileId`, so each child has their own
// shelf, their own unfinished pages, their own mixed colours and their own recent colours.
// Whoever plays without a profile is the guest, who has a record like anyone else.
const NAME = 'kids-coloring', VERSION = 3, PATIENCE = 4000;
export const GUEST = 'me';
export const BUDGET = 50e6;   // past this, grown-ups are asked to make room. Saving never stops.

const wait = req => new Promise((yes, no) => { req.onsuccess = () => yes(req.result); req.onerror = () => no(req.error); });
export const weigh = a => (a.png?.size ?? 0) + (a.thumb?.length ?? 0);

// The pictures a grown-up is offered to copy and clear: oldest first, favourites never.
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

/** A version 1 picture or unfinished page, in today's shape. */
export function modern({ who, ...old }) {
  return { slotMap: {}, variantSeed: null, lowRes: false, ...old, profileId: old.profileId ?? who ?? GUEST };
}
function unfinishedShape(old) {
  const { id, ...rest } = modern(old);
  return rest;
}

// Runs inside the browser's own upgrade transaction: either all of it happens or none of it does.
function upgrade(db, tx, from) {
  const wip = () => db.createObjectStore('workInProgress', { keyPath: ['profileId', 'pageId'] }).createIndex('byProfile', 'profileId');
  if (from < 1) {
    const art = db.createObjectStore('artworks', { keyPath: 'id' });
    art.createIndex('byCreated', 'created');
    art.createIndex('byPage', 'pageId');
    art.createIndex('byProfile', 'profileId');
    wip();
  } else if (from < 2) {
    const art = tx.objectStore('artworks');
    art.createIndex('byProfile', 'profileId');
    art.deleteIndex('byWho');
    art.openCursor().onsuccess = e => {
      const at = e.target.result;
      if (at) { at.update(modern(at.value)); at.continue(); }
    };
    tx.objectStore('workInProgress').getAll().onsuccess = e => {
      db.deleteObjectStore('workInProgress');
      wip();
      const store = tx.objectStore('workInProgress');
      for (const old of e.target.result) store.put(unfinishedShape(old));
    };
  }
  if (from < 2) {
    db.createObjectStore('profiles', { keyPath: 'id' });
    db.createObjectStore('mixes', { keyPath: ['profileId', 'hex'] }).createIndex('byProfile', 'profileId');
    db.createObjectStore('settings', { keyPath: 'profileId' });
  }
  if (from < 3) db.createObjectStore('photoPages', { keyPath: ['profileId', 'id'] }).createIndex('byProfile', 'profileId');
}

export class Gallery {
  #db;
  constructor(factory = globalThis.indexedDB) {
    this.#db = new Promise((yes, no) => {
      const req = factory.open(NAME, VERSION);
      req.onupgradeneeded = e => upgrade(req.result, req.transaction, e.oldVersion);
      req.onsuccess = () => {
        // A newer version of the site in another tab may need the room.
        req.result.onversionchange = () => req.result.close();
        yes(req.result);
      };
      req.onerror = () => no(req.error);
      // An older tab may hold the pictures for a while. The upgrade goes ahead when it closes.
    });
    // Private windows may refuse storage. Painting still works; pictures just are not kept.
    this.#db.catch(() => {});
  }

  async #open() {
    let timer;
    const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error('storage is busy')), PATIENCE); });
    try { return await Promise.race([this.#db, late]); } finally { clearTimeout(timer); }
  }
  async #store(name, mode = 'readonly') { return (await this.#open()).transaction(name, mode).objectStore(name); }
  async #mine(name, who) {
    try { return await wait((await this.#store(name)).index('byProfile').getAll(who)); } catch { return []; }
  }
  async #get(name, key) {
    try { return await wait((await this.#store(name)).get(key)); } catch { return undefined; }
  }

  async pictures(who) { return (await this.#mine('artworks', who)).sort((a, b) => b.created - a.created); }
  async frame({ who, pageId, title, png, thumb, lowRes = false, slotMap = {}, variantSeed = null }) {
    const created = Date.now();
    const art = { id: `${who}:${pageId}:${created}`, profileId: who, pageId, title, png, thumb, created, isFavorite: false, lowRes, slotMap, variantSeed };
    await wait((await this.#store('artworks', 'readwrite')).add(art));
    return art;
  }
  /** Whether a picture really is on the shelf, picture and all. */
  async has(id) { return Boolean((await this.#get('artworks', id))?.png?.size); }
  async like(id, yes) {
    const store = await this.#store('artworks', 'readwrite');
    const art = await wait(store.get(id));
    if (art) await wait(store.put({ ...art, isFavorite: yes }));
  }
  async remove(id) { await wait((await this.#store('artworks', 'readwrite')).delete(id)); }
  /** For grown-ups: the room taken on this device, and which of this painter's pictures could go.
      `others` says some of the oldest belong to another painter; those are never offered here. */
  async room(who, budget = BUDGET) {
    try {
      const all = await wait((await this.#store('artworks')).getAll());
      const out = new Set(tooMany(all, budget));
      const extra = all.filter(a => out.has(a.id) && a.profileId === who);
      return { bytes: all.reduce((n, a) => n + weigh(a), 0), extra, others: out.size > extra.length };
    } catch { return { bytes: 0, extra: [], others: false }; }
  }
  /** Hands everything on one shelf to another, for work painted before anyone was chosen. */
  async adopt(from, to) {
    for (const a of await this.pictures(from)) await wait((await this.#store('artworks', 'readwrite')).put({ ...a, profileId: to }));
    for (const w of await this.unfinished(from)) {
      await wait((await this.#store('workInProgress', 'readwrite')).put({ ...w, profileId: to }));
      await this.forget(from, w.pageId);
    }
    for (const p of await this.photos(from)) {
      await this.keepPhoto(to, p);
      await wait((await this.#store('photoPages', 'readwrite')).delete([from, p.id]));
    }
  }

  // Pages made from photos. They hold a likeness of the photo, so they never leave this device.
  async photos(who) { return (await this.#mine('photoPages', who)).sort((a, b) => b.created - a.created); }
  photo(who, id) { return this.#get('photoPages', [who, id]); }
  async keepPhoto(who, page) { await wait((await this.#store('photoPages', 'readwrite')).put({ ...page, profileId: who })); }
  async dropPhoto(who, id) {
    await wait((await this.#store('photoPages', 'readwrite')).delete([who, id]));
    await this.forget(who, id);
  }
  /** Takes away EVERYTHING of players who have been removed: pictures, unfinished pages,
      mixed colours, settings and photo pages. The grown-ups page promises a removal deletes
      the child's shelf; this is what keeps that promise. Returns the players swept. */
  async sweepPlayer(gone) {
    const whos = new Set();
    for (const name of ['artworks', 'workInProgress', 'photoPages', 'mixes']) {
      try { for (const r of await wait((await this.#store(name)).getAll())) if (gone(r.profileId)) whos.add(r.profileId); } catch { /* a shelf this device cannot read holds nothing to sweep */ }
    }
    for (const who of whos) {
      for (const a of await this.pictures(who)) { try { await this.remove(a.id); } catch { /* already gone */ } }
      for (const w of await this.unfinished(who)) await this.forget(who, w.pageId);
      for (const p of await this.photos(who)) { try { await this.dropPhoto(who, p.id); } catch { /* already gone */ } }
      for (const m of await this.mixes(who)) { try { await this.dropMix(who, m.hex); } catch { /* already gone */ } }
      for (const name of ['settings', 'profiles']) { try { await wait((await this.#store(name, 'readwrite')).delete(who)); } catch { /* nothing kept */ } }
    }
    return [...whos];
  }

  /** Takes away the photo pages, and their paint, of players who have been removed. */
  async sweepPhotos(gone) {
    try {
      const all = await wait((await this.#store('photoPages')).getAll());
      for (const p of all) if (gone(p.profileId)) await this.dropPhoto(p.profileId, p.id);
    } catch { /* no storage, nothing kept */ }
  }

  async unfinished(who) { return (await this.#mine('workInProgress', who)).sort((a, b) => b.touched - a.touched); }
  started(who, pageId) { return this.#get('workInProgress', [who, pageId]); }
  // work: { pageId, title, packVersion, regions, paint, decor, lowRes, thumb }
  async keep(who, work) {
    await wait((await this.#store('workInProgress', 'readwrite')).put({ slotMap: {}, variantSeed: null, ...work, profileId: who, touched: Date.now() }));
  }
  async forget(who, pageId) {
    try { await wait((await this.#store('workInProgress', 'readwrite')).delete([who, pageId])); } catch { /* nothing was kept */ }
  }

  async mixes(who) { return (await this.#mine('mixes', who)).sort((a, b) => a.at - b.at); }
  async keepMix(who, { name, hex, mixed, at = Date.now() }) {
    await wait((await this.#store('mixes', 'readwrite')).put({ profileId: who, hex, name, mixed, at }));
  }
  async dropMix(who, hex) { await wait((await this.#store('mixes', 'readwrite')).delete([who, hex])); }

  settings(who) { return this.#get('settings', who); }
  async set(who, values) { await wait((await this.#store('settings', 'readwrite')).put({ ...values, profileId: who })); }

  /** Writes down who is painting. What is already known about them stays unless it is given again. */
  async meet(profile) {
    const store = await this.#store('profiles', 'readwrite');
    const known = await wait(store.get(profile.id));
    const blank = { name: '', birthdate: null, avatarId: null, bandOverride: null };
    await wait(store.put({ ...blank, ...known, ...profile }));
  }
}

/** Asks the browser not to tidy the pictures away. It may say no. */
export async function settle(storage = globalThis.navigator?.storage) {
  try { return await storage?.persisted?.() || await storage?.persist?.() || false; } catch { return false; }
}
