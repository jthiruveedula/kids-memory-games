// Parking in 3D: the car park, the car and the lines that show where its wheels will go.
import { createStage } from './stage.js';
import { Mesh, GLOW } from './geom.js';
import { carMesh, wheelMesh, AXLE, TRACK, WHEEL_R, BODY_NAMES } from './car-model.js';
import { bodyFrame, chaseCamera, orbitCamera, topCamera } from './cameras.js';
import { chain, move, rotX, rotY, wrap } from './math.js';
import { COL, PAINT } from './palette.js';
import { footprint } from './physics.js';
import { wheelTracks, wayIn, paints, BODY } from './parking-lot.js';

const PI = Math.PI;

// A flat band along a line of [x, z] points. `gap` leaves every other piece out.
function ribbon(m, points, width, y, colour, gap = false) {
  for (let i = 1; i < points.length; i++) {
    if (gap && i % 2 === 0) continue;
    const [ax, az] = points[i - 1], [bx, bz] = points[i];
    const len = Math.hypot(bx - ax, bz - az) || 1;
    const nx = (bz - az) / len * width / 2, nz = -(bx - ax) / len * width / 2;
    const a = [ax - nx, y, az - nz], b = [ax + nx, y, az + nz], c = [bx + nx, y, bz + nz], d = [bx - nx, y, bz - nz];
    // Wound so the face looks up whichever way the line runs.
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0;
    m.quad(...(up ? [a, b, c, d] : [d, c, b, a]), colour, 0, GLOW.on);
  }
}

// Where each body carries its headlamps: how high, and how far forward.
const LAMPS = { racer: [0.665, 1.91], pickup: [0.615, 2.13], van: [0.595, 2.12], beetle: [0.655, 1.92] };

// Headlamps switched on, with their light lying on the ground ahead.
function beams(body) {
  const [y, z] = LAMPS[body], m = new Mesh();
  for (const x of [-0.39, 0.39]) {
    m.box(x, y, z + 0.015, 0.32, 0.13, 0.04, COL.lamp, 0, GLOW.on);
    const out = x * 1.9;
    const a = [x - 0.12, 0.07, z + 0.25], b = [x + 0.12, 0.07, z + 0.25], c = [out + 0.34, 0.07, z + 1.7], d = [out - 0.34, 0.07, z + 1.7];
    m.quad(a, d, c, b, COL.lamp, 0, GLOW.on);
  }
  return m;
}

const smooth = k => k * k * (3 - 2 * k);
const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

// As the car nears its bay the camera climbs and tips down, so the corners of the bay
// stay in sight round the car while the child judges where to stop.
function overBay(from, car, bay, k) {
  const dx = from.target[0] - from.eye[0], dz = from.target[2] - from.eye[2], len = Math.hypot(dx, dz) || 1;
  const x = (car.x + bay.x) / 2, z = (car.z + bay.z) / 2;
  return { ...from, eye: blend(from.eye, [x - dx / len * 7, 13, z - dz / len * 7], k), target: blend(from.target, [x, 0, z], k) };
}

// Round the parked car at a steady distance, never over the top of it, to a view from its side.
function besideCar(from, car, k, aspect) {
  const [x, y, z] = from.eye.map((v, i) => v - from.target[i]);
  const yaw = Math.atan2(x, z), flat = Math.hypot(x, z);
  const side = [car.h + 1.7, car.h - 1.7].map(to => wrap(to - yaw)).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
  const mix = (a, b) => a + (b - a) * k;
  const look = orbitCamera({
    target: blend(from.target, [car.x, 0.6, car.z], k), yaw: yaw + side * k,
    pitch: mix(Math.atan2(y, flat), 0.55), dist: mix(Math.hypot(flat, y), aspect < 1 ? 9.5 : 7.5), fov: from.fov,
  });
  return { ...from, eye: look.eye, target: look.target };
}

// The painted bay: its ground, its lines and an arrow for the way the car should face.
function bayMeshes(round) {
  const { bay } = round;
  const make = (line, fill) => {
    const m = new Mesh();
    m.put(chain(move(bay.x, 0, bay.z), rotY(bay.h)), q => {
      const w = bay.w / 2, l = bay.l / 2;
      q.slab(-w, -l, w, l, 0.012, fill);
      for (const x of [-w, w - 0.14]) q.slab(x, -l, x + 0.14, l, 0.024, line);
      q.slab(-w, -l, w, -l + 0.14, 0.024, line);
      q.slab(-w, l - 0.14, w, l, 0.024, line);
      // The arrow points where the nose goes.
      q.slab(-0.14, -1.1, 0.14, 0.4, 0.03, line);
      q.tri([-0.6, 0.03, 0.4], [0, 0.03, 1.25], [0.6, 0.03, 0.4], line);
      q.tri([-0.6, 0.03, 0.4], [0.6, 0.03, 0.4], [0, 0.03, 1.25], line);
    });
    return m;
  };
  return [make(COL.lineY, COL.pave2), make(COL.white, COL.green)];
}

function scenery(round) {
  const { bounds: b, things, bay, kind } = round;
  const m = new Mesh();
  m.slab(b.x0 - 30, b.z0 - 30, b.x1 + 30, b.z1 + 30, -0.02, COL.grass);
  m.slab(b.x0, b.z0, b.x1, b.z1, 0, COL.asphalt);
  // Lines of the other bays, so it reads as a car park.
  if (kind !== 'parallel') {
    const step = bay.w / Math.cos(kind.startsWith('angle') ? PI / 4 : 0);
    for (let i = -4; i <= 3; i++) {
      const x = bay.x + (i + 0.5) * step;
      if (i === 0 || i === -1 || x < b.x0 + 3 || x > b.x1 - 3) continue;
      m.put(chain(move(x, 0, bay.z), rotY(bay.h)), q => q.slab(-0.06, -bay.l / 2, 0.06, bay.l / 2, 0.02, COL.line));
    }
  }
  for (const t of things) {
    if (t.kind === 'kerb') {
      m.put(chain(move(t.x, 0, t.z), rotY(t.h)), q => q.box(0, 0.09, 0, t.w, 0.18, t.l, COL.kerb, 0.1));
    } else if (t.kind === 'cone') {
      // Wide and bright, so it is still a cone when seen from straight above.
      m.box(t.x, 0.04, t.z, 0.56, 0.08, 0.56, COL.amber, 0.2);
      m.tube(t.x, t.z, 0.08, 0.7, 0.25, 0.07, COL.amber, 12, 0.3);
      m.tube(t.x, t.z, 0.26, 0.44, 0.21, 0.165, COL.white, 12, 0.3);
    }
  }
  // Low bushes by the walls; the trees stand well back, so none comes between the camera and the car.
  const bush = (x, z, i) => m.ball(x, 0.35, z, 0.6, 0.45, 0.6, i % 2 ? COL.leaf : COL.leaf2, 8, 5);
  const tree = (x, z, i) => {
    m.tube(x, z, 0, 1.4, 0.16, 0.12, COL.trunk, 6);
    m.ball(x, 2, z, 1, 1.1, 1, i % 2 ? COL.pine : COL.leaf, 9, 6);
  };
  let i = 0;
  for (let x = b.x0; x <= b.x1; x += 3.4) { bush(x, b.z0 - 1.7, i++); bush(x + 1.2, b.z1 + 2.2, i++); }
  for (let z = b.z0 + 2; z <= b.z1 - 1; z += 3.4) { bush(b.x0 - 1.8, z, i++); bush(b.x1 + 1.8, z, i++); }
  for (let x = b.x0 - 6; x <= b.x1 + 6; x += 5.2) { tree(x, b.z0 - 7.5, i++); tree(x + 2, b.z1 + 8.5, i++); }
  for (let z = b.z0 - 2; z <= b.z1 + 3; z += 5.2) { tree(b.x0 - 8, z, i++); tree(b.x1 + 8, z, i++); }
  return m;
}

export function createParkingView(canvas, scope, { round, drive, colour, body = 'beetle', calm = false, inset = () => [0, 0], onLost, onBack }) {
  const stage = createStage(canvas, scope, { onLost, onBack });
  if (!stage) return null;
  const b = round.bounds, mid = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];
  stage.setStill([stage.mesh(scenery(round))], { x: mid[0], z: mid[1], half: Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2 + 9 });

  const [bayPlain, bayDone] = bayMeshes(round).map(stage.mesh);
  const bodies = Object.fromEntries(BODY_NAMES.map(n => [n, stage.mesh(carMesh(n))]));
  const wheel = stage.mesh(wheelMesh());
  const own = bodies[body] ? body : 'beetle';
  const lights = stage.mesh(beams(own));
  // Nobody else in the car park wears your colour.
  const hues = paints(colour);
  const paint = PAINT[hues.mine];
  const hueOf = t => PAINT[hues.of(t.paint)];

  const way = new Mesh();
  ribbon(way, wayIn(round, 0.5).map(p => [p.x, p.z]), 0.22, 0.05, COL.white, true);
  const wayMesh = stage.mesh(way);

  // The guide lines are made once for each wheel and pedal, then moved with the car.
  const guides = new Map();
  const guide = (n, dir) => {
    const key = `${n}:${dir}`;
    if (!guides.has(key)) {
      const strong = new Mesh(), faint = new Mesh();
      for (const line of wheelTracks(n * round.unit, dir)) {
        ribbon(strong, line, 0.2, 0.06, dir > 0 ? COL.lineY : COL.white);
        ribbon(faint, line, 0.08, 0.055, COL.kerb, true);
      }
      guides.set(key, [stage.mesh(strong), stage.mesh(faint)]);
    }
    return guides.get(key);
  };

  const chase = chaseCamera({ back: 8, high: 4.6, ahead: 2 });
  // From above, look at the part of the car park this round is played in, not every far corner.
  // The cars either side of the bay matter as much as the bay.
  const near = round.things.filter(t => t.kind === 'car' && Math.hypot(t.x - round.bay.x, t.z - round.bay.z) < 7.5);
  const corners = (p, size) => footprint(p, size).map(([x, z]) => ({ x, z }));
  const action = [...wayIn(round, 0.5), ...corners(round.bay, { length: round.bay.l, width: round.bay.w }), ...near];
  let seen = null;
  const frame = (me, dt) => {
    const at = [...action, ...corners(me, BODY)], xs = at.map(p => p.x), zs = at.map(p => p.z), room = 1.1;
    const to = [Math.min(...xs) - room, Math.max(...xs) + room, Math.min(...zs) - room, Math.max(...zs) + room];
    const ease = calm ? 2 : 4;
    seen = seen ? seen.map((v, i) => v + (to[i] - v) * Math.min(1, dt * ease)) : to;
    return seen;
  };
  let mode = 'top', climb = null, parkedFor = 0;

  const car = (draws, at, mesh, hue, pose, steer, spin, lean) => {
    draws.push({ mesh, model: lean ? bodyFrame(pose) : chain(move(pose.x, 0, pose.z), rotY(pose.h)), paint: hue, at });
    const base = chain(move(pose.x, 0, pose.z), rotY(pose.h));
    for (const x of [TRACK, -TRACK]) for (const z of [AXLE, -AXLE]) {
      draws.push({ mesh: wheel, at, model: chain(base, move(x, WHEEL_R, z), rotY((z > 0 ? -steer : 0) + (x > 0 ? 0 : PI)), rotX(x > 0 ? spin : -spin)) });
    }
  };

  return {
    stage,
    get mode() { return mode; },
    setMode(next) { mode = next; chase.reset(); climb = null; return mode; },
    pace: ms => stage.pace(ms),
    draw(dt, { done, won, showWay, lines, wheels }) {
      if (stage.lost) return;
      stage.resize();
      const aspect = canvas.width / canvas.height;
      const me = drive.car;
      let camera;
      if (mode === 'top') {
        const [x0, x1, z0, z1] = frame(me, dt);
        // Fitted clear of the buttons down the right and the wheel along the top.
        const [right, top] = inset(), w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
        const each = Math.max((x1 - x0) / Math.max(1, w - right), (z1 - z0) / Math.max(1, h - top)); // metres a pixel
        camera = topCamera({ x: (x0 + x1 + right * each) / 2, z: (z0 + z1 - top * each) / 2, span: each * h, aspect: 1 });
      } else {
        const bay = round.bay, to = smooth(Math.max(0, Math.min(1, (10 - Math.hypot(me.x - bay.x, me.z - bay.z)) / 6)));
        climb = climb === null ? to : climb + (to - climb) * Math.min(1, dt * (calm ? 1 : 1.6));
        camera = overBay(chase.at(me, dt, aspect, calm), me, bay, climb);
        // Parked: ease round beside the car, to see it settled with its lights on.
        if (won && !calm) {
          parkedFor += dt;
          camera = besideCar(camera, me, smooth(Math.min(1, parkedFor / 2)), aspect);
        }
      }
      const draws = [{ mesh: done ? bayDone : bayPlain }];
      if (showWay) draws.push({ mesh: wayMesh });
      if (lines) {
        const at = chain(move(me.x, 0, me.z), rotY(me.h));
        draws.push({ mesh: guide(drive.n, drive.dir)[0], model: at }, { mesh: guide(drive.n, -drive.dir)[1], model: at });
      }
      const blobs = [];
      for (const t of round.things) {
        if (t.kind !== 'car') continue;
        car(draws, [t.x, 1, t.z], bodies[BODY_NAMES[PAINT[t.paint] ? Math.abs(Math.round(t.x * 7)) % BODY_NAMES.length : 0]], hueOf(t), t, 0, 0, false);
        blobs.push({ x: t.x, z: t.z, h: t.h, w: 1.1, l: 2.2, dark: 0.4 });
      }
      car(draws, [me.x, 1, me.z], bodies[own], paint, me, wheels, me.spin, false);
      if (won) draws.push({ mesh: lights, model: chain(move(me.x, 0, me.z), rotY(me.h)) });
      blobs.push({ x: me.x, z: me.z, h: me.h, w: 1.1, l: 2.2, dark: 0.45 });
      stage.render({ camera, draws, blobs });
    },
  };
}
