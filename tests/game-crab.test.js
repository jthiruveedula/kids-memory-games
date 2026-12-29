import test from 'node:test';
import assert from 'node:assert/strict';
import crab, { advise, fewest, hint, simulate, solve } from '../js/games/crab.js';
import { seeded } from '../js/engine/random.js';

const made = (level, seed) => crab.make(level, seeded(seed));

test('crab: the shortest way grows at every plain level', () => {
  let last = 0;
  for (let level = 1; level <= 10; level++) {
    const lengths = Array.from({ length: 30 }, (_, i) => solve(made(level, i + 1)).length);
    assert.ok(Math.min(...lengths) > last, `level ${level}`);
    last = Math.max(...lengths);
  }
});

test('crab: levels 11 to 16 need the box, and more cards each level', () => {
  let last = 0;
  for (let level = 11; level <= 16; level++) {
    let total;
    for (let seed = 1; seed <= 20; seed++) {
      const p = made(level, seed);
      assert.equal(crab.verify(p, level), true);
      assert.equal(p.box.kind, level < 14 ? 'repeat' : 'move');
      assert.equal(p.turns, level >= 14);
      assert.ok(solve(p).length > p.slots, 'the plan is too short without the box');
      assert.equal(fewest(p).total, p.optimal);
      total = p.optimal;
    }
    assert.ok(total > last, `level ${level}`);
    last = total;
  }
});

test('crab: following the hint fills the box and the plan and gets home', () => {
  for (let level = 11; level <= 16; level++) {
    for (let seed = 1; seed <= 15; seed++) {
      const p = made(level, seed);
      const plan = [], box = [];
      // start from a wrong first card in each list
      box.push(p.turns ? 'left' : 'up');
      for (let i = 0; i < 30; i++) {
        const tip = hint(p, plan, box);
        const list = tip.where === 'box' ? box : plan;
        if (tip.at >= list.length && !tip.card) break;
        if (tip.card) list[tip.at] = tip.card; else list.splice(tip.at);
      }
      assert.ok(plan.length <= p.slots && box.length <= p.box.size, `level ${level} seed ${seed}`);
      assert.equal(simulate(p, plan, box).ok, true, `level ${level} seed ${seed}`);
      assert.equal(advise(p, plan, false, box).kind, 'play');
    }
  }
});

test('crab: a box card runs the box, and each step knows its cards', () => {
  const p = { cols: 6, rows: 1, turns: false, start: 0, home: 5, shell: null, rocks: [], dir: 2, box: { kind: 'repeat', size: 2 }, slots: 2 };
  const run = simulate(p, ['x2', 'right'], ['right', 'right']);
  assert.equal(run.ok, true);
  assert.deepEqual(run.spots.map(s => [s.card, s.inner]), [[0, 0], [0, 1], [0, 0], [0, 1], [1, -1]]);
});

test('crab: a round is made quickly', () => {
  for (let level = 0; level <= 16; level++) {
    const start = performance.now();
    for (let seed = 100; seed < 120; seed++) made(level, seed);
    assert.ok((performance.now() - start) / 20 < 150, `level ${level}`);
  }
});

test('crab: verify rejects a board that does not need the box', () => {
  const p = made(11, 1);
  assert.throws(() => crab.verify({ ...p, slots: 9 }, 11), /slot/);
  assert.throws(() => crab.verify({ ...p, rocks: [] }, 11), /cards|length/);
});
