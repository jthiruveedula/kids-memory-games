// Sittings and rest, per child and per day. Kept in this browser only; storage and time are passed in.
// There is no timed lock: a grown-up can call wake() from the goodnight screen whenever they like.
import { dayOf } from './today.js';

export const GAP = 25 * 60000; // after this long away, a new sitting starts
const spare = new Map(); // blocked storage: remember for this visit only
const memory = { getItem: k => spare.get(k) ?? null, setItem: (k, v) => spare.set(k, v) };
const disk = () => { try { return globalThis.localStorage ?? memory; } catch { return memory; } };
const keyOf = (player, day) => `whale:rest:${player}:${day}`;
const today = now => dayOf(new Date(now));

function read(player, day, storage) {
  let r = null;
  try { r = JSON.parse(storage.getItem(keyOf(player, day))); } catch { /* unreadable: start again */ }
  return {
    n: Number.isInteger(r?.n) && r.n > 0 ? r.n : 0,
    t: Number.isFinite(r?.t) ? r.t : 0,
    rest: r?.rest === true,
    ids: Array.isArray(r?.ids) ? r.ids.filter(id => typeof id === 'string').slice(-40) : [],
  };
}
function write(player, now, storage, rec) {
  try { storage.setItem(keyOf(player, today(now)), JSON.stringify(rec)); } catch { /* full or blocked */ }
}
// The record as it counts now: a long gap forgets the count and the rest, not who was visited.
function current(player, now, storage) {
  const r = read(player, today(now), storage);
  return now - r.t > GAP ? { ...r, n: 0, rest: false } : r;
}

// Every sitting has an end: a handful of games, then goodnight. Only a grown-up can choose 0, no end at all.
export const USUAL = 6;
export function limit(settings) {
  const n = settings?.perSitting;
  return Number.isInteger(n) && n >= 0 ? n : USUAL;
}
export function sit(player, gameId, now, storage = disk()) {
  const r = current(player, now, storage);
  write(player, now, storage, { ...r, n: r.n + 1, t: now, ids: [...r.ids.filter(id => id !== gameId), gameId] });
  return r.n + 1;
}
export function resting(player, now, settings, storage = disk()) {
  return limit(settings) > 0 && current(player, now, storage).rest;
}
export const friends = (player, day = today(Date.now()), storage = disk()) => read(player, day, storage).ids;
export function rest(player, now, storage = disk()) {
  write(player, now, storage, { ...current(player, now, storage), t: now, rest: true });
}
export function wake(player, now, storage = disk()) {
  write(player, now, storage, { ...current(player, now, storage), n: 0, t: now, rest: false });
}
