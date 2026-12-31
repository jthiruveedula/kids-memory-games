// Draws the town drive: what is in the picture and from where. stage.js does the drawing.
import { Mesh, GLOW } from './geom.js';
import { carMesh, wheelMesh, cockpitMesh, steeringMesh, eyeOf, wheelPlace, BODY_NAMES, WHEEL_R, AXLE, TRACK } from './car-model.js';
import { buildWorld, emblem, LAMP_Y } from './world.js';
import { walkerAt } from './traffic.js';
import { createStage } from './stage.js';
import { chaseCamera, driverCamera, bodyFrame } from './cameras.js';
import { COL, PAINT } from './palette.js';
import { move, rotX, rotY, rotZ, chain, grow } from './math.js';

function person(shirt, skin) {
  const m = new Mesh();
  m.ball(0, 1.02, 0, 0.23, 0.34, 0.17, shirt, 10, 7);
  m.ball(0, 1.52, 0, 0.165, 0.18, 0.165, skin, 10, 7);
  m.ball(0, 1.6, -0.03, 0.18, 0.14, 0.18, COL.trunk, 10, 5);
  for (const x of [-0.27, 0.27]) { m.ball(x, 1.02, 0, 0.065, 0.28, 0.07, shirt, 6, 5); m.ball(x, 0.73, 0, 0.055, 0.06, 0.055, skin, 6, 4); }
  for (const x of [-0.06, 0.06]) m.ball(x, 1.54, 0.155, 0.018, 0.022, 0.012, COL.dark, 5, 3);
  return m;
}
function leg() {
  const m = new Mesh();
  m.ball(0, -0.34, 0, 0.09, 0.39, 0.1, COL.seat, 8, 6);
  m.ball(0, -0.7, 0.05, 0.09, 0.07, 0.15, COL.dark, 8, 4);
  return m;
}

export function createView(canvas, scope, { sim, colour = 'red', body = 'beetle', calm = false, onLost, onBack }) {
  const stage = createStage(canvas, scope, { onLost, onBack });
  if (!stage) return null;

  const world = buildWorld(sim.town);
  stage.setStill(world.chunks, world.bounds);
  const lens = new Mesh();
  lens.ball(0, 0, 0, 0.175, 0.175, 0.07, COL.white, 14, 6, 0, GLOW.on);
  const marker = new Mesh();
  marker.tube(0, 0, 0.55, 1.25, 0.2, 0.2, COL.lineY, 10, 0, GLOW.on);
  marker.put(chain(move(0, 0.55, 0), rotX(Math.PI)), m => m.tube(0, 0, 0, 0.55, 0.5, 0.02, COL.lineY, 10, 0, GLOW.on));
  const made = {
    bodies: BODY_NAMES.map(n => stage.mesh(carMesh(n))),
    wheel: stage.mesh(wheelMesh()),
    cockpit: stage.mesh(cockpitMesh(body)),
    steering: stage.mesh(steeringMesh()),
    lens: stage.mesh(lens),
    marker: stage.mesh(marker),
    signs: Object.fromEntries(world.places.map(p => { const m = new Mesh(); emblem(m, p.kind); return [p.i, stage.mesh(m)]; })),
    people: [0, 1, 2, 3].map(i => stage.mesh(person(COL.shirt[i], COL.skin[i % 3]))),
    leg: stage.mesh(leg()),
  };

  const chase = chaseCamera();
  let camera = 'chase', time = 0;

  function vehicle(draws, car, mesh, paint, blink, own) {
    const base = chain(move(car.x, 0, car.z), rotY(car.h));
    const at = [car.x, 1, car.z];
    // The body leans and dips on its springs; the wheels stay on the road.
    const bodyAt = bodyFrame(car);
    if (!own) draws.push({ mesh, model: bodyAt, paint, blink, at });
    for (const x of [TRACK, -TRACK]) for (const z of [AXLE, -AXLE]) {
      const steer = z > 0 ? -(car.steer ?? 0) : 0;
      draws.push({ mesh: made.wheel, at, model: chain(base, move(x, WHEEL_R, z), rotY(steer + (x > 0 ? 0 : Math.PI)), rotX(x > 0 ? car.spin : -car.spin)) });
    }
    return bodyAt;
  }

  function render(dt) {
    if (stage.lost) return;
    time += dt;
    stage.resize();
    const car = sim.car;
    const aspect = canvas.width / canvas.height;
    const behind = chase.at(car, dt, aspect, calm);
    const view = camera === 'driver' ? driverCamera(car, eyeOf(body), aspect) : behind;
    const eye = view.eye;
    const draws = [];

    const blink = Math.floor(time / 0.4) % 2 === 0 ? 1 : 0;
    const way = sim.indicator;
    const lamps = [car.braking ? 1 : 0, way === 'left' ? blink : 0, way === 'right' ? blink : 0];
    const paint = PAINT[colour] ?? PAINT.red;
    const bodyAt = vehicle(draws, car, made.bodies[BODY_NAMES.indexOf(body)] ?? made.bodies[3], paint, lamps, camera === 'driver');
    if (camera === 'driver') {
      draws.push({ mesh: made.cockpit, model: bodyAt, paint, blink: lamps });
      draws.push({ mesh: made.steering, model: chain(bodyAt, move(...wheelPlace(body)), rotY(Math.PI), rotX(-0.35), rotZ(car.steer * 3.4)) });
    }
    for (const o of sim.others) vehicle(draws, o, made.bodies[o.body], PAINT[o.colour], [o.braking ? 1 : 0, 0, 0]);

    sim.walkers.forEach((w, i) => {
      const [x, z] = walkerAt(w);
      const at = chain(move(x, 0.02, z), rotY(w.h)), seen = [x, 1, z];
      draws.push({ mesh: made.people[i % 4], model: at, at: seen, r: 2 });
      const swing = w.going ? Math.sin(w.step) * 0.5 : 0;
      for (const s of [1, -1]) draws.push({ mesh: made.leg, model: chain(at, move(0.1 * s, 0.76, 0), rotX(swing * s)), at: seen, r: 2 });
    });

    for (const s of world.signals) {
      // Only a head turned towards you is lit, so another road's green is never mistaken for yours.
      const dx = eye[0] - s.x, dz = eye[2] - s.z;
      if (dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw) < 0.75 * Math.hypot(dx, dz)) continue;
      const node = sim.net.nodes[s.node], from = sim.net.nodes[s.from];
      const colourNow = sim.lightAt(s.node)[node.x === from.x ? 'ns' : 'ew'];
      const [y, tint] = colourNow === 'red' ? [LAMP_Y[0], COL.red] : colourNow === 'amber' ? [LAMP_Y[1], COL.amber] : [LAMP_Y[2], COL.green];
      draws.push({ mesh: made.lens, model: chain(move(s.x, 0, s.z), rotY(s.yaw), move(0, y, 0.17)), tint, at: [s.x, 3, s.z] });
    }

    // A bobbing marker and the place's own picture over where to go next.
    const bob = calm ? 0 : Math.sin(time * 2.4) * 0.18;
    for (const g of sim.goals) {
      const p = world.places[g.i];
      draws.push({ mesh: made.marker, model: move(p.bay.x, 3.4 + bob, p.bay.z) });
      draws.push({ mesh: made.signs[g.i], model: chain(move(p.bay.x, 5.5 + bob, p.bay.z), rotY(Math.atan2(eye[0] - p.bay.x, eye[2] - p.bay.z)), grow(0.9)) });
    }

    // Soft shade under everything that moves.
    const blobs = [car, ...sim.others].map(c => ({ x: c.x, z: c.z, h: c.h, w: 1.35, l: 2.5, dark: 0.55 }));
    for (const w of sim.walkers) { const [x, z] = walkerAt(w); blobs.push({ x, z, w: 0.45, l: 0.45, dark: 0.4 }); }
    stage.render({ camera: view, draws, blobs });
  }

  return {
    stats: stage.stats, world,
    draw: render, pace: stage.pace, resize: stage.resize, setQuality: stage.setQuality,
    get lost() { return stage.lost; },
    get camera() { return camera; },
    setCamera(name) { camera = name === 'driver' ? 'driver' : 'chase'; chase.reset(); return camera; },
  };
}
