import { test } from 'node:test';
import assert from 'node:assert/strict';
import road, { solve, solved, turn, route, ends, planFor, trail } from '../js/games/road.js';
import { seeded } from '../js/engine/random.js';

const build = (level, seed) => road.make(level, seeded(seed * 100 + level));
const key = p => JSON.stringify([p.tiles, p.cars, p.stops, p.fixed, p.water, p.flip]);
// Turn the pieces as the solver says and see that the goal is really reached.
function play(p) {
  const tiles = p.tiles.slice();
  for (const [i, need] of solve(p).flat()) {
    for (let n = 0; n < 4 && (tiles[i] & need) !== need; n++) {
      assert.ok(!p.fixed.includes(i), 'never turns a screwed piece');
      tiles[i] = turn(tiles[i]);
    }
  }
  return tiles;
}

test('every level and seed verifies, survives JSON and can be driven home', () => {
  for (let level = 0; level <= road.top; level++) {
    const seen = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const p = build(level, seed);
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
      assert.equal(road.verify(p, level), true);
      assert.equal(solved(p, p.tiles), false);
      const tiles = play(p);
      assert.equal(solved(p, tiles), true);
      ends(p).forEach((end, c) => {
        const way = route(p, tiles, c);
        assert.equal(way[0], end.from);
        assert.equal(way.at(-1), end.to);
        if (!c) for (const s of p.stops) assert.ok(way.includes(s.at));
      });
      seen.add(key(p));
    }
    assert.ok(seen.size >= (level < 3 ? 6 : 30), `level ${level}: ${seen.size} different rounds`);
  }
});

test('level 0 is a row of three with one straight piece to turn; level 1 has two', () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (const level of [0, 1]) {
      const p = build(level, seed);
      assert.deepEqual([p.w, p.h], [3, 1]);
      assert.ok(p.tiles.every(m => m === 5 || m === 10));
      assert.equal(p.tiles.filter(m => m === 5).length, level + 1);
    }
  }
});

test('any arrangement that joins up counts, not only the generated one', () => {
  const p = { w: 2, h: 1, flip: false, tiles: [15, 5], fixed: [], stops: [], cars: [{ from: 0, to: 0 }] };
  assert.equal(solved(p, p.tiles), false);
  assert.equal(solved(p, [15, 10]), true);
  assert.equal(solved(p, [11, 10]), true);
});

test('two cars whose roads are joined together are not solved', () => {
  const p = { w: 2, h: 2, flip: false, stops: [], cars: [{ from: 0, to: 0 }, { from: 1, to: 1 }] };
  assert.equal(solved(p, [10, 10, 10, 10]), true);
  assert.equal(solved(p, [14, 10, 11, 10]), false);
});

test('verify rejects broken puzzles', () => {
  const p = build(0, 1);
  assert.throws(() => road.verify({ ...p, tiles: [10, 10, 10] }, 0), /already solved/);
  assert.throws(() => road.verify({ ...p, tiles: [3, 5, 10] }, 0), /no way home/);
  assert.throws(() => road.verify({ ...p, tiles: [10, 5] }, 0), /size/);
  const s = build(7, 1);
  assert.throws(() => road.verify({ ...s, stops: [] }, 7), /stops/);
  assert.throws(() => road.verify({ ...s, fixed: [] }, 7), /screws/);
});

test('pictures are clean', () => {
  for (const markup of [road.art(), road.scene()]) {
    assert.match(markup, /^<svg /);
    assert.doesNotMatch(markup, /style=|undefined|NaN/);
  }
});

test('from level 11 the stops come in order, mud blocks, and each level needs more taps than the last', () => {
  assert.equal(road.top, 16);
  for (let level = 11; level <= road.top; level++) {
    const plan = planFor(level);
    assert.ok(plan.taps > (planFor(level - 1).taps ?? 0), `level ${level} floor`);
    for (let seed = 1; seed <= 20; seed++) {
      const p = build(level, seed);
      assert.equal(p.mud.length, plan.mud ?? 0);
      const way = route(p, play(p), 0), met = p.stops.map(s => way.indexOf(s.at));
      assert.ok(met.every((at, i) => at > (met[i - 1] ?? -1)), `level ${level} seed ${seed}: stops in turn`);
      assert.ok(way.every(i => !p.mud.includes(i)));
      assert.equal(trail(p, p.tiles, { cap: plan.taps - 1 }).path, null);
    }
  }
});

test('stops met out of turn do not count', () => {
  const p = { w: 3, h: 1, flip: false, ordered: true, mud: [], tiles: [10, 10, 10], fixed: [], cars: [{ from: 0, to: 0 }],
    stops: [{ at: 1, kind: 'shop' }, { at: 2, kind: 'pump' }] };
  assert.equal(solved(p, p.tiles), true);
  assert.equal(solved({ ...p, stops: [p.stops[1], p.stops[0]] }, p.tiles), false);
});

test('a new road is laid quickly', () => {
  for (let level = 11; level <= road.top; level++) {
    const from = performance.now();
    for (let seed = 1; seed <= 20; seed++) build(level, seed);
    assert.ok((performance.now() - from) / 20 < 150, `level ${level}`);
  }
});
