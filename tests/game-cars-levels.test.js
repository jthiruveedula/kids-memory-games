// flag, park and wash from level 0 to 10: every level is its own kind of round and has one answer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import flag, { answerOf, solve as ruleSolve } from '../js/games/flag.js';
import park, { solve as parkSolve, target } from '../js/games/park.js';
import wash, { orders, plan, greedy } from '../js/games/wash.js';
import { seeded } from '../js/engine/random.js';

const all = (game, fn) => {
  for (let level = 0; level <= 10; level++) {
    for (let seed = 1; seed <= 150; seed++) {
      const p = game.make(level, seeded(seed * 977 + level));
      assert.equal(game.verify(p, level), true, `${game.id} ${level} ${seed}`);
      fn(p, level);
    }
  }
};
// The shape of a round: two neighbouring levels never share it.
const climbs = (game, shape) => {
  const shapes = Array.from({ length: 11 }, (_, l) => shape(game.make(l, seeded(3)), l));
  assert.equal(new Set(shapes).size, 11, shapes.join(' | '));
};

test('flag: eleven rounds, each with one answer', () => {
  all(flag, p => {
    if (p.examples) assert.equal(ruleSolve(p).length, 1);
    assert.equal(answerOf(p).length, p.pattern.length);
  });
  climbs(flag, p => [p.mode, p.pattern.length, p.kinds.length, p.kinds.some(k => k.includes('.'))].join());
});

test('park: eleven rounds, every question and every clue set has one answer', () => {
  all(park, p => {
    if (p.clues) assert.deepEqual(parkSolve(p), [p.spots]);
    else for (const q of p.asks) assert.ok(target(p, q) >= 0);
  });
  climbs(park, p => [p.bays.length, p.riders.length, p.swaps.length, p.asks.length, p.asks.map(q => q.t.length > 3).join(''), p.clues?.some(c => ['apart', 'between', 'inner'].includes(c.t))].join());
});

test('wash: eleven rounds, one order from the clues and the shortest plan', () => {
  all(wash, (p, level) => {
    if (p.clues) assert.equal(orders(p.steps.slice(0, -1), p.clues).length, 1);
    if (p.cars) {
      assert.equal(p.turns, plan(p.cars).turns + (level === 5 ? 1 : 0));
      if (level > 5) assert.ok(greedy(p.cars) > p.turns);
    }
  });
  climbs(wash, p => [p.mode, p.steps?.length, p.hide?.length, p.cars?.length, p.cars?.[0].length].join());
});
