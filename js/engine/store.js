// Storage. Lives entirely in this browser: there is no server and nothing is sent anywhere.
import { apply, bandOf, blank, compact, DAY, fold, START, TOP_LEVEL } from './keeper.js';
import { cleanRide } from '../vehicle.js';
import { cleanCreature, creatureKey } from '../creature.js';

const ROOT = 'oona:v1';
const AVATARS = ['cat', 'frog', 'duck', 'snail', 'crab', 'fish', 'moth', 'puffin'];
export { AVATARS };
const NEST = 8; // creatures one child can keep

const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const MOST = 2000; // entries kept per list, far more than the games can create
const SAFE = /^[\w:+]{1,40}$/;
const entries = v => (isObj(v) ? Object.entries(v).filter(([k]) => SAFE.test(k) && k !== '__proto__').slice(-MOST) : []);

// What each setting may hold; anything else is ignored.
const SETTINGS = {
  sound: v => typeof v === 'boolean', soundSet: v => typeof v === 'boolean', voice: v => typeof v === 'boolean', quiet: v => typeof v === 'boolean',
  lockSound: v => typeof v === 'boolean', calm: v => v === null || typeof v === 'boolean',
  haptics: v => v === null || typeof v === 'boolean', // null follows the sound
  perSitting: v => v === null || (Number.isInteger(v) && v >= 0 && v <= 50),
};
const unplayed = r => r.name === 'Explorer' && !r.journal.length && !Object.keys(r.snap.games).length && !Object.keys(r.snap.days).length;

// Backup codes come from outside, so every field is rebuilt rather than trusted.
const cleanNest = raw => (Array.isArray(raw) ? raw.filter(isObj).slice(0, NEST).map(cleanCreature) : []);
export function cleanRecord(raw) {
  if (!isObj(raw) || !isObj(raw.snap) || !Array.isArray(raw.journal)) return null;
  const now = Date.now(); // nothing can have happened later than this
  const size = Object.hasOwn(START, raw.snap.size) ? raw.snap.size : 'little';
  const snap = blank(size);
  let earned = 0;
  for (const [id, g] of entries(raw.snap.games)) {
    snap.games[id] = { rounds: num(g?.rounds, 0, 1e7, 0), trips: num(g?.trips, 0, 1e6, 0), last: num(g?.last, 0, now, 0),
      ...(g?.at ? { at: Math.round(num(g.at, 0, TOP_LEVEL, 0)) } : {}) };
    earned += Math.max(num(g?.clean, 0, 1e7, 0), snap.games[id].trips * 3);
  }
  // Saves from before shells were counted start with what their finished rounds were worth.
  snap.stars = Math.round(num(raw.snap.stars, 0, 1e9, earned));
  for (const [id, it] of entries(raw.snap.items)) snap.items[id] = { box: Math.round(num(it?.box, 0, 4, 0)), due: num(it?.due, 0, now + 16 * DAY, 0) };
  for (const [d, n] of entries(raw.snap.days)) if (/^\d+$/.test(d)) snap.days[d] = num(n, 0, 1e5, 0);
  const journal = raw.journal.slice(-1000).filter(e =>
    isObj(e) && Number.isFinite(e.t) && (
      (e.k === 'round' && SAFE.test(e.g)) ||
      (e.k === 'trip' && SAFE.test(e.g)) ||
      (e.k === 'step' && SAFE.test(e.g)) ||
      (e.k === 'item' && SAFE.test(e.i)))
  ).map(e => (e.k === 'item' ? { k: 'item', t: num(e.t, 0, now, 0), i: e.i, ok: !!e.ok, ...(e.aided ? { aided: 1 } : {}) } : e.k === 'step' ? { k: 'step', t: num(e.t, 0, now, 0), g: e.g, v: Math.round(num(e.v, 0, TOP_LEVEL, 0)) } : e.k === 'trip' ? { k: 'trip', t: num(e.t, 0, now, 0), g: e.g } : { k: 'round', t: num(e.t, 0, now, 0), g: e.g, ...(e.q ? { q: 1 } : {}) }));
  const nest = cleanNest(raw.nest);
  return {
    name: String(raw.name ?? '').trim().slice(0, 16) || 'Explorer',
    avatar: AVATARS.includes(raw.avatar) ? raw.avatar : 'cat',
    // The age group follows the birthdate, unless a grown-up has fixed it.
    ...(bandOf(raw.born) ? { born: raw.born } : {}), ...(raw.fixed === true ? { fixed: true } : {}),
    // Only a child who has been to the garage has a ride of their own.
    ...(isObj(raw.ride) ? { ride: cleanRide(raw.ride) } : {}),
    // Likewise for creatures: none until the first egg hatches. The first is the one shown at home.
    ...(nest.length ? { nest } : {}),
    snap, journal,
  };
}

// The disk is shared with other tabs, so it is read again before every write:
// #saved   ids known to be in the index; one that vanishes from it was deleted in another tab
// #unsaved ids whose last write failed; for these the copy in RAM is the truth
// #lost    ids in the index whose record cannot be read: kept there, never dropped
// #gone    the current child, deleted in another tab: playable until refresh(), never written
export class Store {
  #disk; #records = new Map(); #states = new Map(); #raw = new Map();
  #saved = new Set(); #unsaved = new Set(); #lost = new Set(); #gone = null;
  volatile = false;
  settings = { sound: false, soundSet: false, voice: true, quiet: false, lockSound: false, calm: null, haptics: null, perSitting: null };
  current = null;
  constructor(disk) {
    this.#disk = disk;
    this.#write('oona:probe', 1);
    try { disk.removeItem('oona:probe'); } catch { /* blocked storage */ }
    this.#sync();
    const last = this.#read(ROOT)?.current;
    this.current = this.#records.has(last) ? last : this.#first();
    this.#grow();
  }
  // Birthdays pass by themselves. Moving up a group changes which rounds come and takes nothing away.
  #grow() {
    const id = this.current, rec = this.#records.get(id);
    const size = rec?.born && !rec.fixed ? bandOf(rec.born) : null;
    const order = Object.keys(START);
    if (!size || order.indexOf(size) <= order.indexOf(this.state.size)) return;
    const snap = { ...structuredClone(this.state), size };
    this.#records.set(id, { ...rec, snap, journal: [] });
    this.#states.delete(id);
    this.#saveRecord(id);
  }
  #first() { return this.#records.keys().next().value ?? null; }
  #read(key) { try { return JSON.parse(this.#disk.getItem(key)); } catch { return null; } }
  // Private windows and full disks must not stop play; the session continues in RAM.
  #write(key, v) {
    try { this.#disk.setItem(key, JSON.stringify(v)); return true; } catch { this.volatile = true; return false; }
  }
  #forget(id) { for (const held of [this.#records, this.#states, this.#raw, this.#saved, this.#unsaved]) held.delete(id); }
  #sync() {
    let idx;
    try { idx = JSON.parse(this.#disk.getItem(ROOT)) ?? {}; } catch { return; }
    for (const [k, ok] of Object.entries(SETTINGS)) if (ok(idx.settings?.[k])) this.settings[k] = idx.settings[k];
    // Sound starts off. Older saves hold the old default of on, so only a sound somebody switched on stays on.
    if (!this.settings.soundSet) this.settings.sound = false;
    const ids = Array.isArray(idx.ids) ? idx.ids.filter(id => typeof id === 'string') : [];
    this.#lost.clear();
    for (const id of ids) {
      this.#saved.add(id);
      if (this.#unsaved.has(id)) continue;
      let raw = null;
      try { raw = this.#disk.getItem(`${ROOT}:${id}`); } catch { /* keep what we have */ }
      if (raw === null || raw === this.#raw.get(id)) continue;
      let rec = null;
      try { rec = cleanRecord(this.#read(`${ROOT}:${id}`)); } catch { /* a damaged save must not stop the game */ }
      if (rec) { this.#records.set(id, rec); this.#raw.set(id, raw); this.#states.delete(id); }
      else if (!this.#records.has(id)) this.#lost.add(id);
    }
    for (const id of [...this.#records.keys()]) {
      if (!this.#saved.has(id) || ids.includes(id)) continue;
      if (id === this.current) this.#gone = id; else this.#forget(id);
    }
  }
  #saveRecord(id) {
    const rec = this.#records.get(id);
    if (this.#write(`${ROOT}:${id}`, rec)) { this.#unsaved.delete(id); this.#raw.set(id, JSON.stringify(rec)); } else this.#unsaved.add(id);
  }
  #saveIndex() {
    const ids = [...this.#records.keys(), ...this.#lost].filter(id => id !== this.#gone);
    if (this.#write(ROOT, { ids, current: this.current, settings: this.settings })) this.#saved = new Set(ids);
  }
  // Take in what other tabs did. True when the child who was playing here is gone.
  refresh() {
    this.#sync();
    if (this.#gone === null) { this.#grow(); return false; }
    this.#forget(this.#gone);
    this.#gone = null;
    this.current = this.#first();
    this.#grow();
    return true;
  }
  set(key, value) {
    if (!Object.hasOwn(SETTINGS, key) || !SETTINGS[key](value)) return;
    this.#sync();
    this.settings[key] = value;
    if (key === 'sound') this.settings.soundSet = true;
    this.#saveIndex();
  }

  get profiles() { return [...this.#records].filter(([id]) => id !== this.#gone).map(([id, r]) => ({ id, name: r.name, avatar: r.avatar, born: r.born, fixed: r.fixed, ride: cleanRide(r.ride), chosen: Boolean(r.ride) })); }
  get profile() { const r = this.#records.get(this.current); return r && { id: this.current, name: r.name, avatar: r.avatar, born: r.born, fixed: r.fixed, ride: cleanRide(r.ride), chosen: Boolean(r.ride), nest: cleanNest(r.nest) }; }
  get state() {
    const id = this.current;
    if (!this.#states.has(id)) { const r = this.#records.get(id); this.#states.set(id, fold(r.snap, r.journal)); }
    return this.#states.get(id);
  }
  #put(rec) {
    this.refresh();
    const taken = new Set(this.profiles.map(p => p.name));
    let name = rec.name;
    for (let n = 2; taken.has(name); n++) name = `${rec.name.slice(0, 12)} ${n}`;
    const id = Math.random().toString(36).slice(2, 10);
    this.#records.set(id, { ...rec, name });
    this.#saveRecord(id);
    this.current = id;
    this.#saveIndex();
    return id;
  }
  create({ name, avatar, size, born, fixed }) {
    const rec = cleanRecord({ name, avatar, born, fixed, snap: blank((!fixed && bandOf(born)) || size), journal: [] });
    this.refresh();
    // The stand-in made so play could start at once is taken over by the first child a grown-up adds.
    const [only, ...others] = this.profiles;
    if (!only || others.length || rec.name === 'Explorer' || !unplayed(this.#records.get(only.id))) return this.#put(rec);
    const { ride, nest } = this.#records.get(only.id);
    this.#records.set(only.id, { ...rec, ...(ride ? { ride } : {}), ...(nest ? { nest } : {}) });
    this.#states.delete(only.id);
    this.current = only.id;
    this.#saveRecord(only.id);
    this.#saveIndex();
    return only.id;
  }
  // Keeps the ride this child built in the garage.
  setRide(ride) {
    this.refresh();
    const rec = this.#records.get(this.current);
    if (!rec) return;
    this.#records.set(this.current, { ...rec, ride: cleanRide(ride) });
    this.#saveRecord(this.current);
  }
  // Keeps this child's creatures, the current one first.
  setNest(list) {
    this.refresh();
    const rec = this.#records.get(this.current);
    const nest = cleanNest(list);
    if (!rec || !nest.length) return;
    this.#records.set(this.current, { ...rec, nest });
    this.#saveRecord(this.current);
  }
  // The looks already taken by any child here, so that two never hatch the same friend.
  nestKeys() {
    this.refresh();
    return new Set([...this.#records].filter(([id]) => id !== this.#gone).flatMap(([, r]) => cleanNest(r.nest).map(creatureKey)));
  }
  // Changes the current child's name, picture or age. The age decides which rounds come next;
  // pictures found, days played and what is remembered all stay.
  edit({ name, avatar, size, born, fixed }) {
    this.refresh();
    const rec = this.#records.get(this.current);
    if (!rec) return;
    const snap = structuredClone(this.state);
    born ??= rec.born;
    fixed ??= rec.fixed ?? false;
    if (!fixed) size = bandOf(born) ?? size;
    if (size) snap.size = size;
    const next = cleanRecord({ name: name ?? rec.name, avatar: avatar ?? rec.avatar, born, fixed, ride: rec.ride, nest: rec.nest, snap, journal: [] });
    if (!next) return;
    this.#records.set(this.current, next);
    this.#states.delete(this.current);
    this.#saveRecord(this.current);
    this.#saveIndex();
  }
  select(id) { this.refresh(); if (this.#records.has(id)) { this.current = id; this.#grow(); this.#saveIndex(); } }
  remove(id) {
    this.refresh();
    this.#forget(id);
    try { this.#disk.removeItem(`${ROOT}:${id}`); } catch { /* nothing stored */ }
    if (this.current === id) this.current = this.#first();
    this.#saveIndex();
  }
  log(ev) {
    this.#sync();
    const id = this.current;
    const next = apply(this.state, ev);
    const rec = this.#records.get(id);
    this.#records.set(id, compact({ ...rec, journal: [...rec.journal, ev] }));
    this.#states.set(id, next);
    if (id !== this.#gone) this.#saveRecord(id);
  }
  exportCode() {
    const bytes = new TextEncoder().encode(JSON.stringify(this.#records.get(this.current)));
    return 'OONA1.' + btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
  }
  importCode(code) {
    try {
      const text = code.trim();
      if (!text.startsWith('OONA1.')) return false;
      const bytes = Uint8Array.from(atob(text.slice(6)), c => c.charCodeAt(0));
      const rec = cleanRecord(JSON.parse(new TextDecoder().decode(bytes)));
      if (!rec) return false;
      this.#put(rec);
      return true;
    } catch { return false; }
  }
}
