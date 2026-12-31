import test from 'node:test';
import assert from 'node:assert/strict';
import parking from '../js/games/parking.js';
import { BODY, KINDS, createDrive, createCoach, startsBehind, wayIn, parked, blocker, wheelTracks } from '../js/road3d/parking-lot.js';
import { chaseCamera } from '../js/road3d/cameras.js';
import { apply, lookAt } from '../js/road3d/math.js';
import { seeded } from '../js/engine/random.js';

const LEVELS = Array.from({ length: 11 }, (_, level) => level);
const round = (level, seed) => parking.make(level, seeded(seed));
const DT = 1 / 60;

test('every level makes rounds that pass, survive JSON and repeat from the same seed', () => {
  for (const level of LEVELS) {
    for (let seed = 1; seed <= 200; seed++) {
      const one = round(level, seed);
      assert.equal(parking.verify(one, level), true, `level ${level} seed ${seed}`);
      assert.deepEqual(JSON.parse(JSON.stringify(one)), one);
      assert.ok(KINDS[level].includes(one.kind));
    }
    assert.deepEqual(round(level, 7), round(level, 7));
  }
});

test('levels grow: forward first, then backing, slanted and by the kerb, with finer steering', () => {
  assert.deepEqual(KINDS[0], ['forward']);
  assert.ok(KINDS[5].includes('reverse') && KINDS[7].includes('angle') && KINDS[9].includes('parallel'));
  assert.equal(round(1, 3).max, 1);
  assert.equal(round(8, 3).max, 2);
});

test('rounds are not all alike', () => {
  for (const level of LEVELS) {
    const seen = new Set(Array.from({ length: 40 }, (_, i) => JSON.stringify(round(level, i + 1))));
    assert.ok(seen.size > 8, `level ${level}: ${seen.size}`);
  }
});

// Drive with nothing but what a child has: the wheel buttons and the two pedals.
function pilot(one) {
  const drive = createDrive(one);
  for (const move of one.moves) {
    while (drive.n !== move.n) drive.turn(Math.sign(move.n - drive.n));
    const dir = Math.sign(move.s);
    const input = { go: dir > 0, back: dir < 0 };
    let gone = 0, { x, z } = drive.car;
    for (let i = 0; i < 2000 && gone < Math.abs(move.s); i++) {
      // Let go in time: the car rolls on a little.
      const coast = Math.abs(drive.car.v) * 0.12;
      const pedals = gone + coast < Math.abs(move.s) ? input : { go: false, back: false };
      assert.deepEqual(drive.step(DT, pedals), [], `level ${one.level} ${one.kind}: bumped`);
      gone += Math.hypot(drive.car.x - x, drive.car.z - z);
      ({ x, z } = drive.car);
      if (!pedals.go && !pedals.back && Math.abs(drive.car.v) < 0.01) break;
    }
    for (let i = 0; i < 120; i++) drive.step(DT, { go: false, back: false });
  }
  return drive;
}

test('every round can be finished with the on-screen controls', () => {
  for (const level of LEVELS) {
    for (let seed = 1; seed <= 60; seed++) {
      const one = round(level, seed);
      const drive = pilot(one);
      assert.ok(parked(drive.car, one), `level ${level} seed ${seed} ${one.kind}: ${JSON.stringify(drive.car)} bay ${JSON.stringify(one.bay)}`);
    }
  }
});

test('the youngest only hold GO and the car parks itself', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const one = round(0, seed);
    const drive = createDrive(one, { auto: true });
    for (let i = 0; i < 3000 && !drive.done; i++) assert.deepEqual(drive.step(DT, { go: true, back: false }), []);
    for (let i = 0; i < 60; i++) drive.step(DT, { go: false, back: false });
    assert.ok(parked(drive.car, one), `seed ${seed}`);
  }
});

test('wild driving only ever stops the car: never inside anything, never stuck for good', () => {
  for (const level of LEVELS.slice(1)) {
    for (let seed = 1; seed <= 6; seed++) {
      const one = round(level, seed);
      const drive = createDrive(one);
      const rng = seeded(seed * 31 + level);
      let input = { go: false, back: false };
      for (let i = 0; i < 3000; i++) {
        if (i % 40 === 0) {
          drive.turn(rng() < 0.5 ? -1 : 1);
          const r = rng();
          input = { go: r < 0.45, back: r > 0.55 };
        }
        drive.step(DT, input);
        assert.equal(blocker(drive.car, one.things, 0), null, `level ${level} seed ${seed} frame ${i}`);
        assert.ok(drive.car.x > one.bounds.x0 - BODY.length && drive.car.x < one.bounds.x1 + BODY.length);
        assert.ok(drive.car.z > one.bounds.z0 - BODY.length && drive.car.z < one.bounds.z1 + BODY.length);
      }
      drive.reset();
      assert.deepEqual([drive.car.x, drive.car.z, drive.car.h], [one.start.x, one.start.z, one.start.h]);
    }
  }
});

test('the wheel lines follow the way the wheel is turned', () => {
  const [a] = wheelTracks(0, 1);
  assert.ok(Math.abs(a.at(-1)[0] - a[0][0]) < 1e-9, 'straight ahead stays straight');
  const [right] = wheelTracks(0.5, 1);
  assert.ok(right.at(-1)[0] < right[0][0], 'right lock curves to the car right');
});

test('a spoiled round is refused', () => {
  const good = round(8, 4);
  for (const spoil of [r => { r.moves = []; }, r => { r.bay.x += 9; }, r => { r.kind = 'forward'; }]) {
    const bad = structuredClone(good);
    spoil(bad);
    assert.throws(() => parking.verify(bad, 8));
  }
});

// A child who does just what is pointed at, and lets go `late` seconds after it stops being right.
function follower(one, late) {
  const drive = createDrive(one), coach = createCoach(one, drive);
  coach.helping = true;
  let bumps = 0, restarts = 0;
  const run = input => {
    const events = drive.step(DT, input);
    if (events.length) { bumps++; coach.bumped(); }
  };
  const rest = () => { coach.rest(); for (let i = 0; i < 90; i++) run({ go: false, back: false }); };
  for (let turns = 0; turns < 400; turns++) {
    const next = coach.next();
    if (next === 'stop') return { done: true, bumps, restarts };
    if (next === 'left' || next === 'right') { drive.turn(next === 'left' ? -1 : 1); continue; }
    if (next === 'again') { drive.reset(); coach.reset(); restarts++; continue; }
    const input = { go: next === 'go', back: next === 'back' };
    for (let i = 0, over = 0; i < 1800 && over < late; i++) {
      if (coach.halt(input.go ? 1 : -1)) { drive.car.v = 0; break; }
      run(input);
      if (over > 0 || coach.next() !== next || Math.abs(drive.car.v) < 0.01) over += DT;
    }
    rest();
  }
  return { done: false, bumps, restarts };
}

test('a child who follows the hint and lets go late still finishes every round', () => {
  for (const late of [0.02, 0.25, 0.5, 1]) {
    for (const level of LEVELS.slice(1)) {
      for (let seed = 1; seed <= 40; seed++) {
        const got = follower(round(level, seed), late);
        assert.ok(got.done, `level ${level} seed ${seed} late ${late}: ${JSON.stringify(got)}`);
      }
    }
  }
});

test('after a bump the hint never points back into it, and a second one offers the start again', () => {
  const one = round(3, 1), drive = createDrive(one), coach = createCoach(one, drive);
  drive.dir = 1;
  coach.bumped();
  assert.equal(coach.next(), 'back');
  coach.bumped();
  assert.equal(coach.next(), 'again');
});

test('once in, the answer is to stop; rolled a little past, it is the other pedal', () => {
  for (const level of LEVELS.slice(1)) {
    const one = round(level, 2), drive = createDrive(one), coach = createCoach(one, drive);
    const end = wayIn(one, 0.25).at(-1);
    Object.assign(drive.car, { x: end.x, z: end.z, h: end.h });
    assert.equal(coach.next(), 'stop');
    for (let on = 0.1; parked(drive.car, one) || on < 1; on += 0.1) Object.assign(drive.car, { x: end.x + Math.sin(end.h) * end.dir * on, z: end.z + Math.cos(end.h) * end.dir * on });
    assert.equal(coach.next(), end.dir > 0 ? 'back' : 'go', `level ${level}`);
  }
});

test('from behind the car, the bay is in view and clear of the tools when the round starts', () => {
  // Stage width and height, and the room the tool column takes.
  const screens = [[312, 330], [367, 420], [500, 340], [760, 800], [1000, 560]];
  for (const level of LEVELS) {
    for (let seed = 1; seed <= 100; seed++) {
      const one = round(level, seed);
      if (!startsBehind(one)) continue;
      for (const [w, h] of screens) {
        const car = createDrive(one).car;
        const camera = chaseCamera({ back: 8, high: 4.6, ahead: 2 }).at(car, DT, w / h);
        const p = apply(lookAt(camera.eye, camera.target, camera.up), [one.bay.x, 0, one.bay.z]);
        const d = -p[2], f = 1 / Math.tan(camera.fov / 2), x = p[0] * f / (w / h), y = p[1] * f;
        const px = (x / d + 1) / 2 * w, py = (1 - y / d) / 2 * h;
        assert.ok(d > 0 && px > 24 && px < w - 72 && py > 0 && py < h, `level ${level} seed ${seed} ${w}x${h}: ${px.toFixed(0)},${py.toFixed(0)}`);
      }
    }
  }
});
