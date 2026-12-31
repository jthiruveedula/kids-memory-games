import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import mirrors, { LEVELS, trace, solved, solve } from '../js/games/mirrors.js';
import { seeded } from '../js/engine/random.js';

const make = (level, seed) => mirrors.make(level, seeded(seed * 100 + level));
const start = p => p.mirrors.map(m => m.s);
const turnsNeeded = p => solve(p, start(p)).filter((t, i) => t !== p.mirrors[i].s).length;

test('every level: solvable, not solved at the start, and varied, over many seeds', () => {
  assert.equal(mirrors.top, LEVELS.length);
  for (let level = 1; level <= mirrors.top; level++) {
    const seen = new Set();
    for (let seed = 0; seed < 60; seed++) {
      const p = make(level, seed);
      assert.equal(mirrors.verify(p, level), true);
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
      assert.ok(solved(p, p.answer), `level ${level} seed ${seed}`);
      assert.ok(!solved(p, start(p)), `level ${level} seed ${seed} starts solved`);
      assert.ok(turnsNeeded(p) >= LEVELS[level - 1][7], `level ${level} seed ${seed} too easy`);
      seen.add(JSON.stringify([p.source, p.mirrors, p.stars]));
    }
    assert.ok(seen.size >= 30, `level ${level}: ${seen.size} different`);
  }
});

test('turning the mirrors the solver names finishes the round', () => {
  for (const level of [1, 5, 10, 12, 16]) {
    const p = make(level, 3), now = start(p);
    const goal = solve(p, now);
    goal.forEach((t, i) => { now[i] = t; });
    assert.ok(solved(p, now));
  }
});

test('light bends the right way, splits, takes a colour and stops at rocks', () => {
  const sky = {
    n: 4, source: { x: 0, y: 3, d: 0 },
    mirrors: [{ x: 1, y: 3, s: 0 }, { x: 1, y: 1, s: 0, split: true }],
    stars: [{ x: 1, y: 0 }, { x: 3, y: 1, c: 'rose' }],
    filters: [{ x: 2, y: 1, c: 'rose' }], rocks: [{ x: 3, y: 3 }],
  };
  const both = trace(sky, [0, 0]);
  assert.deepEqual([...both.lit].sort(), [0, 1]);
  assert.deepEqual([...both.touched].sort(), [0, 1]);
  assert.equal(trace(sky, [1, 0]).lit.size, 0);
  // the splitter the other way still lets light straight on, but loses the crystal
  assert.deepEqual([...trace(sky, [0, 1]).lit], [0]);
  // a coloured star ignores plain light
  assert.deepEqual([...trace({ ...sky, filters: [] }, [0, 0]).lit], [0]);
});

test('a ring of splitting mirrors still ends', () => {
  const ring = {
    n: 3, source: { x: 0, y: 0, d: 0 }, stars: [], rocks: [], filters: [],
    mirrors: [[1, 0, 1], [2, 0, 0], [2, 2, 1], [1, 2, 0]].map(([x, y, s]) => ({ x, y, s, split: true })),
  };
  assert.ok(trace(ring, [1, 0, 1, 0]).lines.length < 40);
});

test('splitters and colours arrive at the top levels only', () => {
  for (let level = 1; level <= mirrors.top; level++) {
    const p = make(level, 1);
    assert.equal(p.mirrors.some(m => m.split), [11, 12, 14, 15, 16].includes(level), `level ${level}`);
    assert.equal(p.filters.length > 0, level >= 13, `level ${level}`);
    if (level > 1) assert.ok(p.n >= make(level - 1, 1).n);
  }
});

test('levels outside the range are held inside it', () => {
  assert.equal(mirrors.verify(make(0, 1), 1), true);
  assert.equal(mirrors.verify(make(99, 1), 16), true);
});

test('verify rejects wrong answers and broken skies', () => {
  const p = make(8, 1), c = make(15, 2);
  const bad = (puzzle, level, why) => assert.throws(() => mirrors.verify(puzzle, level), why ?? /mirrors:/);
  // the start position given as the answer
  bad({ ...p, answer: start(p) }, 8, /asleep/);
  // a board already solved
  bad({ ...p, mirrors: p.mirrors.map((m, i) => ({ ...m, s: p.answer[i] })) }, 8, /turns needed/);
  bad({ ...p, answer: p.answer.slice(1) }, 8);
  bad({ ...p, answer: p.answer.map(() => 2) }, 8);
  bad({ ...p, mirrors: p.mirrors.slice(1), answer: p.answer.slice(1) }, 8);
  bad({ ...p, stars: [p.mirrors[0], ...p.stars.slice(1)] }, 8, /overlap/);
  bad({ ...p, rocks: [{ x: 9, y: 0 }, ...p.rocks.slice(1)] }, 8, /overlap/);
  bad({ ...p, source: { x: 2, y: 2, d: 0 } }, 8);
  bad({ ...p, source: { ...p.source, d: 7 } }, 8, /nowhere/);
  bad(p, 3);
  bad(undefined, 3);
  bad({ ...c, filters: c.filters.map(f => ({ ...f, c: 'rose' })) }, 15);
  bad({ ...c, stars: c.stars.map(({ x, y }) => ({ x, y })) }, 15, /no star/);
});

test('making a round is quick', () => {
  const from = performance.now();
  for (const level of [6, 10, 12, 16]) for (let seed = 0; seed < 12; seed++) make(level, seed + 500);
  assert.ok((performance.now() - from) / 48 < 150);
});

test('the styles use tokens only and animate only opacity and transform', () => {
  const css = readFileSync(new URL('../css/games/mirrors.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\b(rgb|hsl|oklch)\(|italic|transition:\s*all|font-family|cubic-bezier/i);
  assert.match(css, /prefers-reduced-motion: reduce/);
});
