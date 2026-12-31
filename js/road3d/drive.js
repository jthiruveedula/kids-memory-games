// Steering along a line, and stopping at a place. Both speak only in the controls a child has. Pure.
import { CAR, steerLimit } from './physics.js';
import { clamp, wrap } from './math.js';

// Pure pursuit: aim at a point a little way ahead on the line of [x, z] points.
export function follow(car, pts, shift = 0) {
  let near = 0, best = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const d = (pts[i][0] - car.x) ** 2 + (pts[i][1] - car.z) ** 2;
    if (d < best) { best = d; near = i; }
  }
  const look = 3 + Math.abs(car.v) * 0.45;
  let k = near;
  while (k < pts.length - 1 && Math.hypot(pts[k][0] - car.x, pts[k][1] - car.z) < look) k++;
  let [x, z] = pts[k] ?? [car.x, car.z];
  if (shift) { x -= Math.cos(car.h) * shift; z += Math.sin(car.h) * shift; }
  const dist = Math.hypot(x - car.x, z - car.z);
  if (dist < 0.5) return 0;
  const off = wrap(Math.atan2(x - car.x, z - car.z) - car.h);
  const wheel = Math.atan(2 * CAR.wheelbase * Math.sin(-off) / dist);
  return clamp(wheel / steerLimit(Math.abs(car.v)), -1, 1);
}

// Pedals that bring the car to rest `dist` metres on.
export function halt(v, dist, gentle = 2.2) {
  const want = dist > 0.15 ? Math.sqrt(2 * gentle * dist) : 0;
  return { go: v < want - 0.25, stop: v > want + 0.1 || want === 0 };
}
