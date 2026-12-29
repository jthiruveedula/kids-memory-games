// Which games come next. Today's adventure is the same all day and never runs out: after every three stops
// a new chapter begins. Free play is new every time.
import { isBaby, suggest, TODDLER } from './engine/keeper.js';
import { one, seeded, shuffle } from './engine/random.js';

export const STOPS = 3;

// Local calendar day, counted in whole days.
export const dayOf = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);

// Spread a small number over all 32 bits, so neighbouring seeds share nothing.
export function mix(a, b = 0) {
  let x = (Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 1, 0xc2b2ae35)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  return (x ^ (x >>> 15)) >>> 0;
}
export const freshSeed = () => mix(Date.now() | 0, Math.floor(Math.random() * 2 ** 31));

// Which games a child of this age may open. The youngest only get the gentle ones.
// Until a grown-up has set an age, a child counts as one of the youngest.
export const allowed = size => id => (size != null && !isBaby(size)) || TODDLER.has(id);
const fits = size => game => allowed(size)(game.id);
// Games so alike that a small child sees the same toy twice.
const ALIKE = [['picnic', 'seesaw'], ['drop', 'ramp'], ['basket', 'wheels', 'roll']];
const near = (hand, card) => ALIKE.some(set => set.includes(card.id) && hand.some(c => set.includes(c.id)));

// A deck is dealt out over several days before it is shuffled again, so games do not come back too soon.
function deal(list, day, n, salt, stale) {
  if (!list.length) return [];
  const hand = [];
  for (let i = 0; i < n; i++) {
    const at = day * n + i;
    const deck = shuffle(seeded(mix(Math.floor(at / list.length), salt)), list);
    let card = deck[at % list.length];
    const taken = c => hand.includes(c) || near(hand, c);
    if (taken(card) || stale.includes(card)) card = deck.find(c => !taken(c) && !stale.includes(c)) ?? deck.find(c => !taken(c)) ?? deck.find(c => !hand.includes(c)) ?? card;
    hand.push(card);
  }
  return hand;
}

// The youngest get one memory game and two little machines; older children mostly memory games.
// Chapters count from 0; one after the first avoids the games of the chapter before it.
export function adventure(day, size, games, plays, chapter = 0, state = null, now = Date.now()) {
  let hand = [];
  for (let c = 0; c <= chapter; c++) hand = threeStops(c ? mix(day, c) % 100000 : day, size, games, plays, hand);
  // With a memory to read, the story opens at the place that most needs revisiting:
  // the mistiest one, or the one visited least. Without one, the seeded hand stands.
  if (state) {
    const all = [...games, ...plays];
    const ids = [...games.filter(fits(size)), ...plays.filter(suits(size))].map(g => g.id);
    const first = all.find(g => g.id === suggest(state, ids, now));
    if (first && !hand.includes(first)) hand = [first, ...hand.slice(0, STOPS - 1)];
  }
  return hand;
}
// The little machines are for the young ones. Those that climb all the way, like the maths ones, are for everybody.
const suits = size => g => fits(size)(g) && (isBaby(size) || size === 'little' || g.top >= 8);
function threeStops(day, size, games, plays, stale) {
  const big = games.filter(fits(size)), small = plays.filter(suits(size));
  const nBig = isBaby(size) || !small.length ? 1 : 2;
  const main = deal(big, day, small.length ? nBig : STOPS, 1, stale);
  return [...main, ...deal(small, day, STOPS - main.length, 2, stale)].slice(0, STOPS);
}

// After any game there is always another one.
export function bloom(id, size, games, plays, recent, rng) {
  const all = [...games.filter(fits(size)), ...plays.filter(suits(size))].filter(g => g.id !== id);
  const rested = all.filter(g => !recent.includes(g.id));
  return one(rng, rested.length ? rested : all);
}

// Gentle waves inside an age's own span: settle in, roam, end on an easy one. `swing` (0 to 1) picks where the middle
// rounds land; how a child is doing never comes into it.
export function wave({ span: [lo, hi], n, rounds, swing }) {
  if (n + 1 >= rounds) return lo;
  const roam = lo + Math.floor(swing * (hi - lo + 1));
  return n === 0 ? Math.min(roam, Math.ceil((lo + hi) / 2)) : Math.max(roam, Math.min(hi, lo + 1));
}

// Which places one child has visited today, counted on through the chapters: chapter 1 holds stops 3, 4 and 5.
// Any order counts within a chapter.
const beatKey = (player, day) => `whale:beats:${player}:${day}`;
const spare = new Map(); // blocked storage: remember for this visit only
const disk = () => { try { return globalThis.localStorage; } catch { return null; } }; // even asking can throw
function visited(player, day, storage) {
  let list = spare.get(beatKey(player, day)) ?? [];
  try { list = JSON.parse(storage.getItem(beatKey(player, day))) ?? list; } catch { /* unreadable: this visit's own list */ }
  return Array.isArray(list) ? list.filter(i => Number.isInteger(i) && i >= 0) : [];
}
const full = list => { let c = 0; while (Array.from({ length: STOPS }, (_, i) => c * STOPS + i).every(i => list.includes(i))) c++; return c; };
export const chapterOf = (player, day, storage = disk()) => full(visited(player, day, storage));
// The stops of the chapter the child is in. Never all done: the third one opens the next chapter.
export function beats(player, day, storage = disk()) {
  const list = visited(player, day, storage), at = full(list) * STOPS;
  return Array.from({ length: STOPS }, (_, i) => list.includes(at + i));
}
export function beat(player, day, n, storage = disk(), chapter = chapterOf(player, day, storage)) {
  const list = [...new Set([...visited(player, day, storage), chapter * STOPS + n])];
  spare.set(beatKey(player, day), list);
  try {
    // Only today matters: older days are cleared as the new one is written.
    for (const key of Object.keys(storage)) if (key.startsWith(`whale:beats:${player}:`) && key !== beatKey(player, day)) storage.removeItem(key);
    storage.setItem(beatKey(player, day), JSON.stringify(list));
  } catch { /* full or blocked */ }
}

// The three stops of a chapter, chosen once and then kept. Finishing a trip changes which place most needs a visit,
// and the story must not swap its stops because of that.
const stopsKey = (player, day) => `whale:stops:${player}:${day}`;
export function todaysStops(player, day, chapter, state, games, plays, storage = disk()) {
  const key = stopsKey(player, day), all = [...games, ...plays];
  let kept = spare.get(key);
  try { kept = JSON.parse(storage.getItem(key)) ?? kept; } catch { /* unreadable: this visit's own choice */ }
  if (kept?.chapter === chapter && kept.size === state.size && Array.isArray(kept.ids)) {
    const stops = kept.ids.map(id => all.find(g => g.id === id));
    if (stops.length === STOPS && new Set(stops).size === STOPS && stops.every(g => g && allowed(state.size)(g.id))) return stops;
  }
  const stops = adventure(day, state.size, games, plays, chapter, state);
  const next = { chapter, size: state.size, ids: stops.map(g => g.id) };
  spare.set(key, next);
  try {
    for (const old of Object.keys(storage)) if (old.startsWith(`whale:stops:${player}:`) && old !== key) storage.removeItem(old);
    storage.setItem(key, JSON.stringify(next));
  } catch { /* full or blocked */ }
  return stops;
}
