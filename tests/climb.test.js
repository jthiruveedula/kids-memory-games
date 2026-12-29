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
    assert.ok(base >= lo && reach >= hi && reach <= Math.min(g.top ?? 10, SPAN[size][1] + (size === 'teen' ? TOP_LEVEL - 10 : 4)), `${g.id} ${size}`);
    if (!climbs(size, g)) assert.equal(base, lo);
    else for (let n = 0; n < 4; n++) {
      const level = riseOf(base, n, 4, reach);
      assert.ok(level >= lo && level <= reach, `${g.id} ${size} round ${n}: ${level}`);
    }
  }
});

test('a set climbs then eases, and finished sets begin higher until the reach', () => {
  let state = blank('little');
  const reach = reachOf('little', game), seen = [];
  for (let set = 0; set < 12; set++) {
    const base = baseOf(state, game);
    seen.push(base);
    const levels = [0, 1, 2, 3].map(n => riseOf(base, n, 4, reach));
    const peak = Math.max(...levels);
    assert.deepEqual(levels.slice(0, 3), levels.slice(0, 3).sort((a, b) => a - b));
    assert.equal(levels[2], peak);
    assert.ok(levels[3] <= peak && levels[3] >= base);
    state = apply(state, { k: 'step', t: 1, g: game.id, v: Math.min(10, base + 1) });
  }
  assert.ok(seen[1] > seen[0]);
  assert.equal(riseOf(seen.at(-1), 2, 4, reach), reach);
  assert.equal(riseOf(seen.at(-1), 3, 4, reach), reach - 1);
});

test('a saved level survives a reload, and a damaged one is brought into range', () => {
  const snap = apply(blank('middle'), { k: 'step', t: 1, g: game.id, v: 5 });
  const again = cleanRecord(JSON.parse(JSON.stringify({ name: 'A', avatar: 'fox', snap, journal: [{ k: 'step', t: 2, g: game.id, v: 99 }] })));
  assert.equal(again.snap.games[game.id].at, 5);
  assert.equal(again.journal.length, 1);
  assert.ok(again.journal[0].v >= 0 && again.journal[0].v <= TOP_LEVEL);
});

test('the expert games go past ten for older children only', () => {
  for (const id of ['shells', 'crab', 'jam', 'road']) {
    const g = ALL.find(x => x.id === id);
    assert.equal(g.top, TOP_LEVEL, id);
    assert.equal(reachOf('teen', g), TOP_LEVEL, id);
    assert.ok(reachOf('middle', g) <= 9 && reachOf('little', g) <= 7, id);
    const state = { ...blank('teen'), games: { [id]: { rounds: 0, trips: 0, last: 0, at: TOP_LEVEL } } };
    assert.deepEqual([0, 1, 2, 3].map(n => riseOf(baseOf(state, g), n, 4, TOP_LEVEL)), [14, 15, 16, 15]);
  }
});
