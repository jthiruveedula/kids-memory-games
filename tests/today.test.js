import assert from 'node:assert/strict';
import test from 'node:test';
import { isBaby, SPAN, spanOf, TODDLER } from '../js/engine/keeper.js';
import { sample, seeded } from '../js/engine/random.js';
import { GAMES, PLAYS } from '../js/games/index.js';
import { adventure, bloom, dayOf, mix, STOPS, wave, allowed } from '../js/today.js';

const SIZES = ['two', 'little', 'middle', 'big'];
const ids = list => list.map(g => g.id);

test('a calendar day is one number, whatever the hour', () => {
  assert.equal(dayOf(new Date(2026, 5, 1, 0, 5)), dayOf(new Date(2026, 5, 1, 23, 55)));
  assert.equal(dayOf(new Date(2026, 5, 2)), dayOf(new Date(2026, 5, 1)) + 1);
});

test('today is the same all day, has three different games, and changes tomorrow', () => {
  for (const size of SIZES) {
    let same = 0;
    for (let day = 20000; day < 20200; day++) {
      const trio = ids(adventure(day, size, GAMES, PLAYS));
      assert.deepEqual(trio, ids(adventure(day, size, GAMES, PLAYS)));
      assert.equal(new Set(trio).size, STOPS, `${size} ${day}: ${trio}`);
      if (isBaby(size)) assert.ok(trio.every(id => TODDLER.has(id)), `${size}: ${trio}`);
      if (String(trio) === String(ids(adventure(day + 1, size, GAMES, PLAYS)))) same++;
    }
    assert.equal(same, 0, `${size}: a day repeated`);
  }
});

test('another game always follows, never the same one', () => {
  for (const size of SIZES) for (const g of [...GAMES, ...PLAYS]) for (let s = 0; s < 20; s++) {
    const everything = ids([...GAMES, ...PLAYS]);
    const next = bloom(g.id, size, GAMES, PLAYS, everything, seeded(s));
    assert.ok(next && next.id !== g.id);
    if (isBaby(size)) assert.ok(TODDLER.has(next.id));
  }
});

test('difficulty waves inside the span of the age and ends easier', () => {
  for (const [size, [lo, hi]] of Object.entries(SPAN)) for (const swing of [0, 0.3, 0.6, 0.99]) {
    const rounds = size === 'two' ? 3 : 4;
    const levels = Array.from({ length: rounds }, (_, n) => wave({ span: [lo, hi], n, rounds, swing }));
    assert.ok(levels.every(l => Number.isInteger(l) && l >= lo && l <= hi), `${size}: ${levels}`);
    assert.equal(levels.at(-1), lo);
  }
});

test('nothing a child has done changes how hard the rounds are', () => {
  for (const game of [...GAMES, ...PLAYS]) for (const size of Object.keys(SPAN)) {
    const [lo, hi] = spanOf(size, game);
    assert.ok(lo <= hi && hi <= (game.top ?? 10), `${game.id} ${size}`);
    assert.ok(hi <= SPAN[size][1], `${game.id} is never harder than ${size} allows`);
  }
});

test('every game makes many different rounds at every level', () => {
  for (const g of [...GAMES, ...PLAYS].filter(g => !g.free)) for (let level = TODDLER.has(g.id) ? 0 : 1; level <= (g.top ?? 10); level++) {
    const seen = new Set();
    for (let i = 0; i < 40; i++) {
      const rng = seeded(mix(77, i));
      seen.add(JSON.stringify(g.make(level, rng, (pool, n) => sample(rng, pool, n))));
    }
    assert.ok(seen.size >= 12, `${g.id} level ${level}: only ${seen.size} different rounds`);
  }
});

test('the youngest may open only gentle games', () => {
  assert.equal(allowed('two')('frogs'), true);
  assert.equal(allowed('three')('moth'), false);
  assert.equal(allowed('big')('moth'), true);
});

test('one adventure never holds two games that are nearly the same', () => {
  const alike = [['picnic', 'seesaw'], ['drop', 'ramp'], ['basket', 'wheels', 'roll']];
  for (const size of ['two', 'three', 'little', 'middle', 'big']) {
    for (let day = 20000; day < 20400; day++) {
      const ids = adventure(day, size, GAMES, PLAYS).map(g => g.id);
      for (const set of alike) assert.ok(ids.filter(id => set.includes(id)).length < 2, `${size} ${day} ${ids}`);
    }
  }
});

test('with a memory, the adventure opens at the place most needing a revisit', async () => {
  const { blank, apply } = await import('../js/engine/keeper.js');
  let state = blank('little');
  // shells visited long ago (misty), everything else never: least-visited wins ties by order, mist beats fresh.
  state = apply(state, { k: 'trip', t: Date.now() - 40 * 86400000, g: 'shells' });
  const ids = adventure(9, 'little', GAMES, PLAYS, 0, state).map(g => g.id);
  assert.equal(ids.length, STOPS);
  assert.ok(ids.includes('shells'), 'the misty place is in the hand');
  const seeded = adventure(9, 'little', GAMES, PLAYS).map(g => g.id);
  assert.deepEqual(adventure(9, 'little', GAMES, PLAYS, 0, null).map(g => g.id), seeded, 'no memory, no change');
});

test('the island and the trip route read the same adventure', async () => {
  const { readFileSync } = await import('node:fs');
  const island = readFileSync(new URL('../js/views/island.js', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.ok(/todaysStops\(store\.current, day, chapter, state, games, PLAYS\)/.test(island), 'island passes memory state');
  assert.ok(/todaysStops\(store\.current, day, stop\.chapter, store\.state, GAMES, PLAYS\)/.test(main), 'trip route passes the same memory state');
});

test('finishing a stop does not swap the story\'s stops, even after a reload', async () => {
  const { todaysStops } = await import('../js/today.js');
  const { blank, apply } = await import('../js/engine/keeper.js');
  const m = new Map();
  const disk = new Proxy({ getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) },
    { ownKeys: () => [...m.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
  for (const size of SIZES) {
    let state = blank(size);
    const who = `steady-${size}`, ids = () => todaysStops(who, 9, 0, state, GAMES, PLAYS, disk).map(g => g.id);
    const first = ids();
    for (const g of first) {
      state = apply(state, { k: 'trip', t: Date.now(), g });
      assert.deepEqual(ids(), first, `${size}: the stops stay put after ${g}`);
    }
    todaysStops(who, 10, 0, state, GAMES, PLAYS, disk);
    assert.deepEqual([...m.keys()].filter(k => k.includes(who)), [`whale:stops:${who}:10`], 'yesterday is cleared');
  }
});

test('a browser that blocks storage still gets a day to play', async () => {
  const { chapterOf, beats, beat, todaysStops } = await import('../js/today.js');
  const { blank } = await import('../js/engine/keeper.js');
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  try {
    assert.equal(chapterOf('no-disk', 9), 0);
    beats('no-disk', 9);
    beat('no-disk', 9, 0);
    assert.ok(todaysStops('no-disk', 9, 0, blank('little'), GAMES, PLAYS).length > 0);
  } finally {
    if (before) Object.defineProperty(globalThis, 'localStorage', before); else delete globalThis.localStorage;
  }
});
