import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../js/engine/random.js';
import {
  LEVELS, MIN, MAX, FLUIDS, SYSTEMS, TORQUES, starOrder, makeJob, checkJob, stepsFor, startState, act, pour, turnTorque, solve,
} from '../js/road3d/workshop-jobs.js';
import * as shop from '../js/road3d/workshop-shop.js';

const jobs = level => Array.from({ length: 150 }, (_, i) => makeJob(level, seeded(i * 31 + level + 1)));
// Play correctly until the next step is one that `match` accepts.
function upTo(p, match) {
  const steps = stepsFor(p);
  let s = startState(p);
  while (s.step < steps.length && !match(steps[s.step])) {
    const now = steps[s.step];
    const id = now.ids.find(x => !s.done.includes(x));
    if (now.kind === 'pour') s = pour(s, now.fluid, 1);
    if (now.kind === 'torque') s = turnTorque(s, p.torque - s.torque);
    s = act(p, s, id, steps).state;
  }
  return { s, steps, now: steps[s.step] };
}

test('there are eleven levels and every job at each can be finished', () => {
  assert.equal(LEVELS.length, 11);
  for (let level = 0; level <= 10; level++) {
    for (const p of jobs(level)) {
      assert.equal(checkJob(p, level), true);
      assert.deepEqual(JSON.parse(JSON.stringify(p)), p);
      const end = solve(p);
      assert.equal(end.step, stepsFor(p).length);
    }
  }
});

test('the same seed gives the same job, and jobs differ', () => {
  for (let level = 0; level <= 10; level++) {
    assert.deepEqual(makeJob(level, seeded(5)), makeJob(level, seeded(5)));
    assert.ok(new Set(jobs(level).map(p => JSON.stringify(p))).size >= 20, `level ${level}`);
  }
});

test('a tampered job is refused', () => {
  const p = makeJob(9, seeded(3));
  assert.throws(() => checkJob(p, 8));
  assert.throws(() => checkJob({ ...p, nuts: 4 }, 9));
  assert.throws(() => checkJob({ ...p, torque: 0 }, 9));
  assert.throws(() => checkJob({ ...p, faults: ['washer'] }, 9));
  assert.throws(() => checkJob({ ...p, options: p.options.filter(o => !p.faults.includes(o)) }, 9));
});

test('the wheel comes off in the real order of work', () => {
  const p = { ...makeJob(9, seeded(1)), faults: ['tyre'] };
  const order = stepsFor(p).filter(s => s.kind !== 'find').map(s => s.ids[0].split(':')[0]);
  assert.deepEqual(order, ['chock', 'loosen', 'up', 'off', 'wheel-off', 'wheel-on', 'on', 'touch', 'torque', 'tight', 'down']);
});

test('a step out of turn changes nothing', () => {
  const p = makeJob(3, seeded(2));
  const s = startState(p);
  assert.equal(act(p, s, 'up').ok, false);
  assert.equal(act(p, s, 'wheel-off').state, s);
});

test('nuts are tightened across, like a star', () => {
  assert.deepEqual(starOrder(5), [0, 2, 4, 1, 3]);
  assert.deepEqual(starOrder(4), [0, 2, 1, 3]);
  const p = { ...makeJob(5, seeded(4)), faults: ['tyre'], options: [] };
  const { s, steps, now } = upTo(p, x => x.ids[0].startsWith('tight'));
  assert.deepEqual(now.ids, starOrder(5).map(i => `tight:${i}`));
  assert.equal(act(p, s, now.ids[1], steps).ok, false);
  assert.equal(act(p, s, now.ids[0], steps).ok, true);
});

test('black clamp comes off first and red goes on first', () => {
  const p = { ...makeJob(6, seeded(4)), faults: ['battery'] };
  p.options = ['battery', 'oil', 'tyre'];
  for (const [verb, first, second] of [['clamp-off', 'neg', 'pos'], ['clamp-on', 'pos', 'neg']]) {
    const { s, steps } = upTo(p, x => x.ids[0].startsWith(verb));
    assert.equal(act(p, s, `${verb}:${second}`, steps).ok, false);
    assert.equal(act(p, s, `${verb}:${first}`, steps).ok, true);
  }
});

test('pouring must reach MIN and can never pass MAX', () => {
  for (const f of FLUIDS) {
    const p = { ...makeJob(4, seeded(1)), faults: [f] };
    const { s, steps, now } = upTo(p, x => x.kind === 'pour');
    assert.equal(act(p, s, now.ids[0], steps).ok, false);
    assert.equal(pour(s, f, 9).level[f], MAX);
    assert.equal(pour(s, f, -9).level[f], s.level[f]);
    assert.equal(act(p, pour(s, f, MIN - s.level[f]), now.ids[0], steps).ok, true);
  }
});

test('the torque wrench must match the handbook', () => {
  const p = { ...makeJob(9, seeded(1)), faults: ['tyre'] };
  const { s, steps } = upTo(p, x => x.kind === 'torque');
  assert.ok(TORQUES.includes(p.torque));
  assert.equal(act(p, s, 'torque:set', steps).ok, false);
  assert.equal(act(p, turnTorque(s, p.torque - s.torque), 'torque:set', steps).ok, true);
});

test('the two-year-old job is short, wordless steps of one kind of thing', () => {
  for (const p of jobs(0)) {
    assert.equal(p.options.length, 0);
    assert.equal(p.nuts, 0);
    assert.ok(stepsFor(p).length <= 4);
    assert.ok(stepsFor(p).every(s => s.kind === 'press'));
  }
});

test('words shown are short and every system has a clue', () => {
  for (let level = 0; level <= 10; level++) for (const p of jobs(level)) for (const s of stepsFor(p)) assert.ok(s.say.length <= 60, s.say);
  for (const s of Object.values(SYSTEMS)) assert.ok(s.name && s.clue && s.bad && s.good);
});

test('every part is a whole mesh of a sensible size', () => {
  let total = 0;
  for (const [name, fn] of Object.entries(shop)) {
    if (typeof fn !== 'function') continue;
    const args = { bottle: ['oil'], fluidCap: [[1, 0, 0]], stream: [[1, 0, 0]], nut: [], pad: [0.05], battery: [false], clamp: [true] };
    const data = fn(...(args[name] ?? [])).array();
    assert.ok(data.length > 0 && data.length % 33 === 0, name);
    assert.ok(data.every(Number.isFinite), name);
    total += data.length / 33;
  }
  assert.ok(total < 20000, `${total} triangles`);
});
