import { test } from 'node:test';
import assert from 'node:assert/strict';
// The Building Site game (js/games/site.js).
import { seeded } from '../js/engine/random.js';
import { makeSite, verifySite } from '../js/road3d/site-jobs.js';
import { createSite, playThrough, tierOf, armPoints, CAP, CLEAR, HEAVY_REACH, ORDER, BLOCK, RING, underRing } from '../js/road3d/site-sim.js';
import { diggerRig, earthMesh, blockMesh, yardMesh, craneMast, craneJib } from '../js/road3d/site-art.js';
import { fitView } from '../js/road3d/site-view.js';
import { orbitCamera } from '../js/road3d/cameras.js';
import { lookAt, mul, perspective } from '../js/road3d/math.js';

const LEVELS = [...Array(11).keys()];
const DT = 1 / 60;
const run = (sim, input, seconds) => { for (let t = 0; t < seconds; t += DT) sim.step(DT, input); };
const dig = { level: 1, side: 1, steps: [{ kind: 'dig', scoops: 2, heap: 0 }, { kind: 'haul' }] };
const lift = (level, loads) => ({ level, side: 1, steps: [{ kind: 'lift', loads }] });

test('every level makes jobs that are pure data and can be finished', () => {
  for (const level of LEVELS) {
    for (let seed = 0; seed < 60; seed++) {
      const job = makeSite(level, seeded(seed));
      assert.deepEqual(JSON.parse(JSON.stringify(job)), job);
      assert.deepEqual(makeSite(level, seeded(seed)), job);
      assert.equal(verifySite(job, level), true);
    }
  }
});

test('the jobs finish for the smallest hands as well, at the screen step', () => {
  for (const level of [0, 1, 2, 3]) {
    for (let seed = 0; seed < 12; seed++) {
      const job = makeSite(level, seeded(seed));
      for (const baby of [false, true]) assert.ok(playThrough(job, { baby, dt: DT, limit: 30000 }).done, `level ${level} seed ${seed}`);
    }
  }
});

test('jobs grow from one machine to a planned build', () => {
  const kinds = level => Array.from({ length: 30 }, (_, seed) => makeSite(level, seeded(seed)).steps);
  for (const steps of kinds(0)) assert.equal(steps.length, 1);
  for (const steps of kinds(10)) assert.ok(steps.length >= 4 && steps[0].kind === 'plan' && steps[0].cards.length === 6);
  assert.deepEqual([tierOf(0, false), tierOf(3, false), tierOf(5, false), tierOf(8, false), tierOf(8, true)], ['one', 'two', 'arm', 'full', 'one']);
});

test('earth is never lost or made', () => {
  const sim = createSite(dig);
  for (let i = 0; i < 4000 && !sim.done; i++) {
    sim.step(0.05, sim.auto(0.05));
    assert.ok(Math.abs(sim.total()) < 1e-6, `drift ${sim.total()}`);
  }
  assert.ok(sim.done);
});

test('any muddle of levers can still be finished', () => {
  for (const level of [3, 5, 7, 10]) {
    for (let seed = 0; seed < 4; seed++) {
      const rng = seeded(seed + 100);
      const sim = createSite(makeSite(level, seeded(seed)));
      const keys = ['swing', 'boom', 'stick', 'bucket', 'hoist', 'trolley'];
      for (let burst = 0; burst < 120 && !sim.done; burst++) {
        const step = sim.current();
        if (step.kind === 'plan') { sim.choose(step.cards[burst % step.cards.length]); sim.answer(1 + (burst % 4)); continue; }
        const input = { go: rng() < 0.3, back: rng() < 0.2, tip: rng() < 0.3, grab: rng() < 0.05, work: false };
        for (const k of keys) input[k] = Math.floor(rng() * 3) - 1;
        run(sim, input, 0.5);
      }
      sim.pilot = null;
      for (let i = 0; i < 30000 && !sim.done; i++) {
        const step = sim.current();
        if (step.kind === 'plan') {
          if (step.ask && !sim.plan.answered) sim.answer(step.ask.hole / step.ask.holds);
          else sim.choose(ORDER.filter(c => step.cards.includes(c))[sim.plan.picked.length]);
        } else sim.step(0.05, sim.auto(0.05));
      }
      assert.ok(sim.done, `level ${level} seed ${seed} stuck at ${sim.current()?.kind}`);
    }
  }
});

test('a wrong card or count only asks again', () => {
  const sim = createSite(makeSite(10, seeded(1)));
  const step = sim.current();
  const order = ORDER.filter(c => step.cards.includes(c));
  assert.equal(sim.choose(order[1]), false);
  assert.equal(sim.answer(step.ask.hole / step.ask.holds + 1), false);
  assert.equal(sim.plan.picked.length, 0);
  assert.equal(sim.choose(order[0]), true);
});

test('a heavy block stays inside the ring and nothing is dropped from high up', () => {
  const sim = createSite(lift(8, [{ shape: 'cube', from: [0.5, 3], to: [-0.5, 3], level: 0, heavy: true }]));
  sim.crane.t = 0.5; sim.crane.r = 3;
  run(sim, { hoist: -1 }, 6);
  sim.step(DT, { grab: true });
  assert.equal(sim.crane.held, 0);
  run(sim, { trolley: 1 }, 6);
  assert.ok(sim.crane.r <= HEAVY_REACH + 1e-9);
  run(sim, { hoist: 1 }, 6);
  assert.ok(sim.crane.y >= CLEAR);
  sim.step(DT, { grab: true });
  assert.equal(sim.crane.held, 0, 'still held');
  assert.ok(sim.blocks[0].y >= CLEAR - BLOCK);
});

test('the arm is made of links that keep their length', () => {
  for (const a of [-0.1, 0.5, 1.1]) for (const b of [-2.2, -1.2, -0.6]) for (const q of [0, 1]) {
    const p = armPoints({ a, b, q });
    const len = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1]);
    assert.ok(Math.abs(len(p.boom, p.stick) - 3.2) < 1e-9);
    assert.ok(Math.abs(len(p.stick, p.hinge) - 2.4) < 1e-9);
    assert.ok(Math.abs(len(p.hinge, p.teeth) - 0.8) < 1e-9);
  }
  assert.ok(CAP > 0);
});

test('the meshes stay within the drawing budget', () => {
  const meshes = [...diggerRig().flatMap(p => [p.mesh, p.ram]), earthMesh(createSite(dig).h), yardMesh(1), craneMast(), craneJib(),
    ...['cube', 'drum', 'beam', 'roof'].map(s => blockMesh(s, true))].filter(Boolean);
  const triangles = meshes.reduce((n, m) => n + m.data.length / 11 / 3, 0);
  assert.ok(triangles > 0 && triangles < 60000, `${triangles}`);
  assert.ok(meshes.every(m => m.data.every(Number.isFinite)));
});

// A child who does only what the hint says: one short press of that lever, then looks again.
function byHint(sim, press, calls = 20000) {
  const levers = { left: ['swing', 1], right: ['swing', -1], out: ['stick', 1], in: ['stick', -1], scoop: ['bucket', 1], pour: ['bucket', -1] };
  for (let i = 0; i < calls && !sim.done; i++) {
    const step = sim.current();
    if (step.kind === 'plan') {
      if (step.ask && !sim.plan.answered) sim.answer(step.ask.hole / step.ask.holds);
      else sim.choose(ORDER.filter(c => step.cards.includes(c))[sim.plan.picked.length]);
      continue;
    }
    const name = sim.next();
    if (name === 'grab' || name === 'hook') { sim.step(DT, { [name]: true }); run(sim, {}, press); continue; }
    let input = { [name]: true };
    if (step.kind === 'lift' && (name === 'left' || name === 'right')) input = { swing: name === 'left' ? 1 : -1 };
    else if (name === 'up' || name === 'down') input = { [step.kind === 'lift' ? 'hoist' : 'boom']: name === 'up' ? 1 : -1 };
    else if (step.kind === 'lift' && (name === 'out' || name === 'in')) input = { trolley: name === 'out' ? 1 : -1 };
    else if (levers[name]) input = { [levers[name][0]]: levers[name][1] };
    run(sim, input, press);
  }
  return sim.done;
}

test('doing what the hint says finishes every job, with short presses or single steps', () => {
  for (const level of LEVELS) {
    for (let seed = 0; seed < 12; seed++) {
      for (const [press, calm] of [[0.15, false], [0.15, true], [DT, false]]) {
        const sim = createSite(makeSite(level, seeded(seed)), { calm });
        assert.ok(byHint(sim, press), `level ${level} seed ${seed} press ${press.toFixed(2)} calm ${calm}: stuck at ${sim.current()?.kind}`);
      }
    }
  }
});

test('a dig ends as soon as the truck is full, even with earth still in the bucket', () => {
  const sim = createSite({ ...dig, level: 5 });
  Object.assign(sim.arm, { swing: Math.PI / 2, a: 0.9, b: -1.35, q: 0.1, load: CAP });
  sim.truck.load = sim.truck.need - 0.1;
  run(sim, {}, 0.2);
  assert.equal(sim.current().kind, 'haul');
  assert.equal(sim.arm.load, 0);
});

test('the camera keeps every wanted point in view', () => {
  const points = [[-3, 0, -2], [4, 0, 9], [0, 7, 1], [2, 1, 12]];
  for (const aspect of [0.7, 1, 2]) {
    const view = fitView(points, { yaw: 2.4, pitch: 0.8, fov: 0.75, aspect, head: 0.12 });
    const cam = orbitCamera(view);
    const m = mul(perspective(view.fov, aspect, 0.2, 400), lookAt(cam.eye, cam.target, cam.up));
    for (const [x, y, z] of points) {
      const clip = i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i];
      assert.ok(Math.abs(clip(0) / clip(3)) <= 0.95 && clip(1) / clip(3) <= 0.95 - 0.23 && clip(1) / clip(3) >= -0.95, `aspect ${aspect}`);
    }
  }
});

test('the crane takes a block as soon as the drawn ring touches it', () => {
  const b = { shape: 'drum', t: 0, r: 4 };
  const at = gap => ({ t: Math.asin((0.55 + gap) / 4), r: 4 });
  assert.ok(underRing(at(RING - 0.1), b), 'ring overlaps the drum');
  assert.ok(!underRing(at(RING + 0.25), b), 'ring is clear of the drum');
});
