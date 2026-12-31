# road3d

Small WebGL engine for driving, parking, workshop and building games. Plain ES modules, no dependencies, works on WebGL 1 and 2.

## Files

| File | Holds | Needs a page |
|---|---|---|
| `stage.js` | the picture: meshes, sky, sun, shadows, blob shade, picking, detail ladder | yes |
| `geom.js` | `Mesh` builder | no |
| `cameras.js` | chase, driver, top, orbit | no |
| `pick.js` | ray, plane hit, project, pick under a finger | no |
| `rig.js` | car, tipper truck and any jointed thing | no |
| `car-model.js` | car, wheel, cockpit and steering meshes | no |
| `physics.js` | driving, reverse, tight steering, footprints | no |
| `math.js` | vectors and 4x4 matrices (column major) | no |
| `palette.js` | colours as `[r, g, b]` from 0 to 1 (`COL`, `PAINT`) | no |
| `roads.js`, `traffic.js`, `sim.js`, `world.js`, `view.js`, `map2d.js`, `autopilot.js` | the town drive only | `view.js`, `map2d.js` |

## Coordinates and units

- Metres, seconds, radians. `x` east, `y` up, `z` south. The ground is `y = 0`.
- A heading `h` faces `(sin h, 0, cos h)`. Turning right makes `h` smaller.
- A car's own frame: `+z` forward, `+x` the driver's (left) side, origin on the road between the axles.
- `car.steer` above 0 is to the right. `WHEEL_R` 0.36, `AXLE` 1.3 (half wheelbase), `TRACK` 0.8 (half width).

## Stage

`createStage(canvas, scope, { onLost, onBack })` returns `null` without WebGL: show a flat way to play then.

| Member | Does |
|---|---|
| `mesh(m)` | freeze a `Mesh` for drawing; make each once and reuse it |
| `setStill(list, { x, z, half })` | the world that never moves; casts shadows, baked once. Call again to change it. Items are meshes or `{ data, center, radius }` chunks |
| `render({ camera, draws, blobs })` | draw one frame |
| `release(mesh)` | free a mesh you will not draw again |
| `pick(event, targets, min)` | the target under a pointer event, using the last camera drawn |
| `pace(ms)` | give it the time between frames; steps detail down when slow |
| `resize()`, `setQuality(0..3)`, `stats`, `lost`, `camera` | |

A draw is `{ mesh, model, paint, blink, tint, at, r }`. Only `mesh` is needed. `paint` colours `GLOW.paint` faces, `blink` is `[brake, left, right]`, `tint` multiplies the colour, `at` and `r` let it be skipped when out of sight. A blob is `{ x, z, h, w, l, dark }` (half sizes).

The canvas takes its size from CSS. Listeners and GPU memory are freed when the `scope` is disposed.

## Meshes

`new Mesh()` then `quad(a, b, c, d, colour, shine, glow)`, `tri`, `slab(x0, z0, x1, z1, y, colour)`, `box(cx, cy, cz, w, h, d, colour, shine, glow)`, `tube(cx, cz, y0, y1, r0, r1, colour, sides, shine, glow)`, `ball(cx, cy, cz, rx, ry, rz, colour, sides, stacks, shine, glow)`, `loft(rings, paint, closed)` and `put(matrix, m => ...)` to build in another place. List corners anticlockwise as seen from outside. `GLOW`: `none`, `on` (unlit), `brake`, `left`, `right`, `paint`, `glass`, `ground`.

## Rigs: things with moving parts

A rig is a list of `{ name, mesh, at, parent }`, parents first. `at` is the joint, in the parent's frame. `pose(parts, baseMatrix, { name: { x, y, z, rx, ry, rz, hidden } })` returns draws (add `paint` to colour a car body).

- `carRig(body)`: `body`, `wheelFL`, `wheelFR`, `wheelRL`, `wheelRR` (L is `+x`). Bodies are in `BODY_NAMES`. Raise `body` for a lift, move or hide a wheel for a swap. `drivePose(car)` gives the pose for a driven car.
- `truckRig(colour)`: `chassis`, `bed` (`rx` below 0 tips it), `load`, `wheel0L` to `wheel2R`.
- A digger arm or crane is your own list: each link's `at` is the far end of its parent.

Meshes are made each time `carRig` or `truckRig` is called, so call once, then `parts.forEach(p => p.mesh = stage.mesh(p.mesh))`.

## Cameras

Each returns `{ eye, target, up, fov, near }`; `fov` is up-and-down.

- `chaseCamera(opts)` returns `{ at(car, dt, aspect, calm), reset() }`; `opts`: `back`, `high`, `ahead`, `rate`, `calmRate`.
- `driverCamera(car, eyeOf(body), aspect)`
- `topCamera({ x, z, span, h, aspect })`: shows at least `span` metres each way, heading `h` up the screen (north by default).
- `orbitCamera({ target, yaw, pitch, dist, fov })`
- `bodyFrame(car)`: the matrix of the leaning body.

## Picking

`stage.pick(event, targets, min)` with targets `{ at: [x, y, z], r }`. Small things still answer within `min` CSS pixels of their middle: use 22, or 36 for ages 2 and 3, and keep targets at least twice that apart. Without a stage: `ray(camera, px, py, width, height)`, `onPlane(ray, y)` (drag on the ground), `project(camera, point, width, height)` (place a DOM button over a 3D thing). Every pickable thing also needs a keyboard or button way.

## Physics

`newCar(x, z, h)` and `stepCar(car, { steer, go, stop, back }, dt, { cap, calm, spec })`. Step at a fixed `1/60`. `steer` is -1 to 1. `back` slows first, then reverses. `spec` overrides `CAR`; ready made: `TIGHT` (parking, turns in about 3 m) and `TRUCK`. Calm turns off lean and dip.

Nothing crashes: the game decides what a car may not enter. `footprint(box, { length, width })` gives four `[x, z]` corners and `touching(a, b)` tests them, so a game can keep the old place and set `car.v = 0` when the new one touches.

## Budgets

Town drive, measured on an Apple silicon laptop at full detail, 60 frames a second:

| Level | Draw calls | Triangles per frame |
|---|---|---|
| 0 | 45 | 122 000 |
| 6 | 62 | 172 000 |
| 10 | 90 | 235 000 |

Keep a new game under 120 draw calls and 250 000 triangles. A car is about 3 500 triangles, a wheel 570. Join still things into one mesh. Not measured on a phone.

Detail ladder (`QUALITY`): pixel ratio 1.75, 1.25, 1, 0.7; shadow map 2048, 1024, 1024, none; fog distance 150, 115, 90, 70 m. It steps down after about 80 frames averaging over 30 ms and does not step back up.

## Example

A truck tipping, picked by touch. `root` is the game's element, `canvas` has a CSS size.

```js
import { createStage } from '../road3d/stage.js';
import { Mesh } from '../road3d/geom.js';
import { pose, truckRig } from '../road3d/rig.js';
import { orbitCamera } from '../road3d/cameras.js';
import { COL } from '../road3d/palette.js';

const stage = createStage(canvas, scope);
if (!stage) return flatGame();

const ground = new Mesh();
ground.slab(-20, -20, 20, 20, 0, COL.grass);
stage.setStill([stage.mesh(ground)], { x: 0, z: 0, half: 20 });

const truck = truckRig();
truck.forEach(p => { p.mesh = stage.mesh(p.mesh); });
let tip = 0, wanted = 0;
scope.on(canvas, 'pointerdown', e => {
  if (stage.pick(e, [{ at: [0, 1.5, -1], r: 2 }], 36)) wanted = wanted ? 0 : -0.8;
});

let last, id;
const frame = now => {
  const dt = Math.min(0.05, (now - (last ?? now)) / 1000);
  last = now;
  tip += (wanted - tip) * Math.min(1, dt * 2);
  stage.render({
    camera: orbitCamera({ yaw: 2.2, dist: 13 }),
    draws: pose(truck, undefined, { bed: { rx: tip } }),
    blobs: [{ x: 0, z: 0, w: 1.6, l: 3.2, dark: 0.45 }],
  });
  id = requestAnimationFrame(frame);
};
id = requestAnimationFrame(frame);
scope.add(() => cancelAnimationFrame(id));
```
