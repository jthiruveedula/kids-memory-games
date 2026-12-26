import { test } from 'node:test';
import assert from 'node:assert/strict';
import shells from '../js/games/shells.js';
import frogs from '../js/games/frogs.js';
import { seeded, sample } from '../js/engine/random.js';

function each(game, fn) {
  for (let level = 1; level <= 10; level++) {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = seeded(seed * 100 + level);
      fn(game.make(level, rng, (pool, n) => sample(rng, pool, n)), level);
    }
  }
}

for (const game of [shells, frogs]) {
  test(`${game.id}: every level and seed verifies and survives JSON`, () => {
    each(game, (puzzle, level) => {
      const copy = JSON.parse(JSON.stringify(puzzle));
      assert.deepEqual(copy, puzzle);
      assert.equal(game.verify(copy, level), true);
    });
  });
}

const build = (game, level) => {
  const rng = seeded(7);
  return game.make(level, rng, (pool, n) => sample(rng, pool, n));
};

test('shells: verify rejects broken puzzles', () => {
  for (let level = 1; level <= 10; level++) {
    const p = build(shells, level);
    p.cards[0].face.v = p.cards.find(c => c.pair !== p.cards[0].pair).face.v;
    assert.throws(() => shells.verify(p, level), /shells:/);
  }
  const short = build(shells, 1);
  short.cards.pop();
  assert.throws(() => shells.verify(short, 1), /number of cards/);
});

test('shells: sum answers are all different', () => {
  each(shells, p => {
    if (p.kind !== 'sum') return;
    const answers = p.cards.filter(c => c.face.t === 'num').map(c => c.face.v);
    assert.equal(new Set(answers).size, answers.length);
  });
});

test('frogs: verify rejects broken puzzles', () => {
  const missing = build(frogs, 5);
  missing.seq[0] = missing.frogs.length;
  assert.throws(() => frogs.verify(missing, 5), /missing frog/);
  const turned = build(frogs, 7);
  turned.backwards = false;
  assert.throws(() => frogs.verify(turned, 7), /direction/);
});

test('shells: word items use their own read: keys', () => {
  for (const level of [7, 8]) assert.ok(build(shells, level).cards.every(c => c.key.startsWith('read:')));
});

test('frogs: songs grow one note at a time and backwards starts short', () => {
  const lengths = Array.from({ length: 10 }, (_, i) => build(frogs, i + 1).seq.length);
  lengths.slice(1).forEach((n, i) => assert.ok(n - lengths[i] <= 1, `jump at level ${i + 2}`));
  assert.equal(lengths[4], 5);
  assert.ok(lengths[6] === 4 || lengths[6] === 5);
});
