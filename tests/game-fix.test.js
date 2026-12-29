import { test } from 'node:test';
import assert from 'node:assert/strict';
import fix, { fits, plain, shortcut, solve, shapeOf } from '../js/games/fix.js';
import { seeded } from '../js/engine/random.js';

const build = (level, seed) => fix.make(level, seeded(seed * 100 + level));
const LEVELS = Array.from({ length: fix.top + 3 }, (_, i) => i);
const key = p => JSON.stringify(p.hole ? [p.pic, p.hole, p.tray.map(t => t.p).sort()] : [p.pic, p.holes, p.tray]);

test('fix: every level and seed verifies, survives JSON and varies', () => {
  for (const level of LEVELS) {
    const kinds = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const p = build(level, seed);
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
      assert.equal(fix.verify(p, level), true);
      kinds.add(key(p));
    }
    assert.ok(kinds.size >= (level >= 3 ? 30 : 6), `level ${level}: ${kinds.size}`);
  }
});

test('fix: level 0 is gentle, later levels grow', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const p = build(0, seed);
    assert.ok(p.holes.length <= 2 && p.tray.length === 2 && !p.turn);
    assert.ok(p.tray.every(t => 'cst'.includes(t.s)));
    assert.equal(build(7, seed).k, 3);
    assert.equal(build(10, seed).k, 6);
    assert.equal(build(12, seed).k, 7);
  }
});

test('fix: the solver fills the gap exactly, once per piece', () => {
  for (const level of [7, 9, 10, 12]) {
    for (let seed = 1; seed <= 100; seed++) {
      const p = build(level, seed);
      const way = solve(new Set(p.hole), p.tray.map(t => t.p), level >= 9 ? 1 : 0, null, { n: 200000 });
      assert.equal(new Set(way.map(m => m.i)).size, way.length);
      assert.deepEqual(way.flatMap(m => m.units).sort((a, b) => a - b), p.hole);
    }
  }
});

test('fix: verify rejects broken puzzles', () => {
  const low = build(4, 3);
  assert.throws(() => fix.verify({ ...low, tray: low.tray.map(() => ({ s: 'c', w: 1, h: 1, r: 0 })) }, 4));
  assert.throws(() => fix.verify({ ...low, holes: low.holes.slice(1) }, 4));
  const grid = build(8, 3);
  assert.throws(() => fix.verify({ ...grid, tray: grid.tray.slice(2) }, 8));
  assert.equal(solve(new Set([0]), ['square', 'wedge'], 0), null);
  assert.throws(() => fix.verify({ ...grid, hole: grid.hole.slice(1) }, 8));
});

test('fix: turns and pictures', () => {
  assert.equal(fits({ s: 't', w: 9, h: 9, r: 1 }, { s: 't', w: 9, h: 9, r: 0 }, false), false);
  assert.equal(fits({ s: 't', w: 9, h: 9, r: 1 }, { s: 't', w: 9, h: 9, r: 0 }, true), true);
  assert.equal(`${shapeOf('square', 3, 1)}`, `${shapeOf('square')}`);
  for (const markup of [fix.art(), fix.scene()]) {
    assert.match(markup, /^<svg /);
    assert.doesNotMatch(markup, /style=|undefined|NaN/);
  }
});

test('fix: sizes are never nearly alike, and a spare never shortens a big puzzle', () => {
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 40; seed++) {
    const p = build(level, seed);
    if (p.hole) {
      if (p.k > 2) assert.ok(!shortcut(p.hole, p.tray.map(t => t.p), level >= 9 ? 1 : 0, p.k - 2), `${level}:${seed} has a shortcut`);
    } else p.tray.forEach((a, i) => p.tray.slice(i + 1).forEach(b => assert.ok(plain(a, b), `${level}:${seed} ${JSON.stringify([a, b])}`)));
  }
});
