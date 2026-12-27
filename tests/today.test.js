import assert from 'node:assert/strict';
import test from 'node:test';
import { isBaby, TODDLER } from '../js/engine/keeper.js';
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

test('difficulty waves by one step at most and ends easier', () => {
  for (let own = 0; own <= 10; own++) for (const baby of [true, false]) for (const smooth of [0, 2, 4]) {
    const floor = baby ? 0 : 1, rounds = baby ? 3 : 4;
    if (own < floor) continue;
    const levels = Array.from({ length: rounds }, (_, n) => wave({ own, n, rounds, smooth, top: 10, baby, floor }));
    assert.ok(levels.every(l => l >= floor && l <= 10 && Math.abs(l - own) <= 1), `${own}: ${levels}`);
    assert.equal(levels.at(-1), Math.max(Math.min(own, floor), own - 1));
    if (baby || smooth < 2) assert.ok(levels.every(l => l <= own));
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
