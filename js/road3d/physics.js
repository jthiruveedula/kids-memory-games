// How a car moves: a bicycle model with weight. Pure.
// Controls are what a child can press: steer -1 (left) to 1 (right), go, stop and back.
import { clamp, towards, wrap, ease } from './math.js';

export const CAR = Object.freeze({
  wheelbase: 2.6, length: 4.1, width: 1.8,
  maxSteer: 0.6, steerRate: 1.9, centreRate: 2.8,
  accel: 2.4, brake: 5.5, coast: 1.5, jerk: 9, reverse: 2.2, maxSpeed: 7.5,
});
export const NONE = Object.freeze({ steer: 0, go: false, stop: false, back: false });

export const newCar = (x = 0, z = 0, h = 0) => ({ x, z, h, v: 0, a: 0, steer: 0, roll: 0, pitch: 0, spin: 0, braking: false });

// Other ways of driving, given to stepCar as `spec`. Only what differs from CAR.
export const TIGHT = Object.freeze({ maxSteer: 0.72, steerRate: 1.6, accel: 1.6, maxSpeed: 3, reverse: 1.8 }); // parking
export const TRUCK = Object.freeze({ wheelbase: 3.6, length: 6, width: 2.3, accel: 1.4, brake: 4, maxSpeed: 5, reverse: 1.6 });

// Less lock the faster it goes, so it never darts.
export const steerLimit = (v, spec = CAR) => spec.maxSteer / (1 + (v / 8) ** 2 * 0.7);

// The corners of a car (or of any { x, z, h } box of a given size), for stopping gently at things.
export function footprint(car, { length = CAR.length, width = CAR.width } = {}) {
  const f = [Math.sin(car.h) * length / 2, Math.cos(car.h) * length / 2];
  const s = [Math.cos(car.h) * width / 2, -Math.sin(car.h) * width / 2];
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [car.x + f[0] * a + s[0] * b, car.z + f[1] * a + s[1] * b]);
}

// Do two four-cornered shapes overlap?
export function touching(a, b) {
  for (const shape of [a, b]) for (let i = 0; i < shape.length; i++) {
    const [x1, z1] = shape[i], [x2, z2] = shape[(i + 1) % shape.length];
    const nx = z2 - z1, nz = x1 - x2;
    const span = q => q.map(([x, z]) => x * nx + z * nz);
    const p = span(a), r = span(b);
    if (Math.max(...p) <= Math.min(...r) || Math.max(...r) <= Math.min(...p)) return false;
  }
  return true;
}

// The pose one step on. Nothing is changed in place: the caller decides whether the car may go there.
export function stepCar(car, controls, dt, { cap, calm = false, spec } = {}) {
  const S = spec ? { ...CAR, ...spec } : CAR;
  cap ??= S.maxSpeed;
  const dtt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.1);
  const want = clamp(Number(controls.steer) || 0, -1, 1);
  const steer = towards(car.steer, want * steerLimit(Math.abs(car.v), S), (want ? S.steerRate : S.centreRate) * dtt);
  let goal; // the pull the pedals ask for, along the way the car faces
  const braking = Boolean(controls.stop);
  if (braking) goal = car.v > 0 ? -S.brake : car.v < 0 ? S.brake : 0;
  else if (controls.back && car.v <= 0.05) goal = car.v > -S.reverse ? -1.6 : 0;
  else if (controls.go) goal = car.v < 0 ? S.brake : car.v < cap ? S.accel * Math.min(1, 0.35 + (cap - car.v) / cap) : -S.coast;
  else goal = car.v > 0 ? -S.coast : car.v < 0 ? S.coast : 0;
  // Weight: the pull builds up and dies away, it never jumps.
  const a = towards(car.a, goal, (braking ? 30 : S.jerk) * dtt);
  let v = car.v + a * dtt;
  // Brakes and coasting stop the car; they never push it the other way.
  if ((braking || (!controls.go && !controls.back)) && (car.v === 0 || Math.sign(v) !== Math.sign(car.v))) v = 0;
  v = clamp(v, -S.reverse, S.maxSpeed);
  const slip = Math.atan(0.5 * Math.tan(steer));
  const turn = v * Math.cos(slip) * Math.tan(steer) / S.wheelbase;
  const h = wrap(car.h - turn * dtt);
  const way = car.h - turn * dtt / 2 - slip;
  const lean = calm ? 0 : clamp(v * turn * 0.011, -0.05, 0.05);
  const dive = calm ? 0 : clamp(-a * 0.007, -0.03, 0.035);
  return {
    x: car.x + Math.sin(way) * v * dtt,
    z: car.z + Math.cos(way) * v * dtt,
    h, v, a, steer, braking: braking || (a < -2.2 && v > 0.2),
    roll: ease(car.roll, -lean, 6, dtt), pitch: ease(car.pitch, dive, 7, dtt),
    spin: (car.spin + v * dtt / 0.35) % (Math.PI * 2),
  };
}
