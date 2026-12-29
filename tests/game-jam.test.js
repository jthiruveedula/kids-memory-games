import { test } from 'node:test';
import assert from 'node:assert/strict';
import jam, { ahead, waves, explore, solve, band } from '../js/games/jam.js';
import { seeded } from '../js/engine/random.js';

const make = (level, seed) => jam.make(level, seeded(seed * 100 + level));
const problem = p => [p.mode, p.cars.map(c => [c.x, c.y, c.d, c.h, c.len, c.lane, c.p])];

test('200 seeds per level verify and vary', () => {
  for (let level = 0; level <= jam.top + 2; level++) {
    const seen = new Set();
    for (let seed = 0; seed < 200; seed++) {
      const p = make(level, seed);
      assert.equal(jam.verify(p, level), true);
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
      seen.add(JSON.stringify(problem(p)));
    }
    assert.ok(seen.size >= (level < 3 ? 6 : 30), `level ${level}: ${seen.size}`);
  }
});

test('level 0 is one short lane with Pip at the back', () => {
  for (let seed = 0; seed < 50; seed++) {
    const { cars, size } = make(0, seed);
    assert.ok(cars.length >= 2 && cars.length <= 3 && size === 3);
    assert.equal(cars.filter(c => c.c === 'pip').length, 1);
  }
});

test('one-way cars can all leave, and chains grow', () => {
  for (const [level, depth] of [[1, 2], [2, 3], [3, 3], [4, 4]]) {
    for (let seed = 0; seed < 50; seed++) {
      const { cars, size } = make(level, seed);
      let left = cars;
      while (left.length) {
        const next = left.find(c => !ahead(c, left, size).length);
        assert.ok(next, 'stuck');
        left = left.filter(c => c !== next);
      }
      assert.ok(waves(cars, size) >= depth, `level ${level} seed ${seed}`);
    }
  }
});

test('sliding car park: following the solver reaches the exit in the fewest moves', () => {
  for (const level of [5, 6, 7, 8, 9, 10, 11, 15]) {
    for (let seed = 0; seed < 5; seed++) {
      const p = make(level, seed), cars = p.cars.map(c => ({ ...c }));
      const [lo, hi] = band(level);
      assert.ok(p.moves >= lo && p.moves <= hi);
      let n = 0;
      for (let step = solve(cars); step; step = solve(cars), n++) cars[step.i].p = step.to;
      assert.equal(n, p.moves);
      assert.equal(cars[0].p, 4);
    }
  }
  assert.ok(band(10)[0] >= 10 && band(5)[1] <= 4);
});

test('making a round is quick', () => {
  const start = performance.now();
  for (let seed = 0; seed < 50; seed++) make(10, seed);
  assert.ok((performance.now() - start) / 50 < 60);
});

test('verify rejects broken puzzles', () => {
  const out = make(3, 1), slide = make(8, 1);
  const [a, b, ...rest] = out.cars;
  const stuck = { ...out, cars: [{ ...a, x: 0, y: 0, d: 'e' }, { ...b, x: 1, y: 0, d: 'w' }, ...rest.filter(c => c.y > 0)] };
  assert.throws(() => jam.verify(stuck, 3), /jam:/);
  assert.throws(() => jam.verify({ ...out, cars: [a, a, ...rest] }, 3), /jam:/);
  assert.throws(() => jam.verify({ ...slide, moves: slide.moves + 1 }, 8), /jam:/);
  assert.throws(() => jam.verify({ ...slide, cars: slide.cars.slice(1) }, 8), /jam:/);
  assert.throws(() => jam.verify(slide, 3), /jam:/);
  assert.equal(explore(slide.cars).far[0], slide.moves);
});
