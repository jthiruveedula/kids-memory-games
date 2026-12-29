import { test } from 'node:test';
import assert from 'node:assert/strict';
import drive, { legal, nextOf, nodesOf, solve } from '../js/games/drive.js';
import { seeded } from '../js/engine/random.js';

const rounds = (level, n = 60) => Array.from({ length: n }, (_, i) => drive.make(level, seeded(level * 1000 + i + 1)));

test('every road at every level can be driven home', () => {
  for (let level = 0; level <= 10; level++) for (const p of rounds(level)) {
    assert.equal(drive.verify(p, level), true);
    assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
    let node = p.start, got = 0, fuel = p.tank;
    for (const v of solve(p)) {
      assert.ok(legal(p, node, v), `level ${level}: against an arrow`);
      if (p.tank) assert.ok(fuel > 0, `level ${level}: ran dry`);
      node = v;
      fuel = v === p.start || p.pumps.includes(v) ? p.tank : fuel - 1;
      if (p.stops[got]?.at === v) got++;
    }
    assert.deepEqual([node, got], [p.home, p.stops.length]);
  }
});

test('the first road has no choices and later roads do', () => {
  for (const p of rounds(0)) for (const n of nodesOf(p)) assert.ok(p.edges.filter(e => e.includes(n)).length <= 2);
  for (let level = 1; level <= 10; level++) {
    for (const p of rounds(level)) assert.ok(nodesOf(p).some(n => p.edges.filter(e => e.includes(n)).length > 2), `level ${level}`);
  }
});

test('arrows and fuel change the way to go', () => {
  for (const level of [7, 8, 10]) for (const p of rounds(level, 30)) assert.ok(solve({ ...p, tank: 0 }).length > solve({ ...p, tank: 0, oneway: [] }).length);
  for (const level of [9, 10]) for (const p of rounds(level, 30)) assert.equal(solve({ ...p, pumps: [] }), null);
});

test('no one-way road leads anywhere there is no way back from', () => {
  for (const p of rounds(8, 30)) for (const n of nodesOf(p)) {
    assert.ok(nextOf(p, n).length, 'a trap');
    assert.ok(solve(p, { node: n }), 'home is still reachable');
  }
});
