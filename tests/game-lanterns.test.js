import { test } from 'node:test';
import assert from 'node:assert/strict';
import lanterns, { solutions, grade, nextStep } from '../js/games/lanterns.js';
import { seeded } from '../js/engine/random.js';

const make = (level, seed) => lanterns.make(level, seeded(seed * 100 + level));
const size = level => (level === 0 ? 3 : level < 4 ? 4 : level < 7 ? 5 : 6);

test('every level verifies, survives JSON, varies and is quick to make', () => {
  assert.equal(lanterns.top, 16);
  for (let level = 0; level <= lanterns.top; level++) {
    const seen = new Set(), from = performance.now();
    for (let seed = 0; seed < 40; seed++) {
      const p = make(level, seed);
      assert.equal(lanterns.verify(p, level), true);
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
      assert.equal(p.n, size(level));
      seen.add(JSON.stringify([p.n, p.patch, p.given]));
    }
    const each = (performance.now() - from) / 40;
    assert.ok(each < 50, `level ${level}: ${each.toFixed(1)} ms`);
    assert.ok(seen.size >= (level ? 12 : 2), `level ${level}: ${seen.size}`);
  }
});

test('the same seed gives the same puzzle', () => {
  for (let level = 0; level <= lanterns.top; level++) {
    const first = make(level, 3);
    make(level, 4); // a round never follows itself, so another comes between
    assert.deepEqual(make(level, 3), first);
  }
});

test('the reasoning gets harder as the levels go up', () => {
  for (let seed = 0; seed < 10; seed++) {
    assert.ok('SL'.includes(grade(make(5, seed)).max));
    assert.equal(grade(make(7, seed)).max, 'S');
    assert.equal(grade(make(9, seed)).max, 'L');
    assert.equal(grade(make(12, seed)).locks, 2);
    assert.ok(grade(make(13, seed)).locks >= 3);
    assert.equal(grade(make(14, seed)).tries, 1);
    assert.ok(grade(make(16, seed)).tries >= 3);
  }
});

test('following the hints, marks and all, reaches the answer', () => {
  for (let level = 0; level <= lanterns.top; level++) {
    for (let seed = 0; seed < 20; seed++) {
      const p = make(level, seed), beetles = [...p.given], pebbles = [];
      for (let i = 0; beetles.length < p.n; i++) {
        assert.ok(i < 100, `level ${level}: going round`);
        const step = nextStep(p, beetles, pebbles);
        assert.ok(step && step.say.length <= 60, `level ${level} seed ${seed}: stuck`);
        assert.ok(step.keep.includes(step.cell));
        assert.notEqual(step.type, 'bad');
        if (step.type === 'S') beetles.push(step.cell);
        else {
          assert.ok(!pebbles.includes(step.cell), 'asked for a mark twice');
          pebbles.push(step.cell);
        }
      }
      assert.equal(new Set(beetles.map(c => p.patch[c])).size, p.n);
      if (level) assert.deepEqual([...beetles].sort((a, b) => a - b), solutions(p.n, p.patch, p.given)[0]);
    }
  }
});

test('a beetle that cannot stay is the first thing a hint names', () => {
  const p = make(8, 1), [answer] = solutions(p.n, p.patch, p.given);
  const bad = [...p.patch.keys()].find(c => !answer.includes(c));
  const step = nextStep(p, [...p.given, bad]);
  assert.equal(step.type, 'bad');
  assert.equal(step.cell, bad);
});

test('verify rejects broken puzzles', () => {
  const stripes = Array.from({ length: 16 }, (_, c) => Math.floor(c / 4));
  assert.equal(solutions(4, stripes).length, 2);
  const bands = Array.from({ length: 36 }, (_, c) => Math.floor(c / 6));
  assert.throws(() => lanterns.verify({ n: 6, patch: bands, given: [] }, 10), /lanterns: there is not exactly one/);
  const p = make(8, 2);
  const split = [...p.patch];
  split[0] = split[35] = 5;
  split[1] = split[6] = 0;
  assert.throws(() => lanterns.verify({ ...p, patch: split }, 8), /lanterns: a patch/);
  assert.throws(() => lanterns.verify({ ...p, given: [] }, 8), /lanterns:/);
  assert.throws(() => lanterns.verify(p, 3), /lanterns:/);
});
