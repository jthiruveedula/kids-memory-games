// Where to look from. Pure: every camera is { eye, target, up, fov, near } in world metres and radians.
import { add, apply, chain, move, rotX, rotY, rotZ, wrap } from './math.js';

const UP = [0, 1, 0];

// The body of a car as it leans and dips on its springs.
export const bodyFrame = car => chain(move(car.x, 0, car.z), rotY(car.h), move(0, 0.45, 0), rotZ(car.roll ?? 0), rotX(car.pitch ?? 0), move(0, -0.45, 0));

// Behind and above, swinging round after the car a little late.
export function chaseCamera({ back = 7.2, high = 2.9, ahead = 4, rate = 4.5, calmRate = 2.2 } = {}) {
  let heading = null;
  return {
    reset(h = null) { heading = h; },
    at(car, dt, aspect = 1, calm = false) {
      heading ??= car.h;
      heading = wrap(heading + wrap(car.h - heading) * (1 - Math.exp(-(calm ? calmRate : rate) * dt)));
      const d = [Math.sin(heading), 0, Math.cos(heading)];
      // A tall screen sees less to the sides, so it stands a little further back and higher.
      const tall = aspect < 1;
      const far = back + (tall ? 0.4 : 0), up = high + (tall ? 0.7 : 0);
      return {
        eye: [car.x - d[0] * far, up, car.z - d[2] * far],
        target: [car.x + d[0] * ahead, 0.9, car.z + d[2] * ahead],
        up: UP, fov: tall ? 1.08 : aspect > 2 ? 0.72 : 0.86, near: 0.5,
      };
    },
  };
}

// From the driver's seat; `seat` is the eye place in the car's own frame.
export function driverCamera(car, seat, aspect = 1) {
  const at = bodyFrame(car);
  return {
    eye: apply(at, seat),
    target: apply(at, [seat[0] * 0.45, seat[1] - 1.6, seat[2] + 9]),
    // Wide enough to see the dashboard and both mirrors on a tall phone too.
    up: UP, fov: aspect < 1 ? Math.min(1.45, 2 * Math.atan(0.62 / aspect)) : Math.min(1.15, 2 * Math.atan(1 / aspect)), near: 0.12,
  };
}

// Straight down, showing at least `span` metres each way. Heading h is up the screen (PI is north).
export function topCamera({ x = 0, z = 0, span = 20, h = Math.PI, aspect = 1, fov = 0.6 } = {}) {
  const height = (span / 2) / (Math.tan(fov / 2) * Math.min(1, aspect));
  return { eye: [x, height, z], target: [x, 0, z], up: [Math.sin(h), 0, Math.cos(h)], fov, near: Math.max(0.5, height - 30) };
}

// Round a point: yaw is the heading from the point to the eye, pitch is how high the eye is.
export function orbitCamera({ target = [0, 0.8, 0], yaw = 0, pitch = 0.45, dist = 8, fov = 0.75 } = {}) {
  const p = Math.max(0.02, Math.min(1.45, pitch));
  return {
    eye: add(target, [Math.sin(yaw) * Math.cos(p) * dist, Math.sin(p) * dist, Math.cos(yaw) * Math.cos(p) * dist]),
    target: [...target], up: UP, fov, near: 0.2,
  };
}
