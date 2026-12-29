import { test } from 'node:test';
import assert from 'node:assert/strict';
import parade, { explained } from '../js/games/parade.js';
import { seeded, sample } from '../js/engine/random.js';

const build = (level, seed) => {
  const rng = seeded(seed * 100 + level);
  return parade.make(level, rng, (pool, n) => sample(rng, pool, n));
};
const LEVELS = Array.from({ length: parade.top + 3 }, (_, i) => i);
const copy = p => JSON.parse(JSON.stringify(p));

test('every level and seed verifies and survives JSON, with enough variety', () => {
  for (const level of LEVELS) {
    const seen = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const p = build(level, seed);
      assert.deepEqual(copy(p), p);
      assert.equal(parade.verify(p, level), true);
      seen.add(JSON.stringify(p));
    }
    assert.ok(seen.size >= (level < 3 ? 6 : 30), `level ${level}: ${seen.size}`);
  }
});

test('filling the places from the tray reaches a finished parade', () => {
  for (const level of LEVELS) {
    for (let seed = 1; seed <= 50; seed++) {
      const { line, gaps, tray, mirror, odd } = build(level, seed);
      for (const i of odd ? [odd.at] : gaps) assert.ok(tray.some(t => JSON.stringify(t) === JSON.stringify(line[i])));
      assert.ok(explained(line, mirror));
    }
  }
});

test('level 0 is gentle: two big choices, one place, at the end', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const p = build(0, seed);
    assert.equal(p.tray.length, 2);
    assert.deepEqual(p.gaps, [p.line.length - 1]);
    assert.equal(p.line.length, 5);
    assert.ok(p.line.every(it => Object.keys(it).join() === 'k'));
  }
});

test('the rules', () => {
  const k = s => [...s].map(c => ({ k: +c }));
  assert.ok(explained(k('01010')));
  assert.ok(explained(k('011011')));
  assert.ok(explained(k('010110111')));
  assert.ok(!explained(k('01011')));
  assert.ok(explained(k('012210'), true));
  assert.ok(!explained(k('012210')));
});

test('verify rejects broken puzzles', () => {
  for (const level of LEVELS) {
    const p = build(level, 3);
    const breaks = [
      q => q.tray.pop(),
      q => { q.tray[0] = q.tray[1]; },
      q => { q.line[1] = { ...q.line[1], k: 99 }; },
      q => { if (q.odd) q.odd.item = q.line[q.odd.at]; else q.gaps = q.line.map((_, i) => i).slice(1); },
      q => { const right = q.line[q.odd ? q.odd.at : q.gaps[0]]; q.tray = q.tray.map(t => (JSON.stringify(t) === JSON.stringify(right) ? { ...t, k: (t.k + 1) % 7 } : t)); },
    ];
    for (const [i, wreck] of breaks.entries()) {
      const q = copy(p);
      wreck(q);
      assert.throws(() => parade.verify(q, level), undefined, `level ${level}, break ${i}`);
    }
  }
});
