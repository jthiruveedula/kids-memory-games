// Things with moving parts: a car, a tipper truck, an arm. Pure.
// A rig is a list of parts, parents first. Each part has a mesh, the joint it turns about (`at`, in its parent's frame)
// and optionally a parent. A pose gives any part { x, y, z, rx, ry, rz, hidden } on top of its joint.
import { Mesh, GLOW } from './geom.js';
import { carMesh, wheelMesh, wheelPlace, steeringMesh, AXLE, TRACK, WHEEL_R } from './car-model.js';
import { chain, move, rotX, rotY, rotZ, identity } from './math.js';
import { COL } from './palette.js';

export function pose(parts, base = identity(), values = {}) {
  const placed = new Map();
  const out = [];
  for (const part of parts) {
    const v = values[part.name] ?? {};
    const parent = part.parent ? placed.get(part.parent) : { model: base, hidden: false };
    const [x, y, z] = part.at ?? [0, 0, 0];
    const model = chain(parent.model, move(x + (v.x ?? 0), y + (v.y ?? 0), z + (v.z ?? 0)), rotY(v.ry ?? 0), rotX(v.rx ?? 0), rotZ(v.rz ?? 0));
    const hidden = parent.hidden || Boolean(v.hidden);
    placed.set(part.name, { model, hidden });
    if (!hidden && part.mesh) out.push({ name: part.name, mesh: part.mesh, model });
  }
  return out;
}

export const WHEELS = ['wheelFL', 'wheelFR', 'wheelRL', 'wheelRR']; // L is +x, the driver's side

// A car: 'body' (rides on its springs) and four wheels that can each be turned, rolled, moved or hidden.
export function carRig(body = 'beetle') {
  const tyre = wheelMesh(), turned = new Mesh().put(rotY(Math.PI), m => wheelInto(m, tyre));
  const at = [[TRACK, AXLE], [-TRACK, AXLE], [TRACK, -AXLE], [-TRACK, -AXLE]];
  return [
    { name: 'body', mesh: carMesh(body) },
    ...at.map(([x, z], i) => ({ name: WHEELS[i], mesh: x > 0 ? tyre : turned, at: [x, WHEEL_R, z] })),
  ];
}
// Copies a finished mesh into another under the current placing.
function wheelInto(m, from) {
  const d = from.data;
  for (let i = 0; i < d.length; i += 11) m.vertex([d[i], d[i + 1], d[i + 2]], [d[i + 3], d[i + 4], d[i + 5]], [d[i + 6], d[i + 7], d[i + 8]], d[i + 9], d[i + 10]);
}

// The pose of a driven car, from the state physics.js keeps.
export function drivePose(car) {
  const out = { body: {} };
  for (const [i, name] of WHEELS.entries()) out[name] = { ry: i < 2 ? -(car.steer ?? 0) : 0, rx: car.spin ?? 0 };
  return out;
}

export const steeringPart = body => ({ name: 'steering', mesh: steeringMesh(), at: wheelPlace(body) });

// A tipper truck: 'chassis' (with cab), 'bed' that tips about its back edge (rx below zero lifts the front),
// 'load' inside the bed, and six wheels.
export function truckRig(colour = COL.lineY) {
  const chassis = new Mesh();
  chassis.box(0, 0.72, -0.2, 1.5, 0.22, 5.4, COL.dark, 0.4);
  chassis.box(0, 1.55, 1.85, 2.1, 1.45, 1.5, colour, 0.8);
  chassis.box(0, 1.85, 2.61, 1.85, 0.6, 0.04, COL.glass, 1, GLOW.glass);
  for (const x of [-1.06, 1.06]) chassis.box(x, 1.85, 2, 0.04, 0.55, 0.9, COL.glass, 1, GLOW.glass);
  chassis.box(0, 0.72, 2.65, 2.1, 0.3, 0.14, COL.dark, 0.5);
  const bed = new Mesh();
  bed.box(0, 0.12, 1.55, 2.2, 0.14, 3.1, colour, 0.5);
  for (const x of [-1.04, 1.04]) bed.box(x, 0.62, 1.55, 0.12, 0.9, 3.1, colour, 0.5);
  bed.box(0, 0.62, 3.04, 2.2, 0.9, 0.12, colour, 0.5);
  bed.box(0, 0.47, 0.06, 2.2, 0.6, 0.12, colour, 0.5);
  const load = new Mesh();
  load.ball(0, 0, 0, 0.95, 0.55, 1.35, COL.trunk, 16, 8);
  const tyre = wheelMesh(), turned = new Mesh().put(rotY(Math.PI), m => wheelInto(m, tyre));
  const wheels = [1.85, -1.1, -2.2].flatMap((z, i) => [1, -1].map(side => ({
    name: `wheel${i}${side > 0 ? 'L' : 'R'}`, mesh: side > 0 ? tyre : turned, at: [side * 1.02, WHEEL_R, z],
  })));
  return [
    { name: 'chassis', mesh: chassis },
    { name: 'bed', parent: 'chassis', mesh: bed, at: [0, 0.86, -2.55] },
    { name: 'load', parent: 'bed', mesh: load, at: [0, 0.5, 1.55] },
    ...wheels,
  ];
}
