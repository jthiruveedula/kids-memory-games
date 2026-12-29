import { test } from 'node:test';
import assert from 'node:assert/strict';
import bottles from '../js/games/bottles.js';
import shells from '../js/games/shells.js';
import { seeded, shuffle } from '../js/engine/random.js';

const build = (game, level, seed) => game.make(level, seeded(seed), (pool, n) => shuffle(seeded(seed + 7), pool).slice(0, n));

test('bottles: words grow longer at the top levels', () => {
  for (const [level, lengths] of [[7, [5, 6]], [8, [6, 7]], [10, [7, 8]]]) {
    for (let seed = 1; seed <= 60; seed++) {
      const p = build(bottles, level, seed);
      assert.equal(bottles.verify(p, level), true);
      assert.ok(lengths.includes(p.word.length), `level ${level}: ${p.word}`);
      assert.ok(p.tiles.length <= 13);
    }
  }
});

test('shells: longer picture words at 7, words that mean the same at 8', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const seven = build(shells, 7, seed), eight = build(shells, 8, seed);
    assert.equal(shells.verify(seven, 7), true);
    assert.equal(shells.verify(eight, 8), true);
    assert.ok(seven.cards.every(c => c.face.v.length > 3));
    assert.equal(eight.kind, 'mean');
    assert.equal(new Set(eight.cards.map(c => c.face.v)).size, eight.cards.length);
  }
});
