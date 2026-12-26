import test from 'node:test';
import assert from 'node:assert/strict';
import { seeded, sample } from '../js/engine/random.js';
import bottles from '../js/games/bottles.js';
import moth from '../js/games/moth.js';

for (const game of [bottles, moth]) {
  test(`${game.id}: every level and seed makes a solvable, serialisable puzzle`, () => {
    for (let level = 1; level <= 10; level++) {
      for (let seed = 0; seed < 200; seed++) {
        const rng = seeded(seed * 31 + level);
        const pick = (pool, n, prefix) => {
          assert.equal(prefix, 'spell');
          for (const e of pool) assert.match(`${prefix}:${e}`, /^[\w:+]{1,40}$/);
          return sample(rng, pool, n);
        };
        const puzzle = game.make(level, rng, pick);
        const copy = JSON.parse(JSON.stringify(puzzle));
        assert.deepEqual(copy, puzzle);
        assert.equal(game.verify(copy, level), true);
      }
    }
  });
}

const fresh = (game, level) => {
  const rng = seeded(7);
  return game.make(level, rng, (pool, n) => sample(rng, pool, n));
};

test('bottles: verify rejects broken puzzles', () => {
  const p = fresh(bottles, 4);
  assert.throws(() => bottles.verify({ ...p, tiles: p.tiles.filter(t => t !== p.word[0]) }, 4));
  const spare = p.tiles.filter(t => !p.word.includes(t));
  assert.throws(() => bottles.verify({ ...p, tiles: [...p.word, ...spare] }, 4), /already spell/);
});

test('moth: verify rejects broken puzzles', () => {
  const p = fresh(moth, 6);
  assert.throws(() => moth.verify({ ...p, cells: p.cells.slice(1) }, 6));
  assert.throws(() => moth.verify({ ...p, cells: p.cells.map(() => 0) }, 6));
  assert.throws(() => moth.verify({ ...p, cells: [9, ...p.cells.slice(1)] }, 6));
});
