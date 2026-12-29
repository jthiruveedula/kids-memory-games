import { test } from 'node:test';
import assert from 'node:assert/strict';
import jam, { ahead, waves, explore, solve, band } from '../js/games/jam.js';
import { seeded } from '../js/engine/random.js';

const make = (level, seed) => jam.make(level, seeded(seed * 100 + level));
const problem = p => [p.mode, p.cars.map(c => [c.x, c.y, c.d, c.h, c.len, c.lane, c.p])];

// the big car parks take longer to search, so they get fewer seeds
test('many seeds per level verify and vary', () => {
  for (let level = 0; level <= jam.top; level++) {
    const seen = new Set();
    for (let seed = 0; seed < (level < 11 ? 200 : 40); seed++) {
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
  for (const level of [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
    for (let seed = 0; seed < (level < 11 ? 5 : 1); seed++) {
      const p = make(level, seed), cars = p.cars.map(c => ({ ...c }));
      const [lo, hi] = band(level);
      assert.ok(p.moves >= lo && p.moves <= hi);
      let n = 0;
      for (let step = solve(cars, p.size, p.walls); step; step = solve(cars, p.size, p.walls), n++) cars[step.i].p = step.to;
      assert.equal(n, p.moves);
      assert.equal(cars[0].p, p.size - 2);
    }
  }
  assert.ok(band(10)[0] >= 10 && band(5)[1] <= 4);
  // every level asks for more moves than the one before
  for (let level = 6; level <= jam.top; level++) assert.ok(band(level)[0] >= band(level - 1)[1], `level ${level}`);
});

test('the expert car parks have flower boxes and grow to seven', () => {
  assert.equal(jam.top, 16);
  for (let level = 11; level <= 16; level++) {
    const p = make(level, 1);
    assert.equal(p.size, level < 13 ? 6 : 7);
    assert.ok(p.walls.length >= 2);
  }
});

test('making a round is quick', () => {
  const start = performance.now();
  for (const level of [10, 12, 14, 16]) for (let seed = 0; seed < 12; seed++) make(level, seed);
  assert.ok((performance.now() - start) / 48 < 150);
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
  assert.equal(explore(slide.cars, slide.size, slide.walls).far[0], slide.moves);
});
