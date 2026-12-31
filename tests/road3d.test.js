import test from 'node:test';
import assert from 'node:assert/strict';
import { apply, chain, move, rotY, lookAt, perspective } from '../js/road3d/math.js';
import { CAR, TIGHT, TRUCK, NONE, newCar, stepCar, steerLimit, footprint, touching } from '../js/road3d/physics.js';
import { buildNet, route, allowed, turnKind } from '../js/road3d/net.js';
import { CYCLE, lights } from '../js/road3d/rules.js';
import { makeTown, streets, isStreet, sound } from '../js/road3d/town.js';
import { carMesh, BODY_NAMES } from '../js/road3d/car-model.js';
import { buildWorld } from '../js/road3d/world.js';
import { chaseCamera, driverCamera, topCamera, orbitCamera } from '../js/road3d/cameras.js';
import { ray, onPlane, project, pick } from '../js/road3d/pick.js';
import { pose, carRig, truckRig, drivePose } from '../js/road3d/rig.js';
import { seeded } from '../js/engine/random.js';

const DT = 1 / 60;
const drive = (car, controls, seconds, opts) => {
  for (let i = 0; i < seconds / DT; i++) car = stepCar(car, controls, DT, opts);
  return car;
};
const go = { ...NONE, go: true };

test('matrices move and turn points', () => {
  const p = apply(chain(move(1, 2, 3), rotY(Math.PI / 2)), [0, 0, 1]);
  [2, 2, 3].forEach((v, i) => assert.ok(Math.abs(p[i] - v) < 1e-9));
  assert.ok([...lookAt([0, 1, 0], [0, 1, 5]), ...perspective(1, 1.5, 0.5, 100)].every(Number.isFinite));
});

test('the car gathers speed gently, tops out low and stops', () => {
  const early = drive(newCar(), go, 0.5);
  assert.ok(early.v > 0 && early.v < CAR.maxSpeed / 2);
  const fast = drive(newCar(), go, 30);
  assert.ok(fast.v <= CAR.maxSpeed + 1e-6 && fast.v > CAR.maxSpeed * 0.8);
  const stopped = drive(fast, { ...NONE, stop: true }, 6);
  assert.equal(Math.abs(stopped.v) < 0.01, true);
  assert.ok(stopped.z - fast.z < 30, 'stops within 30 m');
});

test('full lock turns in a circle that fits a junction, wider when fast', () => {
  const radius = speed => CAR.wheelbase / Math.tan(steerLimit(speed));
  assert.ok(radius(1) < 5, `${radius(1)}`);
  assert.ok(radius(CAR.maxSpeed) > radius(1));
  let car = drive(newCar(), { ...go, steer: 1 }, 2, { cap: 3 });
  const start = car.h;
  car = drive(car, { ...go, steer: 1 }, 2, { cap: 3 });
  assert.notEqual(car.h, start);
});

test('long random input never breaks the numbers', () => {
  const rng = seeded(5);
  let car = newCar();
  for (let i = 0; i < 100000; i++) {
    const controls = { steer: rng() * 4 - 2, go: rng() < 0.5, stop: rng() < 0.2, back: rng() < 0.2 };
    car = stepCar(car, controls, rng() * 0.05, { calm: i % 2 === 0 });
    assert.ok([car.x, car.z, car.h, car.v, car.steer, car.roll, car.pitch].every(Number.isFinite));
    assert.ok(Math.abs(car.v) <= CAR.maxSpeed + 1e-6);
  }
});

test('lights are never green both ways', () => {
  for (let id = 0; id < 12; id++) {
    for (let t = 0; t < CYCLE * 2; t += 0.25) {
      const { ns, ew } = lights(id, t);
      assert.ok(ns === 'red' || ew === 'red', `${id} at ${t}: ${ns} ${ew}`);
    }
  }
});

test('every street of every town leads to every other', () => {
  for (let level = 0; level <= 10; level++) {
    for (let seed = 1; seed <= 30; seed++) {
      const town = makeTown(level, seeded(seed * 17 + level));
      const net = buildNet(town);
      assert.ok(sound(net), `level ${level} seed ${seed}`);
      const all = streets(net);
      const [from, to] = all[seed % all.length];
      // A place may be reached from either end, so each street has to be reachable one way or the other.
      for (const e of net.edges) {
        const path = route(net, from, to, (x, y) => isStreet(x, y, e));
        assert.ok(path, `level ${level} seed ${seed}: no way to ${e.a},${e.b}`);
        for (let i = 2; i < path.length; i++) {
          assert.ok(allowed(net, path[i - 1], path[i]));
          assert.notEqual(turnKind(net, path[i - 2], path[i - 1], path[i]), 'back');
        }
      }
    }
  }
});

test('the four cars and the town build into finite meshes', () => {
  for (const name of BODY_NAMES) {
    const mesh = carMesh(name);
    const data = mesh.array();
    assert.ok(data.length > 1000 && data.every(Number.isFinite), name);
  }
  const world = buildWorld(makeTown(8, seeded(3)));
  assert.ok(world.chunks.length > 0);
});

test('a tighter car turns in less room, reverses slowly and stops at things', () => {
  assert.ok(CAR.wheelbase / Math.tan(steerLimit(1, { ...CAR, ...TIGHT })) < CAR.wheelbase / Math.tan(steerLimit(1)));
  const back = drive(newCar(), { ...NONE, back: true }, 8, { spec: TIGHT });
  assert.ok(back.v < 0 && back.v >= -TIGHT.reverse - 1e-9);
  assert.ok(drive(newCar(), go, 20, { spec: TRUCK }).v <= TRUCK.maxSpeed + 1e-9);
  const me = footprint(newCar(0, 0, 0));
  assert.ok(touching(me, footprint({ x: 0, z: 3, h: 1 })));
  assert.ok(!touching(me, footprint({ x: 2, z: 0, h: 0 })));
});

test('cameras look where they say and a finger picks what it sees', () => {
  const size = [400, 300];
  for (const camera of [chaseCamera().at(newCar(5, 5, 1), 0.1, 4 / 3), driverCamera(newCar(), [0.4, 1.2, 0], 4 / 3), topCamera({ x: 3, z: 4, aspect: 4 / 3 }), orbitCamera({ yaw: 2 })]) {
    const middle = project(camera, camera.target, ...size);
    assert.ok(Math.abs(middle.x - 200) < 1e-6 && Math.abs(middle.y - 150) < 1e-6);
  }
  const camera = topCamera({ span: 20, aspect: 4 / 3 });
  const spot = project(camera, [4, 0, -3], ...size);
  assert.ok(spot.x > 200 && spot.y < 150, 'east is right and north is up');
  const hit = onPlane(ray(camera, spot.x, spot.y, ...size));
  assert.ok(Math.hypot(hit[0] - 4, hit[2] + 3) < 1e-6);
  const nut = { at: [4, 0, -3], r: 0.05 }, far = { at: [-4, 0, 3], r: 1 };
  assert.equal(pick(camera, [far, nut], spot.x + 20, spot.y, ...size), nut);
  assert.equal(pick(camera, [far, nut], spot.x + 30, spot.y, ...size), null);
});

test('parts of a rig follow their parents', () => {
  const parts = carRig();
  const placed = pose(parts, move(1, 0, 2), drivePose({ ...newCar(), steer: 0.3 }));
  assert.equal(placed.length, 5);
  assert.equal(pose(parts, undefined, { wheelFL: { hidden: true } }).length, 4);
  const truck = truckRig();
  const flat = pose(truck).find(p => p.name === 'load').model, up = pose(truck, undefined, { bed: { rx: -0.7 } }).find(p => p.name === 'load').model;
  assert.ok(up[13] > flat[13], 'the load rises as the bed tips');
  assert.equal(pose(truck, undefined, { chassis: { hidden: true } }).filter(p => p.name === 'load').length, 0);
});
