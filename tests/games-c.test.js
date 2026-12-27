import test from 'node:test';
import assert from 'node:assert/strict';
import { seeded, sample } from '../js/engine/random.js';
import bridge, { fill, anotherWay, usedPair } from '../js/games/bridge.js';
import crab, { begin, step, solve, simulate, hint, advise } from '../js/games/crab.js';

for (const game of [bridge, crab]) {
  test(`${game.id}: every level and seed is solvable and JSON safe`, () => {
    for (let level = 1; level <= 10; level++) {
      for (let seed = 0; seed < 200; seed++) {
        const rng = seeded(seed * 31 + level);
        const puzzle = game.make(level, rng, (pool, n) => sample(rng, pool, n));
        assert.equal(game.verify(puzzle, level), true);
        const copy = JSON.parse(JSON.stringify(puzzle));
        assert.deepEqual(copy, puzzle);
        assert.equal(game.verify(copy, level), true);
      }
    }
  });
}

test('bridge: verify rejects broken puzzles', () => {
  assert.throws(() => bridge.verify({ gap: 4, planks: [3, 3, 3] }, 1), /fills/);
  assert.throws(() => bridge.verify({ gap: 7, planks: [4, 3, 1] }, 1), /gap/);
  assert.throws(() => bridge.verify({ gap: 4, planks: [4, 1, 3] }, 1), /length/);
});

test('bridge: fill finds an exact set or null', () => {
  assert.deepEqual(fill([3, 2, 1], 4), [0, 2]);
  assert.equal(fill([3, 3], 4), null);
});

const flat = { cols: 3, rows: 3, turns: false, start: 0, home: 2, shell: null, rocks: [4], dir: 2, optimal: 2, slots: 5 };

test('bridge: pick chooses the bond and the puzzle can build it', () => {
  for (let level = 1; level <= 10; level++) {
    let pool;
    const puzzle = bridge.make(level, seeded(level), (p, n, prefix) => {
      assert.equal(prefix, 'bridge');
      pool = p;
      return [p.at(-1)];
    });
    assert.ok(pool.every(entry => /^[\w:+]{1,40}$/.test(`bridge:${entry}`)));
    assert.equal(`${puzzle.bond}+${puzzle.gap - puzzle.bond}`, pool.at(-1));
    assert.ok(puzzle.planks.includes(puzzle.bond));
    assert.equal(bridge.verify(puzzle, level), true);
  }
  assert.throws(() => bridge.verify({ gap: 4, bond: 2, planks: [3, 1, 3] }, 1), /bond/);
});

test('bridge: anotherWay needs two different sets of lengths', () => {
  assert.equal(anotherWay([3, 1, 2, 2], 4), true);
  assert.equal(anotherWay([3, 1, 1], 4), false);
});

test('bridge: a pair is only credited when one of its lengths was laid', () => {
  assert.equal(usedPair([3, 5, 2], 3, 10), true);
  assert.equal(usedPair([7, 1, 2], 3, 10), true);
  assert.equal(usedPair([4, 6], 3, 10), false);
});

test('crab: walks, bumps and stops at home', () => {
  assert.equal(simulate(flat, ['right', 'right']).ok, true);
  assert.equal(simulate(flat, ['right', 'right', 'down']).trace.length, 2);
  assert.deepEqual([simulate(flat, ['up']).reason, simulate(flat, ['up']).failAt], ['bump', 0]);
  assert.equal(simulate(flat, ['right', 'down']).failAt, 1); // rock
  assert.deepEqual([simulate(flat, ['right']).reason, simulate(flat, ['right']).failAt], ['short', 1]);
  assert.equal(simulate(flat, ['down', 'down']).failAt, 0);
});

test('crab: turns change facing and go follows it', () => {
  const p = { ...flat, turns: true, dir: 1, rocks: [] };
  assert.equal(step(p, begin(p), 'left').dir, 0);
  assert.equal(step(p, begin(p), 'right').dir, 2);
  assert.equal(step(p, begin(p), 'go').pos, 1);
  assert.equal(simulate(p, ['go', 'go']).ok, true);
});

test('crab: the shell must be collected before home counts', () => {
  const p = { ...flat, shell: 3, rocks: [] };
  assert.equal(simulate(p, ['right', 'right']).ok, false);
  assert.equal(simulate(p, solve(p)).ok, true);
});

test('crab: hint keeps the good start and names the next card', () => {
  assert.deepEqual(hint(flat, ['right', 'down']), { at: 1, card: 'right' });
  assert.deepEqual(hint(flat, []), { at: 0, card: 'right' });
});

test('crab: advice follows plan, run, mend', () => {
  assert.equal(advise(flat, [], false).kind, 'plan');
  assert.deepEqual(advise(flat, ['right', 'down'], false), { kind: 'run', at: 1, card: 'right' });
  assert.equal(advise(flat, ['right', 'down'], true).kind, 'fix');
  assert.equal(advise(flat, ['right'], true).kind, 'next');
  assert.equal(advise(flat, ['right', 'right'], false).kind, 'play');
});

test('crab: verify rejects broken puzzles', () => {
  const good = crab.make(1, seeded(1));
  const wall = { ...good, start: 0, home: 8, rocks: [5, 7] };
  assert.throws(() => crab.verify(wall, 1), /cannot get home/);
  assert.throws(() => crab.verify({ ...good, slots: good.slots + 1 }, 1), /slot/);
});

test('rounds keep changing: at least 12 different puzzles at level 0, 30 above it', () => {
  for (const game of [bridge, crab]) {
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
