import test from 'node:test';
import assert from 'node:assert/strict';
import fireflies from '../js/games/fireflies.js';
import magpie from '../js/games/magpie.js';
import { seeded, sample } from '../js/engine/random.js';

const build = (game, level, seed) => {
  const rng = seeded(seed);
  return game.make(level, rng, (pool, n) => sample(rng, pool, n));
};

for (const game of [fireflies, magpie]) {
  test(`${game.id}: every level and seed is valid and survives JSON`, () => {
    for (let level = 0; level <= 10; level++) {
      for (let seed = 1; seed <= 200; seed++) {
        const puzzle = build(game, level, seed);
        assert.equal(game.verify(puzzle, level), true);
        assert.deepEqual(JSON.parse(JSON.stringify(puzzle)), puzzle);
      }
    }
  });
}

test('fireflies: verify rejects broken paths', () => {
  const p = build(fireflies, 6, 1);
  assert.throws(() => fireflies.verify({ ...p, path: p.path.slice(1) }, 6), /length/);
  assert.throws(() => fireflies.verify({ ...p, path: [...p.path.slice(0, -1), p.path[0]] }, 6), /crosses/);
  assert.throws(() => fireflies.verify({ size: 4, path: [0, 5, 6, 7, 11, 15] }, 6), /jump/);
});

test('magpie: verify rejects broken puzzles', () => {
  const p = build(magpie, 7, 1);
  assert.throws(() => magpie.verify({ ...p, tray: p.tray.filter(x => x !== p.taken[0]) }, 7), /tray/);
  assert.throws(() => magpie.verify({ ...p, after: p.objects }, 7), /after/);
});

test('magpie: higher levels offer things still on the shelf', () => {
  for (const [level, here] of [[1, 0], [5, 1], [10, 2]]) {
    const p = build(magpie, level, 3);
    assert.equal(p.tray.filter(x => p.after.includes(x)).length, here);
  }
  const p = build(magpie, 10, 3);
  const decoys = p.tray.map(x => p.after.includes(x) ? p.taken[0] : x);
  assert.throws(() => magpie.verify({ ...p, tray: decoys }, 10), /tray/);
});

test('fireflies: level 0 is a path of 2 on a small grid', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const p = build(fireflies, 0, seed);
    assert.ok(p.size === 2 || p.size === 3);
    assert.equal(p.path.length, 2);
  }
  assert.throws(() => fireflies.verify(build(fireflies, 8, 1), 0), /grid/);
});

test('magpie: level 0 has 2 or 3 things, one goes, 2 choices', () => {
  const counts = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const p = build(magpie, 0, seed);
    counts.add(p.objects.length);
    assert.equal(p.taken.length, 1);
    assert.equal(p.tray.length, 2);
    assert.equal(p.tray.filter(x => p.objects.includes(x)).length, 1);
  }
  assert.deepEqual([...counts].sort(), [2, 3]);
  assert.throws(() => magpie.verify(build(magpie, 3, 1), 0), /shelf/);
});

test('rounds keep changing: at least 12 different puzzles at level 0, 30 above it', () => {
  for (const game of [fireflies, magpie]) {
    for (const level of [0, 1, 4, 10]) {
      const seen = new Set();
      for (let seed = 1; seed <= 400 && seen.size < 30; seed++) {
        const rng = seeded(seed * 7919);
        seen.add(JSON.stringify(game.make(level, rng, (pool, n) => sample(rng, pool, n))));
      }
      assert.ok(seen.size >= (level ? 30 : 12), `${game.id} level ${level}: ${seen.size}`);
    }
  }
});
