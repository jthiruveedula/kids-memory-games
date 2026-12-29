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

test('the first line of every board names a tap and fits the bubble', async () => {
  const { default: crab, goalLine: crabLine } = await import('../js/games/crab.js');
  const { default: road, goalLine: roadLine } = await import('../js/games/road.js');
  const { goalLine: shellLine } = await import('../js/games/shells.js');
  const lines = [];
  for (let level = 0; level <= 16; level++) {
    for (let seed = 1; seed <= 40; seed++) {
      const c = build(crab, level, seed), r = build(road, level, seed);
      lines.push(crabLine(c), crabLine(c, true), roadLine(r, level), roadLine(r, level, true));
    }
  }
  for (let level = 0; level <= shells.top; level++) {
    const { kind } = build(shells, level, 1);
    lines.push(shellLine(kind), shellLine(kind, true));
  }
  for (const line of lines) {
    assert.ok(line.length <= 60, `${line.length}: ${line}`);
    assert.match(line, /\btap\b/i, line);
  }
});

test('shells: a young first set is pictures only, and the top keeps getting harder', () => {
  for (let level = 0; level <= 3; level++) assert.equal(build(shells, level, 1).kind, 'shell');
  for (let level = 1; level <= shells.top; level++) {
    for (let seed = 1; seed <= 60; seed++) {
      const p = build(shells, level, seed);
      assert.equal(shells.verify(p, level), true, `level ${level} seed ${seed}`);
      if (level >= 10 && p.kind !== 'mean') {
        for (const c of p.cards) if (c.face.t === 'num') assert.ok(level > 10 || +c.face.v >= 8, `level ${level}: ${c.face.v}`);
      }
      for (const c of p.cards) assert.match(c.key, /^[\w:+]{1,40}$/);
    }
  }
  assert.equal(shells.top, 16);
  for (const level of [14, 15, 16]) assert.equal(build(shells, level, 1).kind, 'equal');
});

test('crab: a box level with a shell says to fetch it', async () => {
  const { goalLine } = await import('../js/games/crab.js');
  for (const kind of ['move', 'repeat']) assert.match(goalLine({ box: { kind }, shell: 3 }), /shell, then home/i);
});
