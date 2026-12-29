import { test } from 'node:test';
import assert from 'node:assert/strict';
import race, { start, apply, legal, lap, met, solve, totals } from '../js/games/race.js';
import { seeded } from '../js/engine/random.js';

const build = (level, seed) => race.make(level, seeded(seed * 100 + level));
// Drive the lanes the solver gives, going round again when it says so, and end up at the flag.
function drive(p, way, from = start(p)) {
  let s = from;
  for (const lane of way) {
    if (s.t === p.rows.length) s = lap(p, s);
    assert.ok(legal(p, s).includes(lane), 'only legal lanes');
    s = apply(p, s, lane);
  }
  return s;
}
const bumps = c => ['puddle', 'cone', 'car'].includes(c?.k);

test('every level and seed verifies, survives JSON and finishes with its goal met', () => {
  for (let level = 0; level <= race.top; level++) {
    const seen = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const p = build(level, seed);
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
      assert.equal(race.verify(p, level), true);
      const way = solve(p);
      assert.equal(way.length, p.rows.length, `level ${level}: one lap is enough`);
      const s = drive(p, way);
      assert.equal(s.t, p.rows.length);
      assert.ok(met(p, s));
      if (p.budget != null) assert.ok(s.used <= p.budget);
      seen.add(JSON.stringify([p.lanes, p.rows, p.lane, p.target]));
    }
    assert.ok(seen.size >= (level < 2 ? 3 : 30), `level ${level}: ${seen.size} different tracks`);
  }
});

test('whatever was missed comes round again, from any mistake', () => {
  for (let level = 1; level <= 6; level++) {
    for (let seed = 1; seed <= 60; seed++) {
      const p = build(level, seed);
      const rng = seeded(seed);
      let s = start(p);
      // A whole lap of wild steering.
      while (s.t < p.rows.length) s = apply(p, s, Math.floor(rng() * p.lanes));
      if (!met(p, s)) assert.ok(met(p, drive(p, solve(p, lap(p, s)), lap(p, s))));
    }
  }
});

test('not steering is never enough where there is something to collect or reach', () => {
  for (let level = 3; level <= race.top; level++) {
    for (let seed = 1; seed <= 60; seed++) {
      const p = build(level, seed);
      let s = start(p);
      while (s.t < p.rows.length) s = apply(p, s, s.lane);
      assert.equal(met(p, s), false);
    }
  }
});

test('the ramp: lanes, goals, dry ways past, several fuel routes, few moves', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const all = [...Array(11).keys()].map(level => build(level, seed));
    assert.deepEqual(all.map(p => p.lanes), [3, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4]);
    assert.ok(all[0].rows.every(r => r.c.every(c => !c)));
    for (const p of all) assert.ok(p.rows.every(r => !r.c.every(bumps)), 'there is always a way past');
    assert.equal(all[3].rows.filter(r => r.c.some(c => c?.k === 'star')).length, 3);
    assert.equal(all[4].rows.filter(r => r.c.some(c => c?.k === 'star')).length, 5);
    for (const level of [7, 8]) assert.ok(totals(all[level]).get(all[level].target).routes >= 2);
    for (const level of [9, 10]) {
      const p = all[level];
      assert.equal(p.rows.filter(r => r.sw).length, level - 8);
      assert.ok(p.budget >= level - 6);
      assert.equal(totals({ ...p, budget: level === 9 ? p.budget - 2 : p.budget - 1 }).has(p.target), false, 'no shorter cut');
    }
  }
});

test('the weaving car blocks the lane it will be in, and moves allow one lane at a time', () => {
  const rows = [{ c: [null, null, null, null], sw: [1, 2] }];
  const p = { lanes: 4, lane: 1, rows, goal: 'finish', budget: 1 };
  assert.deepEqual(legal(p, start(p)), [0, 1]);
  assert.deepEqual(legal(p, { t: 0, lane: 1, used: 1, got: 0 }), [1]);
  // Nowhere else to go: the car drives on behind it.
  assert.deepEqual(legal(p, { t: 0, lane: 2, used: 1, got: 0 }), [2]);
});

test('verify rejects broken tracks', () => {
  const p = build(3, 1);
  assert.throws(() => race.verify({ ...p, lanes: 2 }, 3), /road/);
  assert.throws(() => race.verify({ ...p, rows: p.rows.map(r => ({ c: r.c.map(() => null) })) }, 3), /nothing to do/);
  const f = build(8, 1);
  assert.throws(() => race.verify({ ...f, target: 999 }, 8), /cannot finish/);
  assert.throws(() => race.verify({ ...p, rows: [...p.rows, { c: [{ k: 'cone' }, { k: 'cone' }, { k: 'cone' }] }] }, 3), /closed/);
});

test('pictures are clean', () => {
  for (const markup of [race.art(), race.scene()]) {
    assert.match(markup, /^<svg /);
    assert.doesNotMatch(markup, /style=|undefined|NaN/);
  }
});
