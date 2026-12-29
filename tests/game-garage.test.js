import { test } from 'node:test';
import assert from 'node:assert/strict';
import game, { solve, hypotheses, vehicle } from '../js/games/garage.js';
import { seeded } from '../js/engine/random.js';

const build = (level, seed) => game.make(level, seeded(seed * 100 + level));
const LEVELS = Array.from({ length: game.top + 3 }, (_, i) => i);

test('every level and seed verifies and survives JSON', () => {
  for (const level of [...LEVELS, 20]) {
    for (let seed = 1; seed <= 200; seed++) {
      const p = build(level, seed);
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
      assert.equal(game.verify(p, level), true);
    }
  }
});

test('rounds vary', () => {
  for (const level of LEVELS) {
    const seen = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const p = build(level, seed);
      seen.add(JSON.stringify([p.cars, p.signs, p.phases, p.rule]));
    }
    assert.ok(seen.size >= (level < 3 ? 6 : 30), `level ${level}: ${seen.size}`);
  }
});

test('level 0 is gentle: two garages, three vehicles identical to a sign', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const p = build(0, seed);
    assert.equal(p.signs.length, 2);
    assert.equal(p.cars.length, 3);
    for (const c of p.cars) assert.ok(p.signs.some(s => s.c === c.c && s.k === c.k));
  }
});

test('the answers really park every vehicle, within the room there is', () => {
  for (const level of LEVELS) {
    for (let seed = 1; seed <= 200; seed++) {
      const p = build(level, seed), { answers, known } = solve(p);
      assert.equal(answers.length, p.cars.length);
      assert.ok(answers.every(g => g >= 0));
      p.caps?.forEach((cap, g) => assert.ok(answers.filter(a => a === g).length <= cap));
      if (p.fam) assert.ok(known.slice(-4).every(Boolean) && !known[0]);
    }
  }
});

test('a child who only sees what is parked can work out the later vehicles', () => {
  for (let level = 7; level <= game.top + 2; level++) {
    for (let seed = 1; seed <= 50; seed++) {
      const p = build(level, seed), { answers, known } = solve(p);
      // Replay: every rule still possible from the parked vehicles agrees wherever `known` says so.
      let live = hypotheses(p.fam, p.vals);
      p.cars.forEach((_, i) => {
        const seen = { ...p, cars: p.cars.slice(0, i + 1) };
        live = live.filter(rule => solve({ ...seen, rule }).answers.every((g, j) => g === answers[j] || j === i));
        if (known[i]) assert.ok(live.every(rule => solve({ ...seen, rule }).answers[i] === answers[i]));
      });
    }
  }
});

test('verify rejects broken rounds', () => {
  const a = build(3, 1);
  assert.throws(() => game.verify({ ...a, phases: [{ at: 0, by: 'c' }] }, 3));
  assert.throws(() => game.verify({ ...a, signs: [a.signs[0], a.signs[0]] }, 3));
  const b = build(8, 1);
  assert.throws(() => game.verify({ ...b, cars: b.cars.slice(0, 3) }, 8));
  assert.throws(() => game.verify({ ...b, rule: { t: [['c', 'pink']], flip: 0 } }, 8));
  const r = build(10, 1);
  assert.throws(() => game.verify({ ...r, caps: [99, 99] }, 10));
});

test('pictures are clean', () => {
  for (const m of [game.art(), game.scene(), vehicle({ c: 'blue', k: 'tractor', s: 0, n: 3 })]) assert.doesNotMatch(m, /style=|undefined|NaN/);
});
