// Many seeds per level: every puzzle is valid, and the problem itself varies, not only its dressing.
// Used by variety.test.js and the variety-jam-*.test.js files, which share out jam's slow levels so they run side by side.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded, sample } from '../js/engine/random.js';
import { creatureKey } from '../js/creature.js';

const sorted = list => [...list].sort();
// What the child has to solve, with colours, friends, food and skies left out.
export const PROBLEM = {
  shells: p => [p.kind, sorted(p.cards.map(c => c.key))],
  frogs: p => [p.frogs.length, p.seq, p.backwards],
  fireflies: p => [p.size, p.path],
  magpie: p => [p.objects, p.taken],
  bridge: p => [p.gap, p.bond, sorted(p.planks)],
  crab: p => [p.cols, p.rows, p.start, p.home, p.shell, sorted(p.rocks), p.dir],
  bottles: p => p.word,
  moth: p => [p.span, p.axis, p.cells],
  park: p => [p.bays, p.riders, p.spots, p.swaps, p.asks, p.clues],
  wash: p => [p.steps, p.stations, p.hide, p.clues, p.cars],
  wheels: p => p.mode ? [p.mode, p.target, p.k, p.rel, p.kinds, p.shown, p.kind] : [p.count, p.tray],
  flag: p => [p.mode, p.kinds, p.pattern, p.examples, p.hung],
  basket: p => p.sum ?? [p.want, p.supply],
  picnic: p => p.piles,
  same: p => [p.type, p.target, p.choices],
  jam: p => [p.mode, p.cars.map(c => [c.x, c.y, c.d, c.h, c.len, c.lane, c.p])],
  garage: p => [p.cars, p.signs, p.phases, p.rule],
  parade: p => [p.line, p.gaps, p.odd],
  fix: p => p.hole ? [p.pic, p.hole, p.tray.map(t => t.p).sort()] : [p.pic, p.holes, p.tray],
  road: p => [p.tiles, p.cars, p.stops, p.fixed, p.water, p.flip],
  race: p => [p.lanes, p.rows, p.lane, p.target],
  bikes: p => [p.track, p.forks, p.stars],
  steps: p => p.seq ? [p.seq, p.gaps] : [p.tray, p.order],
  seek: p => [p.friends.map(creatureKey), p.target, p.clues],
  lanterns: p => [p.n, p.patch, p.given],
  lab: p => [p.kind, p.rounds],
  town: p => [p.stops, p.start, p.edges],
  parking: p => [p.kind, p.moves, p.things],
  workshop: p => [p.faults, p.options, p.paint, p.body, p.wheel, p.torque, p.bottles],
  site: p => p.steps,
};
// Fewest different problems in 200 seeds at levels 0, 1, 2 and then 3 upward. Low floors are
// where the age rules leave few problems: two frogs, one to three wheels, one against three.
const FLOOR = {
  picnic: [2, 4, 4, 30],
  wheels: [4, 8, 16],
};

export function variety(id, { from = 0, to } = {}) {
  const problem = PROBLEM[id];
  const levels = from || to != null ? ` (levels ${from} to ${to ?? 'top'})` : '';
  test(`${id}: 200 seeds per level verify and give different problems${levels}`, async () => {
    const game = (await import(`../js/games/${id}.js`)).default;
    for (let level = from; level <= (to ?? game.top ?? 9); level++) {
      const seen = new Set();
      for (let seed = 1; seed <= 200; seed++) {
        const rng = seeded(seed * 100 + level);
        const p = game.make(level, rng, (pool, n) => sample(rng, pool, n));
        assert.equal(game.verify(p, level), true);
        seen.add(JSON.stringify(problem(p)));
      }
      const floor = FLOOR[id]?.[Math.min(level, FLOOR[id].length - 1)] ?? (level < 3 ? 2 : 7);
      assert.ok(seen.size >= floor, `${id} level ${level}: ${seen.size} different problems`);
    }
  });
}
