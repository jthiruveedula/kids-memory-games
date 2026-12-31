import test from 'node:test';
import assert from 'node:assert/strict';
import game from '../js/games/town.js';
import { createSim } from '../js/road3d/sim.js';
import { createPilot } from '../js/road3d/autopilot.js';
import { NONE } from '../js/road3d/physics.js';
import { seeded } from '../js/engine/random.js';

const modeOf = level => (level === 0 ? 'auto' : level <= 4 ? 'guide' : 'free');

test('every level makes rounds that verify and survive JSON', () => {
  for (let level = 0; level <= 10; level++) {
    for (let seed = 1; seed <= 200; seed++) {
      const round = game.make(level, seeded(seed * 101 + level));
      assert.ok(game.verify(round, level), `level ${level} seed ${seed}`);
      assert.deepEqual(JSON.parse(JSON.stringify(round)), round);
    }
  }
});

// Drives with nothing but the controls a child has.
function run(level, seed, limit = 400) {
  const town = game.make(level, seeded(seed));
  const sim = createSim(town, { mode: modeOf(level) });
  const pilot = createPilot(sim);
  const seen = [];
  for (let t = 0; t < limit && !sim.done; t += 1 / 60) seen.push(...sim.step(1 / 60, pilot()));
  return { town, sim, seen };
}

for (const [level, seeds] of [[0, 8], [2, 5], [4, 5], [6, 3], [8, 3], [10, 3]]) {
  test(`level ${level}: a driver reaches every place`, () => {
    for (let seed = 1; seed <= seeds; seed++) {
      const { town, sim, seen } = run(level, seed * 7);
      assert.ok(sim.done, `seed ${seed} stuck with ${sim.left.length} left`);
      assert.equal(seen.filter(e => e.type === 'arrived').length, town.stops.length);
      assert.equal(seen.filter(e => e.type === 'done').length, 1);
    }
  });
}

test('holding only GO gets the youngest there', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const sim = createSim(game.make(0, seeded(seed)), { mode: 'auto' });
    for (let t = 0; t < 200 && !sim.done; t += 1 / 60) sim.step(1 / 60, { ...NONE, go: true });
    assert.ok(sim.done, `seed ${seed}`);
  }
});

test('mashing every control never breaks the car or leaves the town', () => {
  const rng = seeded(9);
  for (const level of [0, 3, 10]) {
    const town = game.make(level, seeded(level + 4));
    const sim = createSim(town, { mode: modeOf(level) });
    let held = NONE;
    for (let i = 0; i < 20000; i++) {
      if (i % 40 === 0) held = { steer: Math.floor(rng() * 3) - 1, go: rng() < 0.7, stop: rng() < 0.1, back: rng() < 0.1 };
      sim.step(1 / 60, held);
      assert.ok([sim.car.x, sim.car.z, sim.car.h, sim.car.v].every(Number.isFinite));
      assert.ok(sim.car.x > -20 && sim.car.x < town.cols * 36 + 20 && sim.car.z > -20 && sim.car.z < town.rows * 36 + 20, `${sim.car.x},${sim.car.z}`);
    }
  }
});
