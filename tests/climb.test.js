import assert from 'node:assert/strict';
import test from 'node:test';
import { apply, baseOf, blank, climbs, reachOf, riseOf, SPAN, spanOf, TOP_LEVEL } from '../js/engine/keeper.js';
import { cleanRecord } from '../js/engine/store.js';
import { GAMES, PLAYS } from '../js/games/index.js';

const ALL = [...GAMES, ...PLAYS];
const game = ALL.find(g => !g.free && (g.top ?? 10) === 10);

test('the youngest never climb, and nobody climbs past their reach', () => {
  for (const g of ALL) for (const size of Object.keys(SPAN)) {
    const [lo, hi] = spanOf(size, g);
    const state = { ...blank(size), games: { [g.id]: { rounds: 0, trips: 0, last: 0, at: 10 } } };
    const base = baseOf(state, g), reach = reachOf(size, g);
    assert.ok(base >= lo && reach >= hi && reach <= Math.min(g.top ?? 10, SPAN[size][1] + 4), `${g.id} ${size}`);
    if (!climbs(size, g)) assert.equal(base, lo);
    else for (let n = 0; n < 4; n++) {
      const level = riseOf(base, n, 4, reach);
      assert.ok(level >= lo && level <= reach, `${g.id} ${size} round ${n}: ${level}`);
    }
  }
});

test('rounds in a set never get easier, and finished sets begin higher until the reach', () => {
  let state = blank('little');
  const reach = reachOf('little', game), seen = [];
  for (let set = 0; set < 12; set++) {
    const base = baseOf(state, game);
    seen.push(base);
    const levels = [0, 1, 2, 3].map(n => riseOf(base, n, 4, reach));
    assert.deepEqual(levels, [...levels].sort((a, b) => a - b));
    state = apply(state, { k: 'step', t: 1, g: game.id, v: Math.min(10, base + 1) });
  }
  assert.ok(seen[1] > seen[0]);
  assert.equal(riseOf(seen.at(-1), 3, 4, reach), reach);
});

test('a saved level survives a reload, and a damaged one is brought into range', () => {
  const snap = apply(blank('middle'), { k: 'step', t: 1, g: game.id, v: 5 });
  const again = cleanRecord(JSON.parse(JSON.stringify({ name: 'A', avatar: 'fox', snap, journal: [{ k: 'step', t: 2, g: game.id, v: 99 }] })));
  assert.equal(again.snap.games[game.id].at, 5);
  assert.equal(again.journal.length, 1);
  assert.ok(again.journal[0].v >= 0 && again.journal[0].v <= TOP_LEVEL);
});
