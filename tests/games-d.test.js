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

test('bottles and moth: asking for help is never a slip', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const id of ['bottles', 'moth']) {
    const code = await readFile(new URL(`../js/games/${id}.js`, import.meta.url), 'utf8');
    assert.doesNotMatch(code, /ctx\.slip\((again|peek)\)/);
    assert.match(code, /ctx\.helped\(\)/);
  }
});

test('bottles and moth: 44px targets fit a 296px stage at every level', () => {
  for (let level = 1; level <= 10; level++) {
    const n = fresh(bottles, level).tiles.length;
    const cols = n > 6 ? Math.ceil(n / 2) : n;
    assert.ok(cols * 44 + (cols - 1) * 6 <= 296);
    assert.ok(2 * fresh(moth, level).depth * 44 + 32 <= 296);
  }
});

test('rounds keep changing: at least 12 different puzzles at level 0, 30 above it', () => {
  for (const game of [bottles, moth]) {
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
