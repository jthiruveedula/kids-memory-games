// The Memory Keeper: decides what a child sees next.
//
// Everything is an event. State is only ever `events.reduce(apply, blank)`, so old
// events can be folded into a snapshot ("compaction") without changing the result.
import { shuffle } from './random.js';

export const DAY = 86400000;
export const MAX_LEVEL = 10;
export const PIECES = 3; // memory pieces per place
// Ages 2, 3, 4 to 5, 6 to 7, 8 to 10.
export const START = { two: 0, three: 0, little: 1, middle: 3, big: 5 };
export const isBaby = size => size === 'two' || size === 'three';
// No confetti: a grown-up's choice, and on by itself for the youngest.
export const isCalm = (settings, size) => settings?.calm ?? isBaby(size);
// Games gentle enough for ages 2 and 3. For them these start at level 0 or 1 and never pass level 1.
export const TODDLER = new Set(['shells', 'frogs', 'fireflies', 'magpie',
  'park', 'wash', 'wheels', 'flag', 'basket', 'picnic', 'same', 'roll', 'steps', 'drop', 'ramp', 'pond', 'seesaw', 'push', 'paint']);
const gentle = (size, id) => isBaby(size) && TODDLER.has(id);
const BOX_DAYS = [0, 1, 3, 7, 16]; // Leitner boxes
const EARLY = 10 * 3600000; // a review is due the next morning, not 24 hours to the minute
const JOURNAL_MAX = 240;
const JOURNAL_KEEP = 80;

export const blank = (size = 'little') => ({ size, games: {}, items: {}, days: {} });

const freshGame = (size, id) => ({ level: gentle(size, id) ? START[size] : Math.max(1, START[size] ?? 1), day: 0, streak: 0, rough: 0, rounds: 0, clean: 0, trips: 0, last: 0 });
export const gameOf = (state, id) => state.games[id] ?? freshGame(state.size, id);

// Pure: returns a new state.
export function apply(state, ev) {
  if (ev.k === 'round') {
    const g = { ...gameOf(state, ev.g) };
    g.rounds++;
    const today = Math.floor(ev.t / DAY);
    if (gentle(state.size, ev.g)) {
      // Slow and kind: up only after four clean rounds that began on an earlier day.
      if (ev.s === 0) g.clean++;
      if (ev.s === 0 && !ev.h) {
        g.rough = 0;
        if (!g.streak) g.day = today;
        g.streak = Math.min(4, g.streak + 1);
        if (g.streak >= 4 && g.day < today) {
          // Two stays at the gentlest level; three may climb as far as the game goes (ev.top).
          g.level = Math.min(state.size === 'two' ? 0 : ev.top ?? 1, g.level + 1); g.streak = 0; }
      } else if (ev.s > 0) {
        g.streak = Math.max(0, g.streak - 1);
        g.rough = ev.s >= 2 ? g.rough + 1 : 0;
        if (ev.s >= 3 || g.rough >= 2) { g.level = Math.max(0, g.level - 1); g.rough = 0; }
      }
    } else if (ev.s === 0 && ev.h) {
      // Asking for help is a good strategy: never a step down, not yet a step up.
      g.clean++;
      g.rough = 0;
    } else if (ev.s === 0) {
      g.clean++;
      g.rough = 0;
      if (++g.streak >= 2) { g.level = Math.min(MAX_LEVEL, g.level + 1); g.streak = 0; }
    } else {
      g.streak = 0;
      // One very hard round, or two fairly hard ones in a row, means step back.
      g.rough = ev.s >= 2 ? g.rough + 1 : 0;
      if (ev.s >= 3 || g.rough >= 2) { g.level = Math.max(1, g.level - 1); g.rough = 0; }
    }
    const day = Math.floor(ev.t / DAY);
    return { ...state, games: { ...state.games, [ev.g]: g }, days: { ...state.days, [day]: (state.days[day] ?? 0) + 1 } };
  }
  if (ev.k === 'trip') {
    const g = { ...gameOf(state, ev.g) };
    g.trips++;
    g.last = ev.t;
    return { ...state, games: { ...state.games, [ev.g]: g } };
  }
  if (ev.k === 'item') {
    const was = state.items[ev.i];
    // Right again before it is due proves nothing new: repeats in one sitting must not count as spaced practice.
    if (ev.ok && was && ev.t < was.due) return state;
    const box = ev.ok ? Math.min(BOX_DAYS.length - 1, (was?.box ?? 0) + 1) : 0;
    const due = box ? ev.t + BOX_DAYS[box] * DAY - EARLY : ev.t;
    return { ...state, items: { ...state.items, [ev.i]: { box, due } } };
  }
  return state;
}

export const fold = (snap, journal) => journal.reduce(apply, snap);

export function compact(record) {
  if (record.journal.length <= JOURNAL_MAX) return record;
  const cut = record.journal.length - JOURNAL_KEEP;
  return { ...record, snap: fold(record.snap, record.journal.slice(0, cut)), journal: record.journal.slice(cut) };
}

export const pieces = (state, id) => Math.min(PIECES, gameOf(state, id).trips);
export const totalPieces = (state, ids) => ids.reduce((n, id) => n + pieces(state, id), 0);

// Forgetting curve. Each finished trip doubles how long a place stays clear.
export function clarity(state, id, now) {
  const g = gameOf(state, id);
  if (!g.trips) return 0;
  const strength = 1.5 * 2 ** Math.min(6, g.trips);
  return Math.exp(-Math.max(0, now - g.last) / DAY / strength);
}
export const isMisty = (state, id, now) => gameOf(state, id).trips > 0 && clarity(state, id, now) < 0.6;

// Review what is fading first, then whatever has been visited least.
export function suggest(state, ids, now) {
  const misty = ids.filter(id => isMisty(state, id, now));
  if (misty.length) return misty.reduce((a, b) => (clarity(state, a, now) <= clarity(state, b, now) ? a : b));
  return ids.reduce((a, b) => (gameOf(state, b).trips < gameOf(state, a).trips ? b : a));
}

// Pick learning items: due reviews, then new ones, then those resting.
export function pickItems(state, pool, n, prefix, rng, now) {
  const rank = v => {
    const it = state.items[prefix + v];
    if (!it) return 1;
    return it.due <= now ? 0 : 2;
  };
  return shuffle(rng, pool).map(v => [rank(v), v]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
}
