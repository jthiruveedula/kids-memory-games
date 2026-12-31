// What is under a finger. Pure. Screen places are pixels from the top left of a view width by height.
import { sub, add, scale, dot, cross, norm } from './math.js';

function axes(camera) {
  const forward = norm(sub(camera.target, camera.eye));
  const right = norm(cross(forward, camera.up ?? [0, 1, 0]));
  return { forward, right, up: cross(right, forward), t: Math.tan(camera.fov / 2) };
}

// The line into the world from a place on the screen.
export function ray(camera, px, py, width, height) {
  const { forward, right, up, t } = axes(camera);
  const x = (px / width * 2 - 1) * t * width / height, y = (1 - py / height * 2) * t;
  return { from: camera.eye, dir: norm(add(forward, add(scale(right, x), scale(up, y)))) };
}

// Where that line meets the flat at height y, or null when it never does.
export function onPlane({ from, dir }, y = 0) {
  if (Math.abs(dir[1]) < 1e-9) return null;
  const d = (y - from[1]) / dir[1];
  return d > 0 ? add(from, scale(dir, d)) : null;
}

// Where a point of the world is drawn, or null when it is behind the eye.
export function project(camera, point, width, height) {
  const { forward, right, up, t } = axes(camera);
  const d = sub(point, camera.eye);
  const depth = dot(d, forward);
  if (depth <= (camera.near ?? 0.1)) return null;
  const x = dot(d, right) / (depth * t * width / height), y = dot(d, up) / (depth * t);
  return { x: (x + 1) / 2 * width, y: (1 - y) / 2 * height, depth, scale: height / 2 / (depth * t) };
}

// The thing under the finger. Each target is { at: [x,y,z], r: metres }; however small it looks,
// it answers within `min` pixels of its middle (22 for a 44px target, 36 for the youngest).
export function pick(camera, targets, px, py, width, height, min = 22) {
  let best = null, score = Infinity;
  for (const target of targets) {
    const p = project(camera, target.at, width, height);
    if (!p) continue;
    const reach = Math.max(min, (target.r ?? 0) * p.scale);
    const near = Math.hypot(p.x - px, p.y - py) / reach;
    if (near > 1) continue;
    const s = near + p.depth * 1e-4;
    if (s < score) { best = target; score = s; }
  }
  return best;
}
